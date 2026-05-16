"""add device lists and section 6 per-device fields

Revision ID: 202605060001
Revises: 202605020001
Create Date: 2026-05-06
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "202605060001"
down_revision = "202605020001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "application_profiles",
        sa.Column(
            "device_lists",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
    )
    op.add_column(
        "application_required_items",
        sa.Column("device_list_id", sa.String(100), nullable=True),
    )
    op.add_column(
        "application_required_items",
        sa.Column("device_list_name", sa.String(255), nullable=True),
    )
    op.drop_constraint("uq_application_required_item", "application_required_items", type_="unique")
    op.create_index(
        "uq_application_required_item_common",
        "application_required_items",
        ["application_id", "master_field_id"],
        unique=True,
        postgresql_where=sa.text("device_list_id IS NULL"),
    )
    op.create_index(
        "uq_application_required_item_device",
        "application_required_items",
        ["application_id", "master_field_id", "device_list_id"],
        unique=True,
        postgresql_where=sa.text("device_list_id IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index("uq_application_required_item_device", table_name="application_required_items")
    op.drop_index("uq_application_required_item_common", table_name="application_required_items")
    op.create_unique_constraint(
        "uq_application_required_item",
        "application_required_items",
        ["application_id", "master_field_id"],
    )
    op.drop_column("application_required_items", "device_list_name")
    op.drop_column("application_required_items", "device_list_id")
    op.drop_column("application_profiles", "device_lists")
