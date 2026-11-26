from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas import SeasonStandingsResponse
from security import get_current_user, require_admin
from standings import read_standings, recalculate_standings

router = APIRouter(prefix="/seasons", tags=["Standings"])


@router.get("/{season_id}/standings", response_model=SeasonStandingsResponse)
def season_standings(season_id: int = Path(gt=0),
                     user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return read_standings(db, season_id)


@router.post("/{season_id}/standings/recalculate", response_model=SeasonStandingsResponse)
def rebuild_season_standings(season_id: int = Path(gt=0),
                             admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    try:
        result = recalculate_standings(db, season_id)
        db.commit()
        return result
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Standings conflict with existing records; refresh and retry") from exc
