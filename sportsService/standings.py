"""Season standings derived from results; callers own the transaction/commit.

All writers lock Season first (after any individual Match lock), and never lock
other matches during aggregation. This serializes season writers without a
match/season lock cycle. GET uses a shared season lock and does not write.
"""
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from models import Match, MatchStatus, MatchType, Season, SeasonTeam, Standing
from schemas import SeasonStandingsResponse, StandingExcludedMatch, StandingResponse

ORDERING = "Wins, point difference, points for (descending); team ID (ascending) for exact ties."


def lock_season(db: Session, season_id: int, *, shared: bool = False) -> Season:
    season = db.scalar(select(Season).where(Season.id == season_id)
                       .with_for_update(read=shared).execution_options(populate_existing=True))
    if season is None:
        raise HTTPException(404, "Season not found")
    return season


def _calculate(db: Session, season: Season) -> SeasonStandingsResponse:
    enrolled = db.scalars(select(SeasonTeam).where(SeasonTeam.season_id == season.id)
                         .options(joinedload(SeasonTeam.team)).order_by(SeasonTeam.team_id)).all()
    rows = {link.team_id: StandingResponse(
        season_team_id=link.id, team=link.team, position=0, played=0, wins=0, losses=0,
        points_for=0, points_against=0, point_difference=0,
    ) for link in enrolled}
    results = db.execute(select(Match.id, Match.home_team_id, Match.away_team_id,
                                Match.home_score, Match.away_score).where(
        Match.season_id == season.id, Match.match_type == MatchType.OFFICIAL,
        Match.status == MatchStatus.FINISHED,
    ).order_by(Match.id)).all()
    excluded = []
    for match in results:
        reason = None
        if match.home_team_id == match.away_team_id:
            reason = "A team cannot play against itself"
        elif match.home_team_id not in rows or match.away_team_id not in rows:
            reason = "Both teams must be enrolled in the season"
        elif match.home_score is None or match.away_score is None or min(match.home_score, match.away_score) < 0:
            reason = "Both scores must be nonnegative integers"
        elif match.home_score == match.away_score:
            reason = "Finished basketball matches cannot end in a draw"
        if reason:
            # Old data may predate validation. Surface it explicitly, without
            # inventing wins or blocking administrators from repairing it one
            # fixture at a time. New result requests reject draws with 422.
            excluded.append(StandingExcludedMatch(match_id=match.id, reason=reason))
            continue
        home, away = rows[match.home_team_id], rows[match.away_team_id]
        for row, scored, conceded in ((home, match.home_score, match.away_score),
                                      (away, match.away_score, match.home_score)):
            row.played += 1
            row.wins += int(scored > conceded)
            row.losses += int(scored < conceded)
            row.points_for += scored
            row.points_against += conceded
            row.point_difference = row.points_for - row.points_against
    ordered = sorted(rows.values(), key=lambda row: (-row.wins, -row.point_difference, -row.points_for, row.team.id))
    for position, row in enumerate(ordered, 1):
        row.position = position
    return SeasonStandingsResponse(season_id=season.id, season_name=season.name,
        competition_id=season.competition_id, ordering=ORDERING, items=ordered, excluded_matches=excluded)


def read_standings(db: Session, season_id: int) -> SeasonStandingsResponse:
    # Read from source results, including pre-feature seasons whose persisted
    # Standing rows have never been rebuilt. No public GET performs a write.
    return _calculate(db, lock_season(db, season_id, shared=True))


def recalculate_standings(db: Session, season_id: int) -> SeasonStandingsResponse:
    season = lock_season(db, season_id)
    db.flush()
    result = _calculate(db, season)
    if any(getattr(item, field) > 2147483647 for item in result.items
           for field in ("played", "wins", "losses", "points_for", "points_against")):
        raise HTTPException(409, "Season totals exceed the standings storage limit")
    existing = {row.season_team_id: row for row in db.scalars(
        select(Standing).join(SeasonTeam).where(SeasonTeam.season_id == season_id)
        .execution_options(populate_existing=True)
    )}
    for item in result.items:
        row = existing.get(item.season_team_id)
        if row is None:
            row = Standing(season_team_id=item.season_team_id, ranking_points=0)
            db.add(row)
        for field in ("position", "played", "wins", "losses", "points_for", "points_against"):
            setattr(row, field, getattr(item, field))
    # Preserve existing row IDs and ranking_points: no ranking-points formula
    # has been requested. The unique season_team_id constraint remains intact.
    db.flush()
    return result
