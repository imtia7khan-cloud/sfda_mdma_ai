from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.models import MasterSection, MasterSectionField, User
from app.schemas import MasterSectionFieldRead, MasterSectionWithFields

router = APIRouter(prefix="/master", tags=["Master Knowledge Base"])


@router.get("/sections", response_model=list[MasterSectionWithFields])
async def get_sections(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[MasterSection]:
    result = await db.execute(
        select(MasterSection)
        .where(MasterSection.is_active.is_(True))
        .options(selectinload(MasterSection.fields))
        .order_by(MasterSection.sort_order)
    )
    return result.scalars().unique().all()


@router.get("/fields/{section_id}", response_model=list[MasterSectionFieldRead])
async def get_fields(
    section_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[MasterSectionField]:
    section = await db.get(MasterSection, section_id)
    if not section:
        raise NotFoundError("Master section not found")
    result = await db.execute(
        select(MasterSectionField)
        .where(MasterSectionField.section_id == section_id, MasterSectionField.is_active.is_(True))
        .order_by(MasterSectionField.sort_order)
    )
    return result.scalars().all()
