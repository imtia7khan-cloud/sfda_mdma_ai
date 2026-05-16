import asyncio
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.models import Application, User
from app.services.file_scanner import dossier_folder_exists, sync_application_files
from app.services.file_watcher import get_watcher_status, start_watcher_for_application, stop_watcher_for_application
from app.utils.validators import safe_filename, unique_uploaded_storage_name, validate_upload_file

router = APIRouter(prefix="/local-files", tags=["Local File Storage"])


class LocalFolderSection(BaseModel):
    section_code: str
    section_name: str


class LocalFolderItem(BaseModel):
    field_code: str
    field_name: str
    section_code: str
    device_list_name: str | None = None


class LocalFolderStructureRequest(BaseModel):
    application_id: str
    application_no: str
    application_name: str = "MDMA Application"
    sections: list[LocalFolderSection] = Field(default_factory=list)
    items: list[LocalFolderItem] = Field(default_factory=list)


class LocalFolderDeleteRequest(BaseModel):
    application_id: str
    application_no: str


class LocalFolderOpenRequest(BaseModel):
    application_id: str
    application_no: str = "application"
    relative_root: str | None = None


class ScanApplicationRequest(BaseModel):
    application_id: str
    application_no: str


class LocalFileDeleteRequest(BaseModel):
    relative_path: str


class ScannedApp(BaseModel):
    application_no: str
    application_id: str
    folder_name: str
    sections: list[dict] = []


class ImportFolderRequest(BaseModel):
    folder_name: str


class ImportBrowseRequest(BaseModel):
    source_path: str


@router.get("/discover-folders")
async def discover_storage_folders(
    current_user: User = Depends(get_current_user),
) -> dict:
    root = settings.storage_path
    if not root.exists():
        return {"folders": [], "storage_path": str(root)}

    excluded = {"workspace", "applications", "pgdata"}
    seen = set()
    folders = []

    def add_folder(name: str):
        if name.lower() in seen:
            return
        seen.add(name.lower())
        folders.append({
            "folder_name": name,
            "suggested_app_no": name,
            "suggested_app_name": name,
        })

    for entry in sorted(root.iterdir()):
        if not entry.is_dir():
            continue
        if entry.name.startswith("."):
            continue
        if entry.name.lower() in excluded:
            continue
        add_folder(entry.name)

    return {"folders": folders, "storage_path": str(root)}


