@echo off
title SFDA MDMA AI Backend
cd /d "C:\Users\dell\Documents\New project\sfda_mdma_ai"

"C:\Users\dell\Documents\New project\sfda_mdma_ai\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8001

pause