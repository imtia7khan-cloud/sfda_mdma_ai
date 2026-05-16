import json
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core.config import settings

router = APIRouter(prefix="/workspace", tags=["Workspace Storage"])


class WorkspaceData(BaseModel):
    apps: list = []
    docs: list = []
    queries: list = []


def workspace_file() -> Path:
    path = settings.storage_path / "workspace"
    path.mkdir(parents=True, exist_ok=True)
    return path / "workspace.json"


@router.get("/load")
async def load_workspace() -> WorkspaceData:
    file = workspace_file()
    if not file.exists():
        return WorkspaceData()
    try:
        data = json.loads(file.read_text("utf-8"))
        return WorkspaceData(**data)
    except Exception:
        return WorkspaceData()


@router.post("/save")
async def save_workspace(data: WorkspaceData) -> dict:
    file = workspace_file()
    file.write_text(data.model_dump_json(indent=2), "utf-8")
    return {"status": "ok"}
