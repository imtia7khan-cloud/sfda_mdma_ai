from uuid import UUID

from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.models import Application, ApplicationRequiredItem, Document, User
from app.schemas import DocumentWithExtraction, UploadResponse
from app.services.document_service import save_upload
from app.workers.tasks import analyze_document_task

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload/{required_item_id}", response_model=UploadResponse)
async def upload_document(
    required_item_id: UUID,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    document, duplicate = await save_upload(
        db,
        required_item_id=required_item_id,
        upload=file,
        uploaded_by=current_user.id,
    )
    task = analyze_document_task.delay(str(document.id))
    return {"document": document, "duplicate_detected": duplicate, "analysis_task_id": task.id}


@router.get("/by-item/{required_item_id}", response_model=list[DocumentWithExtraction])
async def documents_by_item(
    required_item_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Document]:
    result = await db.execute(
        select(Document)
        .where(Document.required_item_id == required_item_id, Document.deleted_at.is_(None))
        .options(selectinload(Document.extraction))
        .order_by(Document.version_no.desc())
    )
    return result.scalars().unique().all()


@router.get("/by-application/{application_id}", response_model=list[DocumentWithExtraction])
async def documents_by_application(
    application_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Document]:
    result = await db.execute(
        select(Document)
        .where(
            Document.deleted_at.is_(None),
            Document.required_item_id.in_(
                select(ApplicationRequiredItem.id).where(
                    ApplicationRequiredItem.application_id == application_id,
                    ApplicationRequiredItem.deleted_at.is_(None),
                )
            ),
        )
        .options(selectinload(Document.extraction))
        .order_by(Document.version_no.desc())
    )
    return result.scalars().unique().all()


@router.post("/reanalyze/{document_id}")
async def reanalyze_document(
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> dict:
    exists = await db.scalar(select(Document.id).where(Document.id == document_id, Document.deleted_at.is_(None)))
    if not exists:
        raise NotFoundError("Document not found")
    task = analyze_document_task.delay(str(document_id))
    return {"document_id": document_id, "analysis_task_id": task.id, "status": "queued"}
