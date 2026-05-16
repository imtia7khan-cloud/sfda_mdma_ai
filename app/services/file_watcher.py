import threading
from datetime import UTC, datetime
from pathlib import Path
from typing import Optional

from app.core.config import settings
from app.services.file_scanner import get_dossier_folder
from app.utils.validators import safe_filename

_active_watchers: dict[str, dict] = {}
_watcher_lock = threading.Lock()

WATCHDOG_AVAILABLE = False
try:
    from watchdog.observers import Observer
    from watchdog.events import FileSystemEventHandler

    WATCHDOG_AVAILABLE = True

    class _DossierSyncHandler(FileSystemEventHandler):
        def __init__(self, app_id: str, app_no: str):
            self.app_id = app_id
            self.app_no = app_no
            self.last_trigger: float = 0
            self.cooldown = 3.0

        def on_modified(self, event):
            if event.is_directory:
                return
            self._on_change()

        def on_created(self, event):
            if event.is_directory:
                return
            self._on_change()

        def on_deleted(self, event):
            if event.is_directory:
                return
            self._on_change()

        def on_moved(self, event):
            self._on_change()

        def _on_change(self):
            now = datetime.now(UTC).timestamp()
            if now - self.last_trigger < self.cooldown:
                return
            self.last_trigger = now
            _schedule_sync(self.app_id, self.app_no)
except ImportError:
    pass


class _PollWatcher(threading.Thread):
    def __init__(self, app_id: str, app_no: str, folder: Path, interval: float = 10.0):
        super().__init__(daemon=True)
        self.app_id = app_id
        self.app_no = app_no
        self.folder = folder
        self.interval = interval
        self._stop_event = threading.Event()
        self._known_files: set[str] = set()
        self._initial_scan_done = False

    def run(self):
        while not self._stop_event.is_set():
            try:
                current_files = set()
                if self.folder.exists():
                    for f in self.folder.rglob("*"):
                        if f.is_file():
                            current_files.add(str(f.resolve()))

                if self._initial_scan_done and current_files != self._known_files:
                    _schedule_sync(self.app_id, self.app_no)

                if not self._initial_scan_done:
                    self._initial_scan_done = True

                self._known_files = current_files
            except Exception:
                pass
            self._stop_event.wait(self.interval)

    def stop(self):
        self._stop_event.set()


def _dossier_folder_path(application_no: str, application_id: str) -> Path:
    return get_dossier_folder(application_no, application_id)


def start_watcher_for_application(application_id: str, application_no: str) -> bool:
    with _watcher_lock:
        if application_id in _active_watchers:
            return True

        folder = _dossier_folder_path(application_no, application_id)
        if not folder.exists():
            folder.mkdir(parents=True, exist_ok=True)

        if WATCHDOG_AVAILABLE:
            observer = Observer()
            handler = _DossierSyncHandler(application_id, application_no)
            observer.schedule(handler, str(folder), recursive=True)
            observer.start()
            _active_watchers[application_id] = {
                "type": "watchdog",
                "watcher": observer,
                "folder": str(folder),
                "started_at": datetime.now(UTC).isoformat(),
            }
        else:
            poller = _PollWatcher(application_id, application_no, folder, interval=10.0)
            poller.start()
            _active_watchers[application_id] = {
                "type": "poll",
                "watcher": poller,
                "folder": str(folder),
                "started_at": datetime.now(UTC).isoformat(),
            }

        return True


def stop_watcher_for_application(application_id: str) -> bool:
    with _watcher_lock:
        info = _active_watchers.pop(application_id, None)
        if info is None:
            return False

        watcher = info.get("watcher")
        if WATCHDOG_AVAILABLE and isinstance(watcher, Observer):
            watcher.stop()
            watcher.join(timeout=5)
        elif isinstance(watcher, _PollWatcher):
            watcher.stop()
        return True


def get_watcher_status(application_id: str | None = None) -> bool | dict:
    if application_id is None:
        return {app_id: info["type"] for app_id, info in _active_watchers.items()}
    return application_id in _active_watchers


def stop_all_watchers() -> None:
    for app_id in list(_active_watchers.keys()):
        stop_watcher_for_application(app_id)


_pending_syncs: dict[str, float] = {}


def _schedule_sync(app_id: str, app_no: str) -> None:
    now = datetime.now(UTC).timestamp()
    if app_id in _pending_syncs and now - _pending_syncs[app_id] < 5.0:
        return
    _pending_syncs[app_id] = now
    try:
        import httpx
        base_url = f"http://127.0.0.1:{getattr(settings, 'port', 8000)}"
        httpx.post(
            f"{base_url}/api/local-files/sync-files",
            json={"application_id": app_id, "application_no": app_no},
            timeout=30,
        )
    except Exception:
        pass
