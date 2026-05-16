from pathlib import Path

from app.core.config import settings
from app.models import Application, ApplicationSection
from app.utils.validators import safe_filename


def application_storage_root(application: Application) -> Path:
    folder = f"{safe_filename(application.application_no)}_{application.id}"
    return settings.storage_path / folder


def create_application_folders(application: Application, sections: list[ApplicationSection]) -> Path:
    root = application_storage_root(application)
    root.mkdir(parents=True, exist_ok=True)
    for section in sections:
        section_folder = f"{section.sort_order:02d}_{safe_filename(section.section_code)}_{safe_filename(section.section_name)}"
        (root / section_folder).mkdir(parents=True, exist_ok=True)
    return root


def required_item_folder(application: Application, section: ApplicationSection, field_code: str) -> Path:
    section_folder = f"{section.sort_order:02d}_{safe_filename(section.section_code)}_{safe_filename(section.section_name)}"
    path = application_storage_root(application) / section_folder / safe_filename(field_code)
    path.mkdir(parents=True, exist_ok=True)
    return path
