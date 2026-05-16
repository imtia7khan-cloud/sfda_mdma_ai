from datetime import date

from sqlalchemy import Boolean, Date, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.constants import ApplicationStatus, RequiredItemStatus
from app.core.database import Base
from app.models.base import SoftDeleteMixin, TimestampMixin, UUIDPrimaryKeyMixin


class Application(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "applications"

    application_no: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    application_name: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    product_name: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    manufacturer_name: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    sfda_class: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default=ApplicationStatus.DRAFT.value, nullable=False)
    readiness_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    profile = relationship("ApplicationProfile", back_populates="application", uselist=False, cascade="all, delete-orphan")
    sections = relationship("ApplicationSection", back_populates="application", cascade="all, delete-orphan")
    required_items = relationship("ApplicationRequiredItem", back_populates="application", cascade="all, delete-orphan")
    queries = relationship("SFDAQuery", back_populates="application", cascade="all, delete-orphan")


class ApplicationProfile(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "application_profiles"

    application_id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("applications.id"), unique=True, nullable=False)
    is_sterile: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    device_group_type: Mapped[str] = mapped_column(String(50), nullable=False)
    has_software: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_electrical: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_implantable: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_reusable: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    has_accessories: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sterilization_outsourced: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    clinical_evidence_type: Mapped[str] = mapped_column(String(50), nullable=False)
    device_lists: Mapped[list[str]] = mapped_column(JSONB, default=list, nullable=False)

    application = relationship("Application", back_populates="profile")


class ApplicationSection(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "application_sections"
    __table_args__ = (UniqueConstraint("application_id", "master_section_id", name="uq_application_section"),)

    application_id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("applications.id"), nullable=False)
    master_section_id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("master_sections.id"), nullable=False)
    section_code: Mapped[str] = mapped_column(String(20), nullable=False)
    section_name: Mapped[str] = mapped_column(String(255), nullable=False)
    completion_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False)

    application = relationship("Application", back_populates="sections")
    master_section = relationship("MasterSection")
    required_items = relationship("ApplicationRequiredItem", back_populates="application_section", cascade="all, delete-orphan")


class ApplicationRequiredItem(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "application_required_items"
    __table_args__ = (UniqueConstraint("application_id", "master_field_id", "device_list_id", name="uq_application_required_item"),)

    application_id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("applications.id"), nullable=False)
    application_section_id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("application_sections.id"), nullable=False)
    master_field_id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("master_section_fields.id"), nullable=False)
    field_code: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    field_name: Mapped[str] = mapped_column(String(255), nullable=False)
    requirement_status: Mapped[str] = mapped_column(String(50), default=RequiredItemStatus.REQUIRED.value, nullable=False)
    is_required: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_not_applicable: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    not_applicable_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    completion_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    latest_analysis_status: Mapped[str] = mapped_column(String(50), default="not_analyzed", nullable=False)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    application = relationship("Application", back_populates="required_items")
    application_section = relationship("ApplicationSection", back_populates="required_items")
    master_field = relationship("MasterSectionField", back_populates="required_items")
    device_list_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    device_list_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    documents = relationship("Document", back_populates="required_item", cascade="all, delete-orphan")
    ai_analyses = relationship("AIAnalysis", back_populates="required_item", cascade="all, delete-orphan")
