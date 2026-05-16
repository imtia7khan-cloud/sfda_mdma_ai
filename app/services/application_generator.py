from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.constants import RequiredItemStatus
from app.core.exceptions import ConflictError
from app.models import (
    Application,
    ApplicationProfile,
    ApplicationRequiredItem,
    ApplicationSection,
    MasterSection,
)
from app.schemas.application import ApplicationCreate
from app.services.activity_service import log_activity
from app.services.folder_builder import create_application_folders
from app.services.rules_engine import evaluate_requirement_rules
from app.services.scoring_service import recalculate_application_scores
from app.utils.validators import safe_filename

SECTION_SIX_DEVICE_SPECIFIC_FIELDS = {
    "6.1.1",
    "6.1.2",
    "6.1.3",
    "6.1.4",
    "6.1.5",
    "6.1.6",
    "6.1.7",
    "6.1.8",
    "6.1.9",
    "6.1.10",
    "6.1.11",
    "6.1.12",
    "6.1.13",
    "6.1.14",
    "6.1.15",
}


def _normalize_device_lists(profile_data, default_name: str) -> list[str]:
    device_lists = getattr(profile_data, "device_lists", None) or []
    if isinstance(device_lists, str):
        device_lists = [device_lists]
    active_lists = [str(name).strip() for name in device_lists if str(name).strip()]
    return active_lists or ([default_name] if default_name else [])


def _device_list_id(device_name: str, index: int) -> str:
    slug = safe_filename(device_name)[:40] or f"device-{index}"
    return f"device-list-{index}-{slug}"


async def create_application_from_profile(db: AsyncSession, payload: ApplicationCreate, skip_folder_creation: bool = False) -> Application:
    existing = await db.scalar(select(Application).where(Application.application_no == payload.application_no))
    if existing:
        raise ConflictError("Application number already exists")

    application = Application(
        application_no=payload.application_no,
        application_name=payload.application_name,
        product_name=payload.product_name,
        manufacturer_name=payload.manufacturer_name,
        sfda_class=payload.sfda_class,
    )
    db.add(application)
    await db.flush()

    profile = ApplicationProfile(application_id=application.id, **payload.profile.model_dump())
    db.add(profile)
    await db.flush()

    decisions = await evaluate_requirement_rules(db, profile)
    sections = (await db.execute(
        select(MasterSection)
        .where(MasterSection.is_active.is_(True))
        .options(selectinload(MasterSection.fields))
        .order_by(MasterSection.sort_order)
    )).scalars().unique().all()

    device_lists = _normalize_device_lists(payload.profile, payload.product_name)
    generated_sections: list[ApplicationSection] = []
    for master_section in sections:
        if master_section.section_code == "12" and not payload.profile.is_sterile:
            continue
        app_section = ApplicationSection(
            application_id=application.id,
            master_section_id=master_section.id,
            section_code=master_section.section_code,
            section_name=master_section.section_name,
            sort_order=master_section.sort_order,
        )
        db.add(app_section)
        await db.flush()
        generated_sections.append(app_section)

        for field in sorted(master_section.fields, key=lambda item: item.sort_order):
            decision = decisions.get(field.field_code)
            is_required = field.default_required or (decision and decision["action"] == "activate")
            is_na = decision and decision["action"] == "not_applicable"
            status = (
                RequiredItemStatus.NOT_APPLICABLE.value
                if is_na
                else RequiredItemStatus.REQUIRED.value if is_required else RequiredItemStatus.OPTIONAL.value
            )
            if master_section.section_code == "6" and field.field_code in SECTION_SIX_DEVICE_SPECIFIC_FIELDS and device_lists:
                for index, device_name in enumerate(device_lists, start=1):
                    db.add(ApplicationRequiredItem(
                        application_id=application.id,
                        application_section_id=app_section.id,
                        master_field_id=field.id,
                        field_code=field.field_code,
                        field_name=field.field_name,
                        device_list_id=_device_list_id(device_name, index),
                        device_list_name=device_name,
                        requirement_status=status,
                        is_required=bool(is_required and not is_na),
                        is_not_applicable=bool(is_na),
                        not_applicable_reason=decision["reason"] if decision and decision["action"] == "not_applicable" else None,
                        completion_score=100.0 if is_na else 0.0,
                    ))
            else:
                db.add(ApplicationRequiredItem(
                    application_id=application.id,
                    application_section_id=app_section.id,
                    master_field_id=field.id,
                    field_code=field.field_code,
                    field_name=field.field_name,
                    requirement_status=status,
                    is_required=bool(is_required and not is_na),
                    is_not_applicable=bool(is_na),
                    not_applicable_reason=decision["reason"] if decision and decision["action"] == "not_applicable" else None,
                    completion_score=100.0 if is_na else 0.0,
                ))

    if not skip_folder_creation:
        create_application_folders(application, generated_sections)
    await recalculate_application_scores(db, application.id)
    await log_activity(
        db,
        action="create",
        entity_type="application",
        entity_id=application.id,
        message="Created MDMA application and generated dynamic technical file.",
        context={"application_no": application.application_no},
    )
    await db.commit()
    refreshed = await db.scalar(
        select(Application)
        .where(Application.id == application.id)
        .options(selectinload(Application.profile), selectinload(Application.sections), selectinload(Application.required_items))
    )
    return refreshed
