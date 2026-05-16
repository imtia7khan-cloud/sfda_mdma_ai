@echo off
cd /d "%~dp0"
set ELECTRON_PORT=8001
.venv\Scripts\python run_server.py
