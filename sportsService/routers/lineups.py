"""Reusable lineups, independent match starters and private attendance answers."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from database import get_db
from models import (Lineup, LineupPlayer, Match, MatchAvailability, MatchAvailabilityStatus,
                    MatchLineup, MatchLineupPlayer, MatchStatus, PlayerProfile, Team, User, UserRole)
from schemas import (AvailabilityWrite, CourtPlayerResponse, FivePlayers, LineupResponse,
                     LineupSlot, LineupWrite, MatchLineupResponse, MatchLineupWrite,
                     PlayerAvailabilityResponse, PlayerMatchResponse, TeamAvailabilityResponse)
from security import get_current_user
from routers.teams import _get_coached_team
from routers.matches import _get_match, _response as match_response

router = APIRouter(tags=["Lineups & availability"])
SLOTS = ("PG", "SG", "SF", "PF", "C")
AVATAR = joinedload(PlayerProfile.user).joinedload(User.avatar_media)


def _commit(db):
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "The selection changed concurrently; refresh and retry") from exc


def _flush(db):
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "The selection changed concurrently; refresh and retry") from exc


def _position(profile):
    return profile.position.value if profile.position else None


def _players(db, team_id, slots):
    # Universal write order: player profiles by ID, then match/lineup. Departure
    # and training-progress operations already start by locking the profile.
    ids = sorted(slot.player_id for slot in slots)
    profiles = db.scalars(select(PlayerProfile).where(PlayerProfile.user_id.in_(ids))
        .order_by(PlayerProfile.user_id).options(AVATAR)
        .execution_options(populate_existing=True).with_for_update(of=PlayerProfile)).all()
    if len(profiles) != 5 or any(p.team_id != team_id for p in profiles):
        raise HTTPException(409, "All five players must currently belong to this team")
    return {p.user_id: p for p in profiles}


def _saved(db, team_id, lineup_id, *, lock=False):
    query = select(Lineup).where(Lineup.id == lineup_id, Lineup.team_id == team_id).options(
        selectinload(Lineup.lineup_players).joinedload(LineupPlayer.player).options(AVATAR),
    ).execution_options(populate_existing=True)
    if lock:
        query = query.with_for_update(of=Lineup)
    lineup = db.scalar(query)
    if lineup is None:
        raise HTTPException(404, "Lineup not found")
    return lineup


def _complete(players):
    return len(players) == 5 and {p.court_position for p in players} == set(SLOTS)


def _saved_response(lineup):
    players = [CourtPlayerResponse(player_id=e.player_id, name=e.player.user.name,
        position=_position(e.player), avatar_media_id=e.player.user.avatar_media_id,
        court_position=e.court_position) for e in lineup.lineup_players]
    return LineupResponse(id=lineup.id, team_id=lineup.team_id, name=lineup.name,
                         players=players, is_complete=_complete(players))


def _replace_saved(db, lineup, data):
    # Delete association rows only. Flush first permits swapping occupied slots.
    lineup.lineup_players.clear()
    _flush(db)
    lineup.lineup_players = [LineupPlayer(player_id=s.player_id, court_position=s.court_position) for s in data.players]
    lineup.name = data.name


@router.post("/teams/{team_id}/lineups", response_model=LineupResponse, status_code=201)
def create_lineup(team_id: int, data: LineupWrite, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _get_coached_team(team_id, user, db)
    _players(db, team_id, data.players)
    lineup = Lineup(team_id=team_id, created_by=user.id, name=data.name)
    db.add(lineup)
    _replace_saved(db, lineup, data)
    _commit(db)
    return _saved_response(_saved(db, team_id, lineup.id))


@router.get("/teams/{team_id}/lineups", response_model=list[LineupResponse])
def list_lineups(team_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _get_coached_team(team_id, user, db)
    rows = db.scalars(select(Lineup).where(Lineup.team_id == team_id).order_by(Lineup.name, Lineup.id).options(
        selectinload(Lineup.lineup_players).joinedload(LineupPlayer.player).options(AVATAR)))
    return [_saved_response(lineup) for lineup in rows]


@router.get("/teams/{team_id}/lineups/{lineup_id}", response_model=LineupResponse)
def get_lineup(team_id: int, lineup_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _get_coached_team(team_id, user, db)
    return _saved_response(_saved(db, team_id, lineup_id))


@router.put("/teams/{team_id}/lineups/{lineup_id}", response_model=LineupResponse)
def update_lineup(team_id: int, lineup_id: int, data: LineupWrite, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _get_coached_team(team_id, user, db)
    _players(db, team_id, data.players)
    lineup = _saved(db, team_id, lineup_id, lock=True)
    _replace_saved(db, lineup, data)
    _commit(db)
    return _saved_response(_saved(db, team_id, lineup_id))


@router.delete("/teams/{team_id}/lineups/{lineup_id}", status_code=204)
def delete_lineup(team_id: int, lineup_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _get_coached_team(team_id, user, db)
    lineup = _saved(db, team_id, lineup_id, lock=True)
    db.delete(lineup)
    _commit(db)
    return Response(status_code=204)


def _team_match(db, match_id, team_id, user, *, write=False, lock=False):
    if write or user.role != UserRole.ADMIN:
        _get_coached_team(team_id, user, db)
    match = _get_match(match_id, db, lock=lock)
    if team_id not in (match.home_team_id, match.away_team_id):
        raise HTTPException(404, "Team does not participate in this match")
    if write and match.status != MatchStatus.SCHEDULED:
        raise HTTPException(409, "Only scheduled matches can be changed")
    return match


def _snapshot(db, match_id, team_id):
    return db.scalar(select(MatchLineup).where(MatchLineup.match_id == match_id, MatchLineup.team_id == team_id).options(
        selectinload(MatchLineup.players).joinedload(MatchLineupPlayer.player).options(AVATAR)
    ).execution_options(populate_existing=True))


def _snapshot_response(lineup, match_id, team_id):
    players = [] if lineup is None else [CourtPlayerResponse(player_id=e.player_id, name=e.player_name,
        position=e.player_position, avatar_media_id=e.player.user.avatar_media_id, court_position=e.court_position)
        for e in lineup.players]
    return MatchLineupResponse(match_id=match_id, team_id=team_id, players=players, is_complete=_complete(players))


@router.get("/matches/{match_id}/teams/{team_id}/lineup", response_model=MatchLineupResponse)
def get_match_lineup(match_id: int, team_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _team_match(db, match_id, team_id, user)
    return _snapshot_response(_snapshot(db, match_id, team_id), match_id, team_id)


@router.put("/matches/{match_id}/teams/{team_id}/lineup", response_model=MatchLineupResponse)
def put_match_lineup(match_id: int, team_id: int, data: MatchLineupWrite, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _team_match(db, match_id, team_id, user, write=True)
    source = _saved(db, team_id, data.lineup_id) if data.lineup_id else None
    if data.players is None and not _complete(source.lineup_players):
        raise HTTPException(409, "This saved lineup is incomplete; select five players")
    slots = data.players if data.players is not None else [LineupSlot(player_id=e.player_id, court_position=e.court_position)
        for e in source.lineup_players]
    if not _complete(slots):
        raise HTTPException(409, "This saved lineup is incomplete; select five players")
    FivePlayers(players=slots)
    profiles = _players(db, team_id, slots)
    _team_match(db, match_id, team_id, user, write=True, lock=True)
    lineup = _snapshot(db, match_id, team_id)
    if lineup is None:
        lineup = MatchLineup(match_id=match_id, team_id=team_id, created_by=user.id)
        db.add(lineup)
    lineup.players.clear()
    _flush(db)
    lineup.players = [MatchLineupPlayer(player_id=s.player_id, court_position=s.court_position,
        player_name=profiles[s.player_id].user.name, player_position=_position(profiles[s.player_id])) for s in slots]
    _commit(db)
    return _snapshot_response(_snapshot(db, match_id, team_id), match_id, team_id)


@router.delete("/matches/{match_id}/teams/{team_id}/lineup", status_code=204)
def delete_match_lineup(match_id: int, team_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _team_match(db, match_id, team_id, user, write=True, lock=True)
    lineup = _snapshot(db, match_id, team_id)
    if lineup:
        db.delete(lineup)
    _commit(db)
    return Response(status_code=204)


def _profile(db, user, *, lock=False):
    if user.role != UserRole.PLAYER:
        raise HTTPException(403, "Only players can manage their availability")
    query = select(PlayerProfile).where(PlayerProfile.user_id == user.id).execution_options(populate_existing=True)
    if lock:
        query = query.with_for_update(of=PlayerProfile)
    profile = db.scalar(query)
    if profile is None:
        raise HTTPException(404, "Player profile not found")
    return profile


def _upcoming(match):
    date = match.match_date if match.match_date.tzinfo else match.match_date.replace(tzinfo=timezone.utc)
    return match.status == MatchStatus.SCHEDULED and date > datetime.now(timezone.utc)


@router.get("/players/me/matches", response_model=list[PlayerMatchResponse])
def player_matches(user: User = Depends(get_current_user), db: Session = Depends(get_db),
                   limit: int = Query(100, ge=1, le=200), offset: int = Query(0, ge=0)):
    profile = _profile(db, user)
    own_response = select(MatchAvailability.id).where(MatchAvailability.match_id == Match.id,
        MatchAvailability.player_id == user.id).exists()
    current = (Match.status == MatchStatus.SCHEDULED) & (Match.match_date > datetime.now(timezone.utc)) & or_(
        Match.home_team_id == profile.team_id, Match.away_team_id == profile.team_id) if profile.team_id else False
    matches = db.scalars(select(Match).where(or_(own_response, current)).order_by(Match.match_date, Match.id)
        .limit(limit).offset(offset).options(joinedload(Match.home_team), joinedload(Match.away_team), joinedload(Match.season))).all()
    answers = {a.match_id: a for a in db.scalars(select(MatchAvailability).where(
        MatchAvailability.player_id == user.id, MatchAvailability.match_id.in_([m.id for m in matches])))}
    return [PlayerMatchResponse(match=match_response(m, user), team_id=answers[m.id].team_id if m.id in answers else profile.team_id,
        status=answers[m.id].status if m.id in answers else MatchAvailabilityStatus.PENDING,
        comment=answers[m.id].comment if m.id in answers else None,
        can_respond=_upcoming(m) and profile.team_id in (m.home_team_id, m.away_team_id)
            and (m.id not in answers or answers[m.id].team_id in (None, profile.team_id))) for m in matches]


@router.put("/players/me/matches/{match_id}/availability", response_model=PlayerMatchResponse)
def put_availability(match_id: int, data: AvailabilityWrite, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = _profile(db, user, lock=True)
    match = _get_match(match_id, db, lock=True)
    if profile.team_id not in (match.home_team_id, match.away_team_id):
        raise HTTPException(403, "You must currently belong to a participating team")
    if not _upcoming(match):
        raise HTTPException(409, "Availability can only change before a scheduled match")
    answer = db.scalar(select(MatchAvailability).where(MatchAvailability.match_id == match_id, MatchAvailability.player_id == user.id))
    if answer is None:
        answer = MatchAvailability(match_id=match_id, player_id=user.id)
        db.add(answer)
    # Do not overwrite a historical answer associated with the opponent.
    if answer.team_id is not None and answer.team_id != profile.team_id:
        raise HTTPException(409, "This response belongs to a previous team")
    answer.status = MatchAvailabilityStatus(data.status)
    answer.comment = data.comment or None
    answer.team_id = profile.team_id
    _commit(db)
    return PlayerMatchResponse(match=match_response(match, user), team_id=answer.team_id,
        status=answer.status, comment=answer.comment, can_respond=_upcoming(match))


@router.get("/matches/{match_id}/availability", response_model=list[TeamAvailabilityResponse])
def match_availability(match_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role != UserRole.COACH:
        raise HTTPException(403, "Only team coaches can view private availability")
    match = _get_match(match_id, db)
    teams = [team for team in (match.home_team, match.away_team) if team.coach_id == user.id]
    if not teams:
        raise HTTPException(403, "You are not the coach of this team.")
    result = []
    for team in teams:
        answers = db.scalars(select(MatchAvailability).where(MatchAvailability.match_id == match_id,
            MatchAvailability.team_id == team.id)).all()
        by_player = {a.player_id: a for a in answers}
        # Closed fixtures use known historical affiliation/starters, not today's
        # roster (which can contain players who joined after the match).
        historical_starters = select(MatchLineupPlayer.player_id).join(MatchLineupPlayer.lineup).where(
            MatchLineup.match_id == match_id, MatchLineup.team_id == team.id,
        )
        roster_filter = PlayerProfile.team_id == team.id if match.status == MatchStatus.SCHEDULED else or_(
            PlayerProfile.user_id.in_(list(by_player)), PlayerProfile.user_id.in_(historical_starters),
        )
        profiles = db.scalars(select(PlayerProfile).where(roster_filter)
            .order_by(PlayerProfile.user_id).options(AVATAR)).all()
        players = [PlayerAvailabilityResponse(player_id=p.user_id, name=p.user.name, position=_position(p),
            avatar_media_id=p.user.avatar_media_id, status=by_player[p.user_id].status if p.user_id in by_player else MatchAvailabilityStatus.PENDING,
            comment=by_player[p.user_id].comment if p.user_id in by_player else None) for p in profiles]
        counts = {state: sum(p.status == state for p in players) for state in MatchAvailabilityStatus}
        result.append(TeamAvailabilityResponse(team_id=team.id, team_name=team.name, players=players, counts=counts))
    return result
