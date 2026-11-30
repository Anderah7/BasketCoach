"""Private per-match statistics; career totals are derived, never cached."""
from dataclasses import dataclass

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import (Competition, Match, MatchLineup, MatchLineupPlayer, MatchStatus, MatchType,
                    PlayerProfile, PlayerStats, Season, Team, User, UserRole)
from routers.matches import _get_match, _response as match_response
from routers.teams import _get_coached_team
from schemas import (MatchStatsPlayerResponse, MatchStatsResponse, MatchTeamStatsResponse,
                     PlayerStatsBatch, PlayerStatsResponse, PlayerStatsWrite, StatsAverages,
                     StatsHistoryItem, StatsRecord, StatsSummary, StatsTotals, TeamStatsResponse)
from security import get_current_user

router = APIRouter(tags=["Player statistics"])
METRICS = ("points", "rebounds", "assists", "steals", "blocks", "turnovers", "fouls", "minutes")
AVATAR = joinedload(PlayerProfile.user).joinedload(User.avatar_media)


@dataclass
class StatsFilters:
    season_id: int | None
    competition_id: int | None
    team_id: int | None
    match_type: MatchType | None


def stats_filters(season_id: int | None = Query(None, gt=0), competition_id: int | None = Query(None, gt=0),
                  team_id: int | None = Query(None, gt=0), match_type: MatchType | None = None,
                  db: Session = Depends(get_db)):
    if match_type == MatchType.FRIENDLY and (season_id or competition_id):
        raise HTTPException(422, "Competition and season filters only include official matches")
    season = db.get(Season, season_id) if season_id else None
    if season_id and season is None:
        raise HTTPException(404, "Season not found")
    if competition_id and db.get(Competition, competition_id) is None:
        raise HTTPException(404, "Competition not found")
    if season and competition_id and season.competition_id != competition_id:
        raise HTTPException(422, "Season does not belong to the selected competition")
    if team_id and db.get(Team, team_id) is None:
        raise HTTPException(404, "Team not found")
    return StatsFilters(season_id, competition_id, team_id, match_type)


def team_stats_filters(team_id: int, season_id: int | None = Query(None, gt=0),
                       competition_id: int | None = Query(None, gt=0), match_type: MatchType | None = None,
                       db: Session = Depends(get_db)):
    return stats_filters(season_id, competition_id, team_id, match_type, db)


def _query(filters, user):
    query = select(PlayerStats).join(PlayerStats.match).where(Match.status == MatchStatus.FINISHED)
    if filters.season_id:
        query = query.where(Match.season_id == filters.season_id)
    if filters.competition_id:
        query = query.where(Match.season_id.in_(select(Season.id).where(Season.competition_id == filters.competition_id)))
    if filters.season_id or filters.competition_id:
        query = query.where(Match.match_type == MatchType.OFFICIAL)
    if filters.match_type:
        query = query.where(Match.match_type == filters.match_type)
    if filters.team_id:
        query = query.where(PlayerStats.team_id == filters.team_id)
    if user.role == UserRole.COACH:
        query = query.where(PlayerStats.team_id.in_(select(Team.id).where(Team.coach_id == user.id)))
    return query


def _team_read(team_id, user, db):
    if user.role == UserRole.ADMIN:
        team = db.get(Team, team_id)
        if team is None:
            raise HTTPException(404, "Team not found")
        return team
    return _get_coached_team(team_id, user, db)


def _summary_query(query):
    return query.with_only_columns(PlayerStats.player_id, func.count(PlayerStats.id).label("games"),
        *[func.sum(getattr(PlayerStats, metric)).label(metric) for metric in METRICS],
        *[func.count(getattr(PlayerStats, metric)).label(f"{metric}_count") for metric in METRICS],
    ).group_by(PlayerStats.player_id)


def _summary(profile, row=None, *, current=None):
    totals = {metric: getattr(row, metric) if row else None for metric in METRICS}
    for metric in METRICS[:6]:
        totals[metric] = totals[metric] or 0
    recorded = {metric: getattr(row, f"{metric}_count") if row else 0 for metric in METRICS}
    averages = {metric: round(totals[metric] / recorded[metric], 2) if recorded[metric] else None for metric in METRICS}
    return StatsSummary(player_id=profile.user_id, name=profile.user.name, avatar_media_id=profile.user.avatar_media_id,
        is_current_member=current, games=row.games if row else 0, totals=StatsTotals(**totals),
        averages=StatsAverages(**averages), recorded=recorded)


