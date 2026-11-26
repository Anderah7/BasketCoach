"""Classify existing fixtures and track ownership of new fixtures.

Revision ID: f2b57c9d0134
Revises: e1a46b8c9023
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "f2b57c9d0134"
down_revision = "e1a46b8c9023"
branch_labels = None
depends_on = None


def backfill_statement(match_type):
    matches = sa.table("matches", sa.column("season_id", sa.Integer()), sa.column("match_type", match_type))
    return matches.update().values(match_type=sa.cast(
        sa.case((matches.c.season_id.is_(None), "FRIENDLY"), else_="OFFICIAL"), match_type,
    ))


def upgrade():
    match_type = postgresql.ENUM("OFFICIAL", "FRIENDLY", name="match_type", create_type=False)
    match_type.create(op.get_bind(), checkfirst=True)
    op.add_column("matches", sa.Column("match_type", match_type, nullable=True))
    op.add_column("matches", sa.Column("created_by", sa.Integer(), nullable=True))
    op.create_foreign_key("fk_matches_created_by", "matches", "users", ["created_by"], ["id"])
    # Preserve all existing scores, dates, seasons and relationships. Never guess
    # the historical creator from today's team coach.
    op.execute(backfill_statement(match_type))
    op.alter_column("matches", "match_type", nullable=False, server_default="FRIENDLY")
    op.create_check_constraint("ck_official_match_season", "matches", "match_type != 'OFFICIAL' OR season_id IS NOT NULL")


def downgrade():
    # Do not silently lose the ownership/type information stored after upgrade.
    raise NotImplementedError("Removing match type and creator would discard ownership data; plan a manual data-preserving downgrade")
