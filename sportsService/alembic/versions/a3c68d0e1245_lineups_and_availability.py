"""Match starter snapshots and private match availability.

Revision ID: a3c68d0e1245
Revises: f2b57c9d0134
"""
from alembic import op
import sqlalchemy as sa

revision = "a3c68d0e1245"
down_revision = "f2b57c9d0134"
branch_labels = None
depends_on = None


def upgrade():
    # SQLAlchemy stores enum MEMBER NAMES. Rename preserves existing rows and
    # defaults, without deleting or rewriting availability history.
    op.execute("ALTER TYPE match_availability_status RENAME VALUE 'UNKNOWN' TO 'PENDING'")
    op.execute("ALTER TYPE match_availability_status ADD VALUE 'DOUBTFUL'")
    op.add_column("match_availabilities", sa.Column("comment", sa.String(1000), nullable=True))
    op.add_column("match_availabilities", sa.Column("team_id", sa.Integer(), nullable=True))
    op.create_foreign_key("fk_availability_team", "match_availabilities", "teams", ["team_id"], ["id"])
    # Backfill active fixtures only. Today's membership cannot establish an
    # old response's historical team; leave that affiliation NULL for privacy.
    op.execute("""UPDATE match_availabilities AS a SET team_id = p.team_id
        FROM player_profiles AS p, matches AS m
        WHERE a.player_id = p.user_id AND a.match_id = m.id
        AND m.status = 'SCHEDULED'
        AND p.team_id IN (m.home_team_id, m.away_team_id)""")
    op.create_table("match_lineups",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("match_id", sa.Integer(), sa.ForeignKey("matches.id"), nullable=False),
        sa.Column("team_id", sa.Integer(), sa.ForeignKey("teams.id"), nullable=False),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.UniqueConstraint("match_id", "team_id", name="uq_match_team_lineup"),
    )
    op.create_table("match_lineup_players",
        sa.Column("lineup_id", sa.Integer(), sa.ForeignKey("match_lineups.id"), primary_key=True),
        sa.Column("player_id", sa.Integer(), sa.ForeignKey("player_profiles.user_id"), primary_key=True),
        sa.Column("court_position", sa.String(30), nullable=False),
        sa.Column("player_name", sa.String(120), nullable=False),
        sa.Column("player_position", sa.String(30), nullable=True),
        sa.UniqueConstraint("lineup_id", "court_position", name="uq_match_lineup_position"),
        sa.CheckConstraint("court_position IN ('PG', 'SG', 'SF', 'PF', 'C')", name="ck_match_lineup_position"),
    )


def downgrade():
    raise NotImplementedError("Downgrade would discard match snapshots and private availability history; export and plan it explicitly")