def _record(row):
    return StatsRecord(id=row.id, player_id=row.player_id, team_id=row.team_id,
        **{metric: getattr(row, metric) for metric in METRICS})


def _player_stats(player_id, user, db, filters, limit, offset):
    if user.role not in (UserRole.ADMIN, UserRole.COACH, UserRole.PLAYER):
        raise HTTPException(403, "Individual statistics are private")
    if user.role == UserRole.PLAYER and player_id != user.id:
        raise HTTPException(403, "You can only read your own statistics")
    profile = db.scalar(select(PlayerProfile).where(PlayerProfile.user_id == player_id).options(AVATAR))
    if profile is None:
        raise HTTPException(404, "Player profile not found")
    if user.role == UserRole.COACH:
        if filters.team_id:
            _get_coached_team(filters.team_id, user, db)
        own_teams = select(Team.id).where(Team.coach_id == user.id)
        current = db.scalar(select(PlayerProfile.user_id).where(PlayerProfile.user_id == player_id, PlayerProfile.team_id.in_(own_teams)))
        historical = db.scalar(select(PlayerStats.id).where(PlayerStats.player_id == player_id, PlayerStats.team_id.in_(own_teams)).limit(1))
        if current is None and historical is None:
            raise HTTPException(403, "You cannot read this player's statistics")
    query = _query(filters, user).where(PlayerStats.player_id == player_id)
    aggregate = db.execute(_summary_query(query)).first()
    history = db.scalars(query.order_by(Match.match_date.desc(), Match.id.desc()).limit(limit).offset(offset).options(
        joinedload(PlayerStats.match).joinedload(Match.home_team), joinedload(PlayerStats.match).joinedload(Match.away_team),
        joinedload(PlayerStats.match).joinedload(Match.season), joinedload(PlayerStats.team),
    )).all()
    return PlayerStatsResponse(**_summary(profile, aggregate).model_dump(), history=[StatsHistoryItem(match=match_response(row.match, user),
        team=row.team, stats=_record(row)) for row in history], limit=limit, offset=offset)


@router.get("/players/me/stats", response_model=PlayerStatsResponse)
def own_stats(user: User = Depends(get_current_user), db: Session = Depends(get_db), filters: StatsFilters = Depends(stats_filters),
              limit: int = Query(20, ge=1, le=100), offset: int = Query(0, ge=0)):
    if user.role != UserRole.PLAYER:
        raise HTTPException(403, "Only players can read their personal statistics")
    return _player_stats(user.id, user, db, filters, limit, offset)


@router.get("/players/{player_id}/stats", response_model=PlayerStatsResponse)
def player_stats(player_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db),
                 filters: StatsFilters = Depends(stats_filters), limit: int = Query(20, ge=1, le=100), offset: int = Query(0, ge=0)):
    return _player_stats(player_id, user, db, filters, limit, offset)


@router.get("/teams/{team_id}/stats", response_model=TeamStatsResponse)
def team_stats(team_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db), filters: StatsFilters = Depends(team_stats_filters)):
    team = _team_read(team_id, user, db)
    if filters.team_id is not None and filters.team_id != team_id:
        raise HTTPException(422, "The team filter must match the requested team")
    filters.team_id = team_id
    aggregates = {row.player_id: row for row in db.execute(_summary_query(_query(filters, user)))}
    profiles = db.scalars(select(PlayerProfile).where(or_(PlayerProfile.team_id == team_id,
        PlayerProfile.user_id.in_(list(aggregates)))).options(AVATAR).order_by(PlayerProfile.user_id)).all()
    return TeamStatsResponse(team=team, players=[_summary(p, aggregates.get(p.user_id), current=p.team_id == team_id) for p in profiles])


