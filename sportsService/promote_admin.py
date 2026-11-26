"""Run explicitly: python promote_admin.py --user-id 123 (after Alembic upgrade)."""
import argparse

from sqlalchemy import select
from sqlalchemy.orm import Session

from database import engine
from models import User, UserRole


def promote_admin(db: Session, user_id: int) -> User:
    user = db.scalar(select(User).where(User.id == user_id).with_for_update())
    if user is None:
        raise ValueError("User not found")
    if not user.is_active:
        raise ValueError("Reactivate the account before promoting it")
    user.role = UserRole.ADMIN
    db.commit()
    return user


def main():
    parser = argparse.ArgumentParser(description="Promote an existing active BasketCoach user to ADMIN")
    parser.add_argument("--user-id", type=int, required=True)
    args = parser.parse_args()
    if args.user_id <= 0:
        parser.error("--user-id must be positive")
    try:
        with Session(engine) as db:
            user = promote_admin(db, args.user_id)
            print(f"User #{user.id} is now ADMIN. Administrator permissions do not include coach permissions.")
    except ValueError as exc:
        parser.exit(1, f"{exc}\n")


if __name__ == "__main__":
    main()
