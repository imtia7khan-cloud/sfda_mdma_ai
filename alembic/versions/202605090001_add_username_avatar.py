"""add username and avatar_url to users

Revision ID: 202605090001
Revises: 202605060001
Create Date: 2026-05-09
"""
from alembic import op
import sqlalchemy as sa

revision = "202605090001"
down_revision = "202605060001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("username", sa.String(100), nullable=True))
    op.add_column("users", sa.Column("avatar_url", sa.String(500), nullable=True))
    op.create_index(op.f("ix_users_username"), "users", ["username"], unique=True)


def downgrade() -> None:
    op.drop_index(op.f("ix_users_username"), table_name="users")
    op.drop_column("users", "avatar_url")
    op.drop_column("users", "username")
