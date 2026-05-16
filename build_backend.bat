@echo off
setlocal enabledelayedexpansion

set VENV_PYTHON=.venv\Scripts\python.exe
set APP_NAME=sfda-backend
set DIST_DIR=dist\%APP_NAME%

if not exist %VENV_PYTHON% (
    echo ERROR: .venv not found. Run: python -m venv .venv
    exit /b 1
)

echo Building %APP_NAME% with PyInstaller...
echo Using: %VENV_PYTHON%

rmdir /s /q "%DIST_DIR%" 2>nul
rmdir /s /q "dist\backend" 2>nul
rmdir /s /q "build\pyinstaller" 2>nul

%VENV_PYTHON% -m PyInstaller ^
    --onedir ^
    --name %APP_NAME% ^
    --distpath dist ^
    --workpath build\pyinstaller ^
    --add-data "app;app" ^
    --add-data "alembic.ini;." ^
    --add-data "alembic;alembic" ^
    --hidden-import "app.core.config" ^
    --hidden-import "app.core.database" ^
    --hidden-import "app.core.exceptions" ^
    --hidden-import "app.core.logger" ^
    --hidden-import "app.core.security" ^
    --hidden-import "app.core.constants" ^
    --hidden-import "app.models" ^
    --hidden-import "app.models.base" ^
    --hidden-import "app.models.user" ^
    --hidden-import "app.models.application" ^
    --hidden-import "app.models.document" ^
    --hidden-import "app.models.master" ^
    --hidden-import "app.models.query" ^
    --hidden-import "app.models.ai_analysis" ^
    --hidden-import "app.models.activity_log" ^
    --hidden-import "app.schemas" ^
    --hidden-import "app.api.routes" ^
    --hidden-import "app.api.deps" ^
    --hidden-import "app.services.seed_service" ^
    --hidden-import "app.services.document_service" ^
    --hidden-import "app.services.extraction_service" ^
    --hidden-import "app.services.folder_builder" ^
    --hidden-import "app.services.rules_engine" ^
    --hidden-import "app.services.scoring_service" ^
    --hidden-import "app.services.activity_service" ^
    --hidden-import "app.services.application_generator" ^
    --hidden-import "app.workers.celery_app" ^
    --hidden-import "app.workers.tasks" ^
    --hidden-import "app.utils.validators" ^
    --hidden-import "passlib.handlers.bcrypt" ^
    --collect-submodules "app" ^
    --collect-all "asyncpg" ^
    --collect-all "passlib" ^
    --collect-all "psycopg_binary" ^
    --collect-all "cryptography" ^
    --exclude-module "tkinter" ^
    --exclude-module "test" ^
    --exclude-module "unittest" ^
    --exclude-module "setuptools" ^
    --exclude-module "pip" ^
    --exclude-module "pkg_resources" ^
    --exclude-module "matplotlib" ^
    --exclude-module "scipy" ^
    --strip ^
    --clean ^
    run_server.py

if errorlevel 1 (
    echo PyInstaller build FAILED.
    pause
    exit /b 1
)

echo.
echo Removing build temp...
rmdir /s /q "build\pyinstaller" 2>nul

echo.
echo === SUCCESS ===
echo Backend built to: dist\%APP_NAME%.exe
echo.
echo Size:
for %%I in (dist\%APP_NAME%.exe) do echo %%~zI bytes
echo.
pause
