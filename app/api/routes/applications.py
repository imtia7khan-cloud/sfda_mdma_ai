from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.models import Application, ApplicationProfile, ApplicationRequiredItem, Document, User
from app.schemas import ApplicationCreate, ApplicationDetail, ApplicationListItem, DashboardOverview
from app.services.application_generator import create_application_from_profile
from app.services.scoring_service import dashboard_overview

router = APIRouter(prefix="/applications", tags=["Applications"])
dashboard_router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.post("/create", response_model=ApplicationDetail)
async def create_application(
    payload: ApplicationCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Application:
    return await create_application_from_profile(db, payload)


@router.get("/list", response_model=list[ApplicationListItem])
async def list_applications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    incomplete_only: bool = False,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Application]:
    stmt = select(Application).where(Application.deleted_at.is_(None)).options(selectinload(Application.profile))
    if incomplete_only:
        stmt = stmt.where(Application.readiness_score < 100)
    result = await db.execute(
        stmt.order_by(Application.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    )
    return result.scalars().unique().all()


@router.get("/search", response_model=list[ApplicationListItem])
async def search_applications(
    q: str = Query(min_length=1),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Application]:
    term = f"%{q}%"
    result = await db.execute(
        select(Application)
        .where(
            Application.deleted_at.is_(None),
            or_(
                Application.application_name.ilike(term),
                Application.application_no.ilike(term),
                Application.manufacturer_name.ilike(term),
            ),
        )
        .options(selectinload(Application.profile))
        .limit(50)
    )
    return result.scalars().unique().all()


@router.get("/{application_id}", response_model=ApplicationDetail)
async def get_application(
    application_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Application:
    app = await db.scalar(
        select(Application)
        .where(Application.id == application_id, Application.deleted_at.is_(None))
        .options(
            selectinload(Application.profile),
            selectinload(Application.sections),
            selectinload(Application.required_items),
        )
    )
    if not app:
        raise NotFoundError("Application not found")
    return app


@router.patch("/{application_id}", response_model=ApplicationDetail)
async def update_application(
    application_id: UUID,
    payload: ApplicationCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Application:
    result = await db.execute(
        select(Application)
        .where(Application.id == application_id, Application.deleted_at.is_(None))
        .options(selectinload(Application.profile))
    )
    app = result.scalars().unique().one_or_none()
    if not app:
        raise NotFoundError("Application not found")

    app.application_no = payload.application_no
    app.application_name = payload.application_name
    app.product_name = payload.product_name
    app.manufacturer_name = payload.manufacturer_name
    app.sfda_class = payload.sfda_class

    if payload.profile:
        profile_data = payload.profile.model_dump()
        if app.profile is None:
            app.profile = ApplicationProfile(application_id=app.id, **profile_data)
        else:
            for key, value in profile_data.items():
                setattr(app.profile, key, value)

    db.add(app)
    await db.commit()

    result = await db.execute(
        select(Application)
        .where(Application.id == application_id)
        .options(
            selectinload(Application.profile),
            selectinload(Application.sections),
            selectinload(Application.required_items),
        )
    )
    return result.scalars().unique().one()


@router.delete("/{application_id}")
async def delete_application(
    application_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> dict:
    app = await db.get(Application, application_id)
    if not app:
        raise NotFoundError("Application not found")

    await db.delete(app)
    await db.commit()

    return {"deleted": True, "application_id": str(application_id)}


@dashboard_router.get("/overview/{application_id}", response_model=DashboardOverview)
async def overview(
    application_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> dict:
    return await dashboard_overview(db, application_id)
