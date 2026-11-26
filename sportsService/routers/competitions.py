"""Administrative writes and authenticated public competition reads."""
from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from database import get_db
from models import Competition, Match, Season, SeasonTeam, Standing, Team, User
from schemas import (
    CompetitionCreate, CompetitionResponse, CompetitionUpdate,
    SeasonCreate, SeasonResponse, SeasonTeamsCreate, SeasonUpdate,
)
from security import get_current_user, require_admin
from standings import recalculate_standings

router = APIRouter(tags=["Competitions & seasons"])


def _commit(db: Session):
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Competition data conflicts with existing records") from exc


def _recalculate_and_commit(db: Session, season_id: int):
    try:
        recalculate_standings(db, season_id)
        _commit(db)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Competition data conflicts with existing records") from exc


def _competition(competition_id: int, db: Session, *, lock=False) -> Competition:
    query = select(Competition).where(Competition.id == competition_id)
    if lock:
        query = query.with_for_update().execution_options(populate_existing=True)
    item = db.scalar(query)
    if item is None:
        raise HTTPException(404, "Competition not found")
    return item


def _season(season_id: int, db: Session, *, lock=False) -> Season:
    query = select(Season).where(Season.id == season_id)
    if lock:
        query = query.with_for_update().execution_options(populate_existing=True)
    item = db.scalar(query)
    if item is None:
        raise HTTPException(404, "Season not found")
    return item


def _season_response(season_id: int, db: Session) -> SeasonResponse:
    item = db.scalar(select(Season).where(Season.id == season_id).options(
        joinedload(Season.competition), selectinload(Season.season_teams).joinedload(SeasonTeam.team),
    ).execution_options(populate_existing=True))
    if item is None:
        raise HTTPException(404, "Season not found")
    return _serialize_season(item)


def _serialize_season(item: Season) -> SeasonResponse:
    return SeasonResponse(id=item.id, competition_id=item.competition_id, name=item.name,
        start_date=item.start_date, end_date=item.end_date, competition=item.competition,
        teams=sorted((link.team for link in item.season_teams), key=lambda team: (team.name, team.id)))


@router.get("/competitions", response_model=list[CompetitionResponse])
def list_competitions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Competition).order_by(Competition.name, Competition.id)).all()


@router.get("/competitions/{competition_id}", response_model=CompetitionResponse)
def competition_detail(competition_id: int = Path(gt=0), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _competition(competition_id, db)


@router.post("/competitions", response_model=CompetitionResponse, status_code=201)
def create_competition(data: CompetitionCreate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    item = Competition(**data.model_dump())
    db.add(item)
    _commit(db)
    return item


@router.patch("/competitions/{competition_id}", response_model=CompetitionResponse)
def edit_competition(data: CompetitionUpdate, competition_id: int = Path(gt=0),
                     admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    item = _competition(competition_id, db, lock=True)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    _commit(db)
    return item


@router.delete("/competitions/{competition_id}", status_code=204)
def delete_competition(competition_id: int = Path(gt=0), admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    item = _competition(competition_id, db, lock=True)
    if db.scalar(select(Season.id).where(Season.competition_id == item.id).limit(1)) is not None:
        raise HTTPException(409, "A competition with seasons cannot be deleted")
    db.delete(item)
    _commit(db)
    return Response(status_code=204)


@router.get("/seasons", response_model=list[SeasonResponse])
def list_seasons(competition_id: int | None = Query(default=None, gt=0),
                 current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = select(Season).options(joinedload(Season.competition), selectinload(Season.season_teams).joinedload(SeasonTeam.team))
    if competition_id is not None:
        _competition(competition_id, db)
        query = query.where(Season.competition_id == competition_id)
    return [_serialize_season(item) for item in db.scalars(query.order_by(Season.start_date.desc(), Season.id))]


@router.get("/seasons/{season_id}", response_model=SeasonResponse)
def season_detail(season_id: int = Path(gt=0), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _season_response(season_id, db)


@router.post("/seasons", response_model=SeasonResponse, status_code=201)
def create_season(data: SeasonCreate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    _competition(data.competition_id, db, lock=True)
    item = Season(**data.model_dump())
    db.add(item)
    _commit(db)
    return _season_response(item.id, db)


@router.patch("/seasons/{season_id}", response_model=SeasonResponse)
def edit_season(data: SeasonUpdate, season_id: int = Path(gt=0),
                admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    item = _season(season_id, db, lock=True)
    values = data.model_dump(exclude_unset=True)
    start, end = values.get("start_date", item.start_date), values.get("end_date", item.end_date)
    if start > end:
        raise HTTPException(422, "Season start date must not follow its end date")
    if "start_date" in values or "end_date" in values:
        # Read existing dates under the same season lock used by match writes.
        dates = db.scalars(select(Match.match_date).where(Match.season_id == item.id)).all()
        for match_date in dates:
            match_date = match_date.replace(tzinfo=timezone.utc) if match_date.tzinfo is None else match_date
            if not start <= match_date.astimezone(timezone.utc).date() <= end:
                raise HTTPException(409, "Season dates would exclude an existing match")
    for field, value in values.items():
        setattr(item, field, value)
    _commit(db)
    return _season_response(item.id, db)


@router.post("/seasons/{season_id}/teams", response_model=SeasonResponse, status_code=201)
def enroll_teams(data: SeasonTeamsCreate, season_id: int = Path(gt=0),
                 admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    _season(season_id, db, lock=True)
    team_ids = set(data.team_ids)
    found = set(db.scalars(select(Team.id).where(Team.id.in_(team_ids))))
    if found != team_ids:
        raise HTTPException(404, "One or more teams were not found")
    if db.scalar(select(SeasonTeam.id).where(SeasonTeam.season_id == season_id, SeasonTeam.team_id.in_(team_ids)).limit(1)) is not None:
        raise HTTPException(409, "One or more teams are already enrolled")
    db.add_all(SeasonTeam(season_id=season_id, team_id=team_id) for team_id in sorted(team_ids))
    _recalculate_and_commit(db, season_id)
    return _season_response(season_id, db)


@router.delete("/seasons/{season_id}/teams/{team_id}", status_code=204)
def remove_enrollment(season_id: int = Path(gt=0), team_id: int = Path(gt=0),
                       admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    _season(season_id, db, lock=True)
    link = db.scalar(select(SeasonTeam).where(SeasonTeam.season_id == season_id, SeasonTeam.team_id == team_id).with_for_update())
    if link is None:
        raise HTTPException(404, "Team enrollment not found")
    used = db.scalar(select(Match.id).where(Match.season_id == season_id,
            or_(Match.home_team_id == team_id, Match.away_team_id == team_id)).limit(1))
    standing = db.scalar(select(Standing).where(Standing.season_team_id == link.id))
    has_standing_history = standing is not None and any((standing.played, standing.wins, standing.losses,
        standing.points_for, standing.points_against, standing.ranking_points))
    if used is not None or has_standing_history:
        raise HTTPException(409, "An enrollment with matches or standings cannot be removed")
    if standing is not None:
        # A zero derived cache row is not sporting history; remove it together
        # with an otherwise unused enrollment, then rebuild the remaining ranks.
        db.delete(standing)
        db.flush()
    db.delete(link)
    _recalculate_and_commit(db, season_id)
    return Response(status_code=204)