@router.post("/import-folder")
async def import_folder_as_application(
    payload: ImportFolderRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    from app.schemas.application import ApplicationCreate, ApplicationProfileCreate
    from app.services.application_generator import create_application_from_profile

    folder = payload.folder_name.strip()
    if not folder:
        raise HTTPException(status_code=400, detail="Folder name is required")

    create_payload = ApplicationCreate(
        application_no=folder[:100],
        application_name=folder[:255],
        product_name=folder[:255],
        manufacturer_name="Imported",
        sfda_class="Unclassified",
        profile=ApplicationProfileCreate(
            is_sterile=False,
            device_group_type="single_device",
            has_software=False,
            is_electrical=False,
            is_implantable=False,
            is_reusable=False,
            has_accessories=False,
            sterilization_outsourced=False,
            clinical_evidence_type="not_applicable",
            device_lists=[folder[:255]],
        ),
    )

    try:
        application = await create_application_from_profile(db, create_payload, skip_folder_creation=True)
    except Exception as exc:
        raise HTTPException(status_code=409, detail=f"Failed to import folder '{folder}': {exc}")

    return {
        "id": str(application.id),
        "application_no": application.application_no,
        "application_name": application.application_name,
        "folder_name": folder,
    }


@router.post("/import-browse")
async def import_browse_folder(
    payload: ImportBrowseRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    return await _do_import_from_source(payload.source_path, db)


@router.post("/browse-server")
async def browse_server_import(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    import tkinter
    from tkinter import filedialog

    def _pick_folder():
        root = tkinter.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        path = filedialog.askdirectory(title="Select Folder to Import From")
        root.destroy()
        return path

    loop = asyncio.get_event_loop()
    source_path = await loop.run_in_executor(None, _pick_folder)
    if not source_path:
        raise HTTPException(status_code=400, detail="No folder selected")
    return await _do_import_from_source(source_path, db)


async def _do_import_from_source(source_path: str, db: AsyncSession) -> dict:
    from app.schemas.application import ApplicationCreate, ApplicationProfileCreate
    from app.services.application_generator import create_application_from_profile

    source = Path(source_path).resolve()
    if not source.is_dir():
        raise HTTPException(status_code=400, detail="Source path is not a valid directory")

    folder_name = source.name
    dest = settings.storage_path / folder_name

    if dest.exists():
        raise HTTPException(status_code=409, detail=f"Folder '{folder_name}' already exists in storage")

    shutil.copytree(source, dest)

    create_payload = ApplicationCreate(
        application_no=folder_name[:100],
        application_name=folder_name[:255],
        product_name=folder_name[:255],
        manufacturer_name="Imported",
        sfda_class="Unclassified",
        profile=ApplicationProfileCreate(
            is_sterile=False,
            device_group_type="single_device",
            has_software=False,
            is_electrical=False,
            is_implantable=False,
            is_reusable=False,
            has_accessories=False,
            sterilization_outsourced=False,
            clinical_evidence_type="not_applicable",
            device_lists=[folder_name[:255]],
        ),
    )

    try:
        application = await create_application_from_profile(db, create_payload, skip_folder_creation=True)
    except Exception as exc:
        shutil.rmtree(dest, ignore_errors=True)
        raise HTTPException(status_code=409, detail=f"Failed to import folder '{folder_name}': {exc}")

    return {
        "id": str(application.id),
        "application_no": application.application_no,
        "application_name": application.application_name,
        "folder_name": folder_name,
        "copied_to": str(dest),
    }


@router.post("/scan")
async def scan_storage_folder(
    current_user: User = Depends(get_current_user),
) -> dict:
    root = settings.storage_path
    if not root.exists():
        return {"applications": [], "storage_path": str(settings.storage_path)}

    apps = []
    for entry in sorted(root.iterdir()):
        if not entry.is_dir():
            continue
        name = entry.name
        parts = name.split("_", 1)
        application_no = parts[0] if len(parts) > 0 else name
        application_id = parts[1] if len(parts) > 1 else name

        sections = []
        for section_dir in sorted(entry.iterdir()):
            if not section_dir.is_dir():
                continue
            sections.append(_scan_section_dir(section_dir))

        apps.append(ScannedApp(
            application_no=application_no,
            application_id=application_id,
            folder_name=name,
            sections=sections,
        ).model_dump())

    return {"applications": apps, "storage_path": str(settings.storage_path)}


@router.post("/scan-application")
async def scan_application_folder(
    payload: ScanApplicationRequest,
    current_user: User = Depends(get_current_user),
) -> dict:
    legacy_folder = f"{_folder_segment(payload.application_no, 'application')}_{_folder_segment(payload.application_id, 'local')}"
    app_root = settings.storage_path / legacy_folder

    if not app_root.exists():
        uuid_folder = f"{_folder_segment(payload.application_no, 'application')}_{_folder_segment(payload.application_id, 'uuid')}"
        app_root = settings.storage_path / uuid_folder

    if not app_root.exists():
        safe_name = safe_filename(payload.application_no or "application").strip("_")
        candidates = [
            f"{safe_name}_local",
            safe_name,
        ]
        for candidate in candidates:
            candidate_root = settings.storage_path / candidate
            matches = [d for d in candidate_root.iterdir() if d.is_dir() and candidate.lower() in d.name.lower()] if candidate_root.exists() else []
            if matches:
                app_root = matches[0]
                break

    if not app_root.exists():
        return {"application_id": payload.application_id, "files": []}
    discovered = []
    for section_dir in sorted(app_root.iterdir()):
        if not section_dir.is_dir():
            continue
        parts = section_dir.name.split("_", 1)
        section_code = parts[0] if len(parts) > 0 else ""
        for entry in sorted(section_dir.iterdir()):
            if entry.is_dir():
                field_parts = entry.name.split("_", 1)
                field_code = field_parts[0] if len(field_parts) > 0 else ""
                is_device_folder = any(
                    c.isalpha() for c in field_code.replace(".", "")
                ) and not field_code[0].isdigit()
                if is_device_folder:
                    device_name = entry.name
                    for sub_entry in sorted(entry.iterdir()):
                        if sub_entry.is_dir():
                            sub_parts = sub_entry.name.split("_", 1)
                            sub_field_code = sub_parts[0] if len(sub_parts) > 0 else ""
                            for file_entry in sorted(sub_entry.iterdir()):
                                if file_entry.is_file():
                                    discovered.append({
                                        "section_code": section_code,
                                        "field_code": sub_field_code,
                                        "device_list_name": device_name,
                                        "file_name": file_entry.name,
                                        "relative_path": str(file_entry.relative_to(settings.storage_path)),
                                        "storage_path": str(file_entry),
                                    })
                        elif sub_entry.is_file():
                            discovered.append({
                                "section_code": section_code,
                                "field_code": field_code,
                                "device_list_name": device_name,
                                "file_name": sub_entry.name,
                                "relative_path": str(sub_entry.relative_to(settings.storage_path)),
                                "storage_path": str(sub_entry),
                            })
                else:
                    for file_entry in sorted(entry.iterdir()):
                        if file_entry.is_file():
                            discovered.append({
                                "section_code": section_code,
                                "field_code": field_code,
                                "device_list_name": None,
                                "file_name": file_entry.name,
                                "relative_path": str(file_entry.relative_to(settings.storage_path)),
                                "storage_path": str(file_entry),
                            })
            elif entry.is_file():
                discovered.append({
                    "section_code": section_code,
                    "field_code": "",
                    "device_list_name": None,
                    "file_name": entry.name,
                    "relative_path": str(entry.relative_to(settings.storage_path)),
                    "storage_path": str(entry),
                })
    return {"application_id": payload.application_id, "files": discovered}


def _scan_section_dir(section_dir: Path) -> dict:
    parts = section_dir.name.split("_", 1)
    section_code = parts[0] if len(parts) > 0 else ""
    section_name = parts[1] if len(parts) > 1 else ""
    files = []
    subdirs = []
    for entry in sorted(section_dir.iterdir()):
        if entry.is_dir():
            subdirs.append(_scan_field_dir(entry, section_code))
        elif entry.is_file():
            files.append({
                "name": entry.name,
                "path": str(entry.relative_to(settings.storage_path)),
            })
    return {
        "section_code": section_code,
        "section_name": section_name,
        "files": files,
        "subdirs": subdirs,
    }


def _scan_field_dir(field_dir: Path, section_code: str) -> dict:
    parts = field_dir.name.split("_", 1)
    field_code = parts[0] if len(parts) > 0 else ""
    field_name = parts[1] if len(parts) > 1 else ""
    files = []
    subdirs = []
    for entry in sorted(field_dir.iterdir()):
        if entry.is_dir():
            subdirs.append(_scan_field_dir(entry, section_code + "." + field_code))
        elif entry.is_file():
            files.append({
                "name": entry.name,
                "path": str(entry.relative_to(settings.storage_path)),
            })
    return {
        "field_code": field_code,
        "field_name": field_name,
        "files": files,
        "subdirs": subdirs,
    }


class SectionSixDeviceFolderDeleteRequest(BaseModel):
    application_id: str
    application_no: str
    section_name: str = "Devices and Accessories Information"
    device_list_name: str


class ReadDeviceInfoRequest(BaseModel):
    application_id: str
    application_no: str
    section_name: str = "Devices and Accessories Information"
    device_list_name: str


class DeviceInfoField(BaseModel):
    field_code: str
    field_name: str
    value: str = ""
    compliance_notes: str = ""
    documents: list[str] = Field(default_factory=list)


class DeviceInfoTextRequest(BaseModel):
    application_id: str
    application_no: str
    application_name: str = "MDMA Application"
    section_name: str = "Devices and Accessories Information"
    device_list_name: str
    fields: list[DeviceInfoField] = Field(default_factory=list)


def _folder_segment(value: str | None, fallback: str) -> str:
    cleaned = safe_filename(value or fallback).strip("_")
    return cleaned or fallback


def _application_root(application_no: str, application_id: str):
    app_folder = f"{_folder_segment(application_no, 'application')}_{_folder_segment(application_id, 'local')}"
    standard = settings.storage_path / app_folder
    if standard.exists():
        return standard
    raw = settings.storage_path / application_no
    if raw.exists():
        return raw
    return standard


def _section_folder(section_code: str, section_name: str):
    return f"{_folder_segment(section_code, 'section')}_{_folder_segment(section_name, 'documents')}"


def _field_folder(field_code: str, field_name: str):
    return f"{_folder_segment(field_code, 'field')}_{_folder_segment(field_name, 'document')}"


def _field_sort_key(field_code: str):
    return [int(part) if part.isdigit() else part for part in field_code.split(".")]


def _nested_item_dir(section_dir, field_code: str, field_name: str, device_list_name: str | None = None):
    if field_code.startswith("6."):
        base_dir = (
            section_dir / _folder_segment(device_list_name, "device")
            if device_list_name
            else section_dir / "COMMON"
        )
        return base_dir / _field_folder(field_code, field_name)

    device_dir = section_dir / _folder_segment(device_list_name, "device") if device_list_name else section_dir
    parts = field_code.split(".")
    current = device_dir
    if len(parts) > 2:
        for index in range(2, len(parts)):
            current = current / _folder_segment(".".join(parts[:index]), "subsection")
    return current / _field_folder(field_code, field_name)


def _device_list_dir(section_dir, device_list_name: str):
    return section_dir / _folder_segment(device_list_name, "device")


def _parse_device_info_text(content: str) -> list[dict]:
    import re
    fields = []
    blocks = re.split(r'\n\s*\n', content)
    field_header = re.compile(r'^(\d+(?:\.\d+)*)\s+(.+)$', re.MULTILINE)

    for block in blocks:
        block = block.strip()
        if not block:
            continue
        match = field_header.search(block)
        if not match:
            continue

        field_code = match.group(1)
        field_name = match.group(2)

        value_m = re.search(r'^Value:\s*$', block, re.MULTILINE)
        if not value_m:
            continue

        value_text = block[value_m.end():].strip()
        evidence_m = re.search(r'^Uploaded Evidence:', value_text, re.MULTILINE)
        if evidence_m:
            value_text = value_text[:evidence_m.start()].strip()

        if value_text == "Not filled":
            value_text = ""

        fields.append({
            "field_code": field_code,
            "field_name": field_name,
            "value": value_text,
        })

    return fields


def _remove_empty_tree(path) -> None:
    if not path.exists() or not path.is_dir():
        return
    for child in path.iterdir():
        if child.is_dir():
            _remove_empty_tree(child)
    try:
        path.rmdir()
    except OSError:
        return


@router.post("/upload")
async def upload_local_file(
    file: UploadFile = File(...),
    application_id: str = Form(...),
    application_no: str = Form("application"),
    application_name: str = Form("MDMA Application"),
    section_code: str = Form("additional"),
    section_name: str = Form("Additional Documents"),
    field_code: str = Form("additional"),
    field_name: str = Form("Additional supporting document"),
    device_list_name: str = Form(""),
    document_kind: str = Form("required_item"),
) -> dict:
    content = await file.read()
    extension = validate_upload_file(file, len(content))
    digest = hashlib.sha256(content).hexdigest()
    uploaded_at = datetime.now(UTC).isoformat()

    section_dir = _application_root(application_no, application_id) / _section_folder(section_code, section_name)
    target_dir = _nested_item_dir(section_dir, field_code, field_name, device_list_name)
    target_dir.mkdir(parents=True, exist_ok=True)

    stored_filename = unique_uploaded_storage_name(target_dir, file.filename or "document")
    path = target_dir / stored_filename
    path.write_bytes(content)

    return {
        "original_filename": file.filename,
        "stored_filename": stored_filename,
        "extension": extension,
        "file_hash": digest,
        "file_size": len(content),
        "uploaded_at": uploaded_at,
        "document_kind": document_kind,
        "storage_path": str(path),
        "relative_path": str(path.relative_to(settings.storage_path)),
        "application_name": application_name,
        "section_code": section_code,
        "field_code": field_code,
    }


@router.post("/ensure-structure")
async def ensure_local_folder_structure(payload: LocalFolderStructureRequest) -> dict:
    root = _application_root(payload.application_no, payload.application_id)
    root.mkdir(parents=True, exist_ok=True)

    sections_by_code = {section.section_code: section for section in payload.sections}
    created_dirs = [root]

    for section in payload.sections:
        section_dir = root / _section_folder(section.section_code, section.section_name)
        section_dir.mkdir(parents=True, exist_ok=True)
        (section_dir / "additional_documents").mkdir(parents=True, exist_ok=True)
        created_dirs.extend([section_dir, section_dir / "additional_documents"])

    for item in payload.items:
        section = sections_by_code.get(item.section_code)
        section_name = section.section_name if section else f"Section {item.section_code}"
        section_dir = root / _section_folder(item.section_code, section_name)
        field_dir = _nested_item_dir(section_dir, item.field_code, item.field_name, item.device_list_name)
        field_dir.mkdir(parents=True, exist_ok=True)
        created_dirs.append(field_dir)

    section_six = sections_by_code.get("6")
    if section_six:
        section_six_dir = root / _section_folder("6", section_six.section_name)
        _remove_empty_tree(section_six_dir / "6.1")
        device_names = {
            item.device_list_name
            for item in payload.items
            if item.section_code == "6" and item.device_list_name
        }
        for device_name in device_names:
            _remove_empty_tree(section_six_dir / _folder_segment(device_name, "device") / "6.1")

    return {
        "application_name": payload.application_name,
        "root": str(root),
        "relative_root": str(root.relative_to(settings.storage_path)),
        "directories_checked": len(created_dirs),
    }


@router.post("/write-device-info")
async def write_device_info_text(payload: DeviceInfoTextRequest) -> dict:
    if not payload.device_list_name.strip():
        raise HTTPException(status_code=400, detail="Device/list name is required.")

    root = _application_root(payload.application_no, payload.application_id)
    section_dir = root / _section_folder("6", payload.section_name)
    device_dir = _device_list_dir(section_dir, payload.device_list_name)
    device_dir.mkdir(parents=True, exist_ok=True)

    updated_at = datetime.now(UTC).isoformat()
    lines = [
        "SFDA MDMA Section 6 Device and Accessories Information",
        f"Application No: {payload.application_no}",
        f"Application Name: {payload.application_name}",
        f"Device/List: {payload.device_list_name}",
        f"Updated At: {updated_at}",
        "",
        "Copy-paste content for SFDA MDMA portal:",
        "",
    ]

    for field in sorted(payload.fields, key=lambda row: _field_sort_key(row.field_code)):
        lines.extend([
            f"{field.field_code} {field.field_name}",
            "Value:",
            field.value.strip() or "Not filled",
        ])
        if field.compliance_notes.strip():
            lines.extend(["Compliance Notes:", field.compliance_notes.strip()])
        if field.documents:
            lines.append("Uploaded Evidence:")
            lines.extend([f"- {document}" for document in field.documents])
        lines.append("")

    path = device_dir / "SFDA_Portal_Copy_Paste_Info.txt"
    path.write_text("\n".join(lines).strip() + "\n", encoding="utf-8")

    return {
        "device_list_name": payload.device_list_name,
        "updated_at": updated_at,
        "storage_path": str(path),
        "relative_path": str(path.relative_to(settings.storage_path)),
    }


@router.post("/read-device-info")
async def read_device_info_text(payload: ReadDeviceInfoRequest) -> dict:
    if not payload.device_list_name.strip():
        raise HTTPException(status_code=400, detail="Device/list name is required.")

    root = _application_root(payload.application_no, payload.application_id)
    section_dir = root / _section_folder("6", payload.section_name)
    device_dir = _device_list_dir(section_dir, payload.device_list_name)
    path = device_dir / "SFDA_Portal_Copy_Paste_Info.txt"

    if not path.exists():
        return {"device_list_name": payload.device_list_name, "fields": []}

    content = path.read_text(encoding="utf-8")
    fields = _parse_device_info_text(content)

    return {
        "device_list_name": payload.device_list_name,
        "storage_path": str(path),
        "relative_path": str(path.relative_to(settings.storage_path)),
        "fields": fields,
    }


@router.post("/delete-structure")
async def delete_local_folder_structure(payload: LocalFolderDeleteRequest) -> dict:
    root = _application_root(payload.application_no, payload.application_id).resolve()
    storage_root = settings.storage_path.resolve()
    if root == storage_root or storage_root not in root.parents:
        return {"deleted": False, "root": str(root), "message": "Refused to delete outside application storage."}
    if root.exists():
        shutil.rmtree(root)
        return {"deleted": True, "root": str(root)}
    return {"deleted": False, "root": str(root), "message": "Application storage folder did not exist."}


@router.post("/open-structure")
async def open_local_folder_structure(payload: LocalFolderOpenRequest) -> dict:
    if payload.relative_root:
        root = (settings.storage_path / payload.relative_root).resolve()
    else:
        root = _application_root(payload.application_no, payload.application_id).resolve()
    storage_root = settings.storage_path.resolve()
    if root == storage_root or storage_root not in root.parents:
        raise HTTPException(status_code=400, detail="Refused to open folder outside application storage.")
    if not root.exists():
        raise HTTPException(status_code=404, detail="Application folder does not exist in storage.")
    try:
        if sys.platform.startswith("win"):
            os.startfile(root)
        elif sys.platform == "darwin":
            subprocess.run(["open", str(root)], check=True)
        else:
            subprocess.run(["xdg-open", str(root)], check=True)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to open folder: {exc}")
    return {"opened": True, "root": str(root)}


@router.post("/delete-section6-device-folder")
async def delete_section_six_device_folder(payload: SectionSixDeviceFolderDeleteRequest) -> dict:
    if not payload.device_list_name.strip():
        raise HTTPException(status_code=400, detail="Device/list name is required.")

    root = _application_root(payload.application_no, payload.application_id).resolve()
    section_dir = (root / _section_folder("6", payload.section_name)).resolve()
    device_dir = _device_list_dir(section_dir, payload.device_list_name).resolve()
    if device_dir == section_dir or section_dir not in device_dir.parents:
        raise HTTPException(status_code=400, detail="Refused to delete outside Section 6 device storage.")
    if device_dir.name.upper() == "COMMON":
        raise HTTPException(status_code=400, detail="Refused to delete the Section 6 COMMON folder as a device.")
    if device_dir.exists():
        if not device_dir.is_dir():
            raise HTTPException(status_code=400, detail="Device storage path is not a folder.")
        shutil.rmtree(device_dir)
        return {
            "deleted": True,
            "device_list_name": payload.device_list_name,
            "root": str(device_dir),
        }
    return {
        "deleted": False,
        "device_list_name": payload.device_list_name,
        "root": str(device_dir),
        "message": "Device folder did not exist in storage.",
    }


@router.post("/delete-file")
async def delete_local_file(payload: LocalFileDeleteRequest) -> dict:
    storage_root = settings.storage_path.resolve()
    target = (storage_root / payload.relative_path).resolve()
    if target == storage_root or storage_root not in target.parents:
        raise HTTPException(status_code=400, detail="Refused to delete outside project storage.")
    if target.exists() and not target.is_file():
        raise HTTPException(status_code=400, detail="The selected storage path is not a file.")
    if target.exists():
        target.unlink()
        return {"deleted": True, "relative_path": payload.relative_path}
    return {"deleted": False, "relative_path": payload.relative_path, "message": "File did not exist in storage."}


class SyncFilesRequest(BaseModel):
    application_id: str
    application_no: str


class SyncStatusRequest(BaseModel):
    application_id: str


class WatcherToggleRequest(BaseModel):
    application_id: str
    application_no: str
    enabled: bool


_sync_history: dict[str, dict] = {}


@router.post("/sync-files")
async def sync_files_endpoint(
    payload: SyncFilesRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    app_id_str = payload.application_id
    try:
        app_id = UUID(app_id_str)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid application_id format")

    application = await db.get(Application, app_id)
    if not application or application.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Application not found")

    result = await sync_application_files(
        db,
        application=application,
        user_id=current_user.id,
        application_no=payload.application_no,
        application_id=app_id_str,
    )

    _sync_history[app_id_str] = {
        "application_no": payload.application_no,
        "last_scanned_at": result["scanned_at"],
        "total_on_disk": result["total_on_disk"],
        "new_documents": result["new_documents"],
        "existing_documents": result["existing_documents"],
        "missing_documents": result["missing_documents"],
    }

    return result


@router.post("/sync-status")
async def sync_status_endpoint(payload: SyncStatusRequest) -> dict:
    info = _sync_history.get(payload.application_id, {})
    folder = dossier_folder_exists(
        info.get("application_no", ""),
        payload.application_id,
    ) if info else False
    return {
        "application_id": payload.application_id,
        "last_scanned_at": info.get("last_scanned_at"),
        "total_on_disk": info.get("total_on_disk", 0),
        "new_documents": info.get("new_documents", 0),
        "existing_documents": info.get("existing_documents", 0),
        "missing_documents": info.get("missing_documents", 0),
        "folder_exists": dossier_folder_exists(
            info.get("application_no", ""),
            payload.application_id,
        ) if info.get("application_no") else False,
        "watcher_active": get_watcher_status(payload.application_id),
    }


@router.post("/watcher/toggle")
async def watcher_toggle_endpoint(payload: WatcherToggleRequest) -> dict:
    app_id = payload.application_id
    if payload.enabled:
        success = start_watcher_for_application(app_id, payload.application_no)
        return {
            "application_id": app_id,
            "watcher_active": success,
            "message": "File watcher started" if success else "File watcher already running or unavailable",
        }
    else:
        success = stop_watcher_for_application(app_id)
        return {
            "application_id": app_id,
            "watcher_active": False,
            "message": "File watcher stopped" if success else "File watcher was not running",
        }


@router.get("/watcher/status")
async def watcher_status_endpoint() -> dict:
    return {"active_watchers": get_watcher_status(None)}
