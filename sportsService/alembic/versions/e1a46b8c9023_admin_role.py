"""Add ADMIN without changing existing user roles.

Revision ID: e1a46b8c9023
Revises: d4b29c7e8301
"""
from alembic import op

revision = "e1a46b8c9023"
down_revision = "d4b29c7e8301"
branch_labels = None
depends_on = None


def upgrade():
    # Enum(UserRole) persists member names, not the lowercase API values.
    op.execute("ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'ADMIN'")


def downgrade():
    raise NotImplementedError("Removing ADMIN requires an explicit policy for existing administrator accounts")