def _match_stats(match_id, user, db):
    if user.role not in (UserRole.COACH, UserRole.ADMIN):
        raise HTTPException(403, "Only team coaches and administrators can view match statistics")
    match = _get_match(match_id, db)
    teams = [t for t in (match.home_team, match.away_team) if user.role == UserRole.ADMIN or t.coach_id == user.id]
    if not teams:
        raise HTTPException(403, "You are not the coach of this team.")
    records = db.scalars(select(PlayerStats).where(PlayerStats.match_id == match_id)).all()
    starters = db.execute(select(MatchLineup.team_id, MatchLineupPlayer.player_id).join(MatchLineup.players).where(MatchLineup.match_id == match_id)).all()
    starter_ids = {(row.team_id, row.player_id) for row in starters}
    own_ids = {t.id for t in teams}
    profile_ids = {r.player_id for r in records if user.role == UserRole.ADMIN or r.team_id in own_ids}
    profile_ids.update(player for team, player in starter_ids if team in own_ids)
    profiles = db.scalars(select(PlayerProfile).where(or_(PlayerProfile.team_id.in_(list(own_ids)),
        PlayerProfile.user_id.in_(profile_ids))).options(AVATAR).order_by(PlayerProfile.user_id)).all()
    result = []
    for team in teams:
        by_player = {r.player_id: r for r in records if r.team_id == team.id}
        players = []
        for profile in profiles:
            record = by_player.get(profile.user_id)
            if profile.team_id != team.id and record is None and (team.id, profile.user_id) not in starter_ids:
                continue
            occupied = next((r for r in records if r.player_id == profile.user_id), None)
            can_edit = user.role == UserRole.COACH and match.status == MatchStatus.FINISHED and (
                record is not None or (occupied is None and profile.team_id == team.id))
            players.append(MatchStatsPlayerResponse(player_id=profile.user_id, name=profile.user.name,
                position=profile.position.value if profile.position else None, avatar_media_id=profile.user.avatar_media_id,
                is_current_member=profile.team_id == team.id, is_starter=(team.id, profile.user_id) in starter_ids,
                can_edit=can_edit, stats=_record(record) if record else None))
        points = sum(r.points for r in by_player.values())
        score = match.home_score if team.id == match.home_team_id else match.away_score
        result.append(MatchTeamStatsResponse(team=team, players=players, recorded_points=points, official_score=score,
            score_warning=bool(by_player) and score is not None and points != score))
    unknown = []
    if user.role == UserRole.ADMIN:
        by_id = {p.user_id: p for p in profiles}
        for record in records:
            if record.team_id is None:
                profile = by_id[record.player_id]
                unknown.append(MatchStatsPlayerResponse(player_id=profile.user_id, name=profile.user.name,
                    position=profile.position.value if profile.position else None, avatar_media_id=profile.user.avatar_media_id,
                    is_current_member=False, is_starter=False, can_edit=False, stats=_record(record)))
    return MatchStatsResponse(match=match_response(match, user), teams=result, unattributed_players=unknown)


@router.get("/matches/{match_id}/stats", response_model=MatchStatsResponse)
def match_stats(match_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _match_stats(match_id, user, db)


def _write(match_id, team_id, entries, user, db):
    _get_coached_team(team_id, user, db)
    ids = sorted(entry[0] for entry in entries)
    profiles = db.scalars(select(PlayerProfile).where(PlayerProfile.user_id.in_(ids)).order_by(PlayerProfile.user_id)
        .execution_options(populate_existing=True).with_for_update(of=PlayerProfile)).all()
    if len(profiles) != len(ids):
        raise HTTPException(404, "Player profile not found")
    profiles = {p.user_id: p for p in profiles}
    match = _get_match(match_id, db, lock=True)
    if team_id not in (match.home_team_id, match.away_team_id):
        raise HTTPException(404, "Team does not participate in this match")
    if match.status != MatchStatus.FINISHED:
        raise HTTPException(409, "Statistics can only be saved for finished matches")
    existing = {r.player_id: r for r in db.scalars(select(PlayerStats).where(PlayerStats.match_id == match_id,
        PlayerStats.player_id.in_(ids)).with_for_update(of=PlayerStats))}
    for player_id, values in entries:
        row = existing.get(player_id)
        if row is not None and row.team_id != team_id:
            raise HTTPException(409, "The recorded team cannot be changed; legacy records need verified affiliation")
        if row is None and profiles[player_id].team_id != team_id:
            raise HTTPException(409, "Initial statistics require a current member of this team")
    for player_id, values in entries:
        row = existing.get(player_id)
        if row is None:
            row = PlayerStats(match_id=match_id, player_id=player_id, team_id=team_id)
            db.add(row)
        for metric in METRICS:
            setattr(row, metric, getattr(values, metric))
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Statistics changed concurrently; refresh and retry") from exc
    return _match_stats(match_id, user, db)


@router.put("/matches/{match_id}/players/{player_id}/stats", response_model=MatchStatsResponse)
def save_player_stats(match_id: int, player_id: int, data: PlayerStatsWrite, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _write(match_id, data.team_id, [(player_id, data)], user, db)


@router.put("/matches/{match_id}/teams/{team_id}/stats", response_model=MatchStatsResponse)
def save_team_stats(match_id: int, team_id: int, data: PlayerStatsBatch, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _write(match_id, team_id, [(entry.player_id, entry) for entry in data.players], user, db)
