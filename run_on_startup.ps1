$projectDir = "C:\Users\dell\Documents\New project\sfda_mdma_ai"
$pythonExe = Join-Path $projectDir ".venv\Scripts\python.exe"

Set-Location $projectDir
Start-Process -FilePath $pythonExe -ArgumentList '-m uvicorn app.main:app --host 127.0.0.1 --port 8001' -WorkingDirectory $projectDir -WindowStyle Hidden
