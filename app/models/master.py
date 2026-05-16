from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class MasterSection(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "master_sections"

    section_code: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=False)
    section_name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    fields = relationship("MasterSectionField", back_populates="section", cascade="all, delete-orphan")


class MasterSectionField(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "master_section_fields"

    section_id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("master_sections.id"), nullable=False)
    field_code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    field_name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    expected_doc_types: Mapped[list[str]] = mapped_column(JSONB, default=list, nullable=False)
    ai_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False)
    default_required: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    section = relationship("MasterSection", back_populates="fields")
    required_items = relationship("ApplicationRequiredItem", back_populates="master_field")


class MasterRequirementRule(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "master_requirement_rules"

    rule_name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    target_field_code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    condition: Mapped[dict] = mapped_column(JSONB, nullable=False)
    action: Mapped[str] = mapped_column(String(50), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    priority: Mapped[int] = mapped_column(Integer, default=100, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
