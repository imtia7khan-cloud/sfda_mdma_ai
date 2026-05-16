"""initial schema

Revision ID: 202605020001
Revises:
Create Date: 2026-05-02
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "202605020001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS pgcrypto")
    op.create_table("users",
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(255), nullable=False),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("is_admin", sa.Boolean(), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=True)
    op.create_table("applications",
        sa.Column("application_no", sa.String(100), nullable=False),
        sa.Column("application_name", sa.String(255), nullable=False),
        sa.Column("product_name", sa.String(255), nullable=False),
        sa.Column("manufacturer_name", sa.String(255), nullable=False),
        sa.Column("sfda_class", sa.String(50), nullable=False),
        sa.Column("status", sa.String(50), nullable=False),
        sa.Column("readiness_score", sa.Float(), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_applications_application_name"), "applications", ["application_name"], unique=False)
    op.create_index(op.f("ix_applications_application_no"), "applications", ["application_no"], unique=True)
    op.create_index(op.f("ix_applications_manufacturer_name"), "applications", ["manufacturer_name"], unique=False)
    op.create_index(op.f("ix_applications_product_name"), "applications", ["product_name"], unique=False)
    op.create_table("master_sections",
        sa.Column("section_code", sa.String(20), nullable=False),
        sa.Column("section_name", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_master_sections_section_code"), "master_sections", ["section_code"], unique=True)
    op.create_table("master_requirement_rules",
        sa.Column("rule_name", sa.String(255), nullable=False),
        sa.Column("target_field_code", sa.String(40), nullable=False),
        sa.Column("condition", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("action", sa.String(50), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("priority", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("rule_name"),
    )
    op.create_index(op.f("ix_master_requirement_rules_target_field_code"), "master_requirement_rules", ["target_field_code"], unique=False)
    op.create_table("activity_logs",
        sa.Column("actor_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("entity_type", sa.String(100), nullable=False),
        sa.Column("entity_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("action", sa.String(100), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("context", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["actor_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_activity_logs_action"), "activity_logs", ["action"], unique=False)
    op.create_index(op.f("ix_activity_logs_entity_type"), "activity_logs", ["entity_type"], unique=False)
    op.create_table("application_profiles",
        sa.Column("application_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("is_sterile", sa.Boolean(), nullable=False),
        sa.Column("device_group_type", sa.String(50), nullable=False),
        sa.Column("has_software", sa.Boolean(), nullable=False),
        sa.Column("is_electrical", sa.Boolean(), nullable=False),
        sa.Column("is_implantable", sa.Boolean(), nullable=False),
        sa.Column("is_reusable", sa.Boolean(), nullable=False),
        sa.Column("has_accessories", sa.Boolean(), nullable=False),
        sa.Column("sterilization_outsourced", sa.Boolean(), nullable=False),
        sa.Column("clinical_evidence_type", sa.String(50), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["application_id"], ["applications.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("application_id"),
    )
    op.create_table("master_section_fields",
        sa.Column("section_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("field_code", sa.String(40), nullable=False),
        sa.Column("field_name", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("expected_doc_types", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("ai_prompt", sa.Text(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("default_required", sa.Boolean(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["section_id"], ["master_sections.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_master_section_fields_field_code"), "master_section_fields", ["field_code"], unique=True)
    op.create_table("application_sections",
        sa.Column("application_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("master_section_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("section_code", sa.String(20), nullable=False),
        sa.Column("section_name", sa.String(255), nullable=False),
        sa.Column("completion_score", sa.Float(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["application_id"], ["applications.id"]),
        sa.ForeignKeyConstraint(["master_section_id"], ["master_sections.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("application_id", "master_section_id", name="uq_application_section"),
    )
    op.create_table("sfda_queries",
        sa.Column("application_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("query_no", sa.String(100), nullable=False),
        sa.Column("query_text", sa.Text(), nullable=False),
        sa.Column("response_text", sa.Text(), nullable=True),
        sa.Column("status", sa.String(50), nullable=False),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["application_id"], ["applications.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table("application_required_items",
        sa.Column("application_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("application_section_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("master_field_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("field_code", sa.String(40), nullable=False),
        sa.Column("field_name", sa.String(255), nullable=False),
        sa.Column("requirement_status", sa.String(50), nullable=False),
        sa.Column("is_required", sa.Boolean(), nullable=False),
        sa.Column("is_not_applicable", sa.Boolean(), nullable=False),
        sa.Column("not_applicable_reason", sa.Text(), nullable=True),
        sa.Column("completion_score", sa.Float(), nullable=False),
        sa.Column("latest_analysis_status", sa.String(50), nullable=False),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["application_id"], ["applications.id"]),
        sa.ForeignKeyConstraint(["application_section_id"], ["application_sections.id"]),
        sa.ForeignKeyConstraint(["master_field_id"], ["master_section_fields.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("application_id", "master_field_id", name="uq_application_required_item"),
    )
    op.create_index(op.f("ix_application_required_items_field_code"), "application_required_items", ["field_code"], unique=False)
    op.create_table("documents",
        sa.Column("required_item_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("uploaded_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("previous_version_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("original_filename", sa.String(500), nullable=False),
        sa.Column("stored_filename", sa.String(500), nullable=False),
        sa.Column("content_type", sa.String(255), nullable=False),
        sa.Column("extension", sa.String(20), nullable=False),
        sa.Column("path", sa.Text(), nullable=False),
        sa.Column("file_hash", sa.String(128), nullable=False),
        sa.Column("file_size", sa.BigInteger(), nullable=False),
        sa.Column("version_no", sa.Integer(), nullable=False),
        sa.Column("file_metadata", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["previous_version_id"], ["documents.id"]),
        sa.ForeignKeyConstraint(["required_item_id"], ["application_required_items.id"]),
        sa.ForeignKeyConstraint(["uploaded_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("required_item_id", "version_no", name="uq_document_item_version"),
    )
    op.create_index(op.f("ix_documents_file_hash"), "documents", ["file_hash"], unique=False)
    op.create_table("ai_analyses",
        sa.Column("required_item_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("document_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("provider", sa.String(50), nullable=False),
        sa.Column("completeness_status", sa.String(50), nullable=False),
        sa.Column("missing_points", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("weak_evidence", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("detected_standards", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("confidence_score", sa.Float(), nullable=False),
        sa.Column("raw_response", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["document_id"], ["documents.id"]),
        sa.ForeignKeyConstraint(["required_item_id"], ["application_required_items.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table("document_extractions",
        sa.Column("document_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("extracted_text", sa.Text(), nullable=False),
        sa.Column("extraction_method", sa.String(100), nullable=False),
        sa.Column("extraction_status", sa.String(50), nullable=False),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["document_id"], ["documents.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("document_id"),
    )
    op.create_table("sfda_query_documents",
        sa.Column("query_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("document_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.ForeignKeyConstraint(["document_id"], ["documents.id"]),
        sa.ForeignKeyConstraint(["query_id"], ["sfda_queries.id"]),
        sa.PrimaryKeyConstraint("query_id", "document_id"),
    )


def downgrade() -> None:
    op.drop_table("sfda_query_documents")
    op.drop_table("document_extractions")
    op.drop_table("ai_analyses")
    op.drop_index(op.f("ix_documents_file_hash"), table_name="documents")
    op.drop_table("documents")
    op.drop_index(op.f("ix_application_required_items_field_code"), table_name="application_required_items")
    op.drop_table("application_required_items")
    op.drop_table("sfda_queries")
    op.drop_table("application_sections")
    op.drop_index(op.f("ix_master_section_fields_field_code"), table_name="master_section_fields")
    op.drop_table("master_section_fields")
    op.drop_table("application_profiles")
    op.drop_index(op.f("ix_activity_logs_entity_type"), table_name="activity_logs")
    op.drop_index(op.f("ix_activity_logs_action"), table_name="activity_logs")
    op.drop_table("activity_logs")
    op.drop_index(op.f("ix_master_requirement_rules_target_field_code"), table_name="master_requirement_rules")
    op.drop_table("master_requirement_rules")
    op.drop_index(op.f("ix_master_sections_section_code"), table_name="master_sections")
    op.drop_table("master_sections")
    op.drop_index(op.f("ix_applications_product_name"), table_name="applications")
    op.drop_index(op.f("ix_applications_manufacturer_name"), table_name="applications")
    op.drop_index(op.f("ix_applications_application_no"), table_name="applications")
    op.drop_index(op.f("ix_applications_application_name"), table_name="applications")
    op.drop_table("applications")
    op.drop_index(op.f("ix_users_email"), table_name="users")
    op.drop_table("users")
