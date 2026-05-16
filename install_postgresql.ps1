param(
    [string]$PostgresPassword = "sfda_password",
    [string]$DatabaseName = "sfda_mdma",
    [string]$DbUser = "sfda",
    [string]$InstallDir = "$env:ProgramFiles\PostgreSQL\17",
    [switch]$Silent
)

$ErrorActionPreference = "Stop"
$logFile = "$PSScriptRoot\postgresql_install.log"

function Log {
    param([string]$msg)
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    "$timestamp $msg" | Out-File -FilePath $logFile -Append
    if (-not $Silent) { Write-Host $msg }
}

Log "Starting PostgreSQL setup..."

# Check if PostgreSQL is already installed
$pgExists = Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue
if ($pgExists) {
    Log "PostgreSQL service already exists: $($pgExists.Name)"
} else {
    # Download PostgreSQL installer
    $pgUrl = "https://get.enterprisedb.com/postgresql/postgresql-17.4-1-windows-x64.exe"
    $installerPath = "$env:TEMP\postgresql-installer.exe"

    if (-not (Test-Path $installerPath)) {
        Log "Downloading PostgreSQL 17.4 from $pgUrl..."
        try {
            $webClient = New-Object System.Net.WebClient
            $webClient.DownloadFile($pgUrl, $installerPath)
            Log "Download completed: $installerPath"
        } catch {
            Log "Download failed: $($_.Exception.Message)"
            throw "PostgreSQL download failed. Please install manually from https://www.postgresql.org/download/windows/"
        }
    } else {
        Log "Installer already exists at $installerPath"
    }

    # Install PostgreSQL silently
    Log "Installing PostgreSQL silently..."
    $installArgs = @(
        "--mode", "unattended"
        "--prefix", "`"$InstallDir`""
        "--datadir", "`"$InstallDir\data`""
        "--superaccount", "postgres"
        "--superpassword", "`"$PostgresPassword`""
        "--serviceaccount", "nt authority\networkservice"
        "--enable_acledit", "1"
        "--disable-components", "pgAdmin4,StackBuilder"
    )

    Log "Running: $installerPath $($installArgs -join ' ')"
    $proc = Start-Process -FilePath $installerPath -ArgumentList $installArgs -Wait -PassThru -NoNewWindow
    if ($proc.ExitCode -ne 0) {
        Log "Installer exited with code $($proc.ExitCode)"
        throw "PostgreSQL installation failed (exit code $($proc.ExitCode)). Install manually."
    }
    Log "PostgreSQL installed successfully."
    Start-Sleep -Seconds 3
}

# Find psql path
$psqlPath = Get-ChildItem -Path "$env:ProgramFiles\PostgreSQL", "${env:ProgramFiles(x86)}\PostgreSQL" -Recurse -Filter "psql.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
if (-not $psqlPath) {
    # Try PATH
    $psqlPath = (Get-Command "psql" -ErrorAction SilentlyContinue).Source
}
if (-not $psqlPath) {
    throw "psql.exe not found. PostgreSQL may not be installed correctly."
}
$pgBinDir = Split-Path $psqlPath -Parent
Log "Found psql at: $psqlPath"

# Wait for PostgreSQL to be ready
$maxAttempts = 30
$attempt = 0
$pgReady = $false
while ($attempt -lt $maxAttempts) {
    try {
        & $psqlPath -U postgres -c "SELECT 1" -q 2>&1 | Out-Null
        $pgReady = $true
        break
    } catch {
        $attempt++
        Log "Waiting for PostgreSQL to start (attempt $attempt/$maxAttempts)..."
        Start-Sleep -Seconds 2
    }
}
if (-not $pgReady) {
    throw "PostgreSQL did not start within $maxAttempts attempts. Please check manually."
}
Log "PostgreSQL is running and accepting connections."

# Set password for future connections
$env:PGPASSWORD = $PostgresPassword

# Create database user
$userExists = & $psqlPath -U postgres -t -A -c "SELECT 1 FROM pg_roles WHERE rolname='$DbUser'" 2>&1
if ($userExists -ne "1") {
    Log "Creating database user '$DbUser'..."
    & $psqlPath -U postgres -c "CREATE USER $DbUser WITH PASSWORD '$PostgresPassword'" 2>&1 | ForEach-Object { Log $_ }
    & $psqlPath -U postgres -c "ALTER USER $DbUser CREATEDB" 2>&1 | ForEach-Object { Log $_ }
} else {
    Log "User '$DbUser' already exists."
}

# Create database
$dbExists = & $psqlPath -U postgres -t -A -c "SELECT 1 FROM pg_database WHERE datname='$DatabaseName'" 2>&1
if ($dbExists -ne "1") {
    Log "Creating database '$DatabaseName'..."
    & $psqlPath -U postgres -c "CREATE DATABASE $DatabaseName OWNER $DbUser" 2>&1 | ForEach-Object { Log $_ }
} else {
    Log "Database '$DatabaseName' already exists."
}

# Grant privileges
& $psqlPath -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE $DatabaseName TO $DbUser" 2>&1 | ForEach-Object { Log $_ }

# Test connection as app user
$env:PGPASSWORD = $PostgresPassword
try {
    & $psqlPath -U $DbUser -d $DatabaseName -c "SELECT 1 AS connected" 2>&1 | ForEach-Object { Log $_ }
    Log "Connection test as '$DbUser' to '$DatabaseName' succeeded!"
} catch {
    Log "Connection test failed: $($_.Exception.Message)"
}

Log "PostgreSQL setup complete!"
Log ""
Log "Database: $DatabaseName"
Log "User:     $DbUser"
Log "Password: $PostgresPassword"
Log "Host:     localhost"
Log "Port:     5432"
