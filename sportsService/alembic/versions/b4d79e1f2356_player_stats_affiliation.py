"""Record historical player-stat affiliation and personal fouls.

Revision ID: b4d79e1f2356
Revises: a3c68d0e1245
"""
from alembic import op
import sqlalchemy as sa

revision = "b4d79e1f2356"
down_revision = "a3c68d0e1245"
branch_labels = None
depends_on = None


def upgrade():
    # Never infer yesterday's team from current membership or invent old fouls.
    op.add_column("player_stats", sa.Column("team_id", sa.Integer(), nullable=True))
    op.add_column("player_stats", sa.Column("fouls", sa.Integer(), nullable=True))
    op.create_foreign_key("fk_player_stats_team", "player_stats", "teams", ["team_id"], ["id"])
    op.create_index("ix_player_stats_team", "player_stats", ["team_id"])


def downgrade():
    raise NotImplementedError("Removing historical team/fouls would discard sporting data; plan a data-preserving downgrade")
