# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_submodules
from PyInstaller.utils.hooks import collect_all

datas = [('app', 'app'), ('alembic.ini', '.'), ('alembic', 'alembic')]
binaries = []
hiddenimports = ['app.core.config', 'app.core.database', 'app.core.exceptions', 'app.core.logger', 'app.core.security', 'app.core.constants', 'app.models', 'app.models.base', 'app.models.user', 'app.models.application', 'app.models.document', 'app.models.master', 'app.models.query', 'app.models.ai_analysis', 'app.models.activity_log', 'app.schemas', 'app.api.routes', 'app.api.deps', 'app.services.seed_service', 'app.services.document_service', 'app.services.extraction_service', 'app.services.folder_builder', 'app.services.rules_engine', 'app.services.scoring_service', 'app.services.activity_service', 'app.services.application_generator', 'app.workers.celery_app', 'app.workers.tasks', 'app.utils.validators', 'passlib.handlers.bcrypt']
hiddenimports += collect_submodules('app')
tmp_ret = collect_all('asyncpg')
datas += tmp_ret[0]; binaries += tmp_ret[1]; hiddenimports += tmp_ret[2]
tmp_ret = collect_all('passlib')
datas += tmp_ret[0]; binaries += tmp_ret[1]; hiddenimports += tmp_ret[2]
tmp_ret = collect_all('psycopg_binary')
datas += tmp_ret[0]; binaries += tmp_ret[1]; hiddenimports += tmp_ret[2]
tmp_ret = collect_all('cryptography')
datas += tmp_ret[0]; binaries += tmp_ret[1]; hiddenimports += tmp_ret[2]


a = Analysis(
    ['run_server.py'],
    pathex=[],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['tkinter', 'test', 'unittest', 'setuptools', 'pip', 'pkg_resources', 'matplotlib', 'scipy'],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='sfda-backend',
    debug=False,
    bootloader_ignore_signals=False,
    strip=True,
    upx=True,
    console=True,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=True,
    upx=True,
    upx_exclude=[],
    name='sfda-backend',
)
