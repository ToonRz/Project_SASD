@echo off
setlocal
cd /d "%~dp0"

echo ==================================================
echo   Project_SASD - Webboard App Launcher
echo ==================================================
echo.

where dotnet >nul 2>&1
if not errorlevel 1 goto dotnet_ok
if not exist "C:\Program Files\dotnet\dotnet.exe" goto no_dotnet
set "PATH=C:\Program Files\dotnet;%PATH%"
goto dotnet_ok

:no_dotnet
echo [ERROR] .NET SDK 10 not found. Please install .NET 10 SDK first.
pause
exit /b 1

:dotnet_ok
echo [1/3] Checking Docker and starting PostgreSQL...
docker info >nul 2>&1
if not errorlevel 1 goto docker_ready

if not exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
    echo [ERROR] Docker Desktop is not running. Please open Docker Desktop first.
    pause
    exit /b 1
)

echo       Docker Desktop is not running. Starting it now...
start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
set /a tries=0

:wait_docker
timeout /t 3 /nobreak >nul
docker info >nul 2>&1
if not errorlevel 1 goto docker_ready
set /a tries+=1
if %tries% lss 20 goto wait_docker
echo [ERROR] Timed out waiting for Docker Desktop. Please open Docker Desktop and try again.
pause
exit /b 1

:docker_ready
docker compose up -d db
if errorlevel 1 (
    echo [ERROR] Failed to start PostgreSQL container.
    pause
    exit /b 1
)

if exist "src\webboard-web\node_modules" goto launch_apps
echo [2/3] Installing Frontend dependencies (first run)...
call npm ci --prefix src\webboard-web
if errorlevel 1 (
    echo [ERROR] npm ci failed.
    pause
    exit /b 1
)

:launch_apps
echo [2/3] Starting Backend API (http://localhost:5001)...
start "Webboard Backend API (5001)" cmd /k dotnet run --project src\Webboard.Api

echo [3/3] Starting Frontend Web (http://localhost:5173)...
start "Webboard Frontend (5173)" cmd /k npm run dev --prefix src\webboard-web

echo.
echo       Waiting for Backend API (port 5001) to be ready...
set /a api_tries=0

:wait_api
timeout /t 2 /nobreak >nul
curl -sf http://localhost:5001/api/rooms >nul 2>&1
if not errorlevel 1 goto api_ready
set /a api_tries+=1
if %api_tries% lss 30 goto wait_api
echo [WARN] Backend API is taking longer than expected. Check the Backend window.

:api_ready
echo.
echo ==================================================
echo   Webboard App is ready!
echo   - Frontend   : http://localhost:5173
echo   - Swagger UI : http://localhost:5001/swagger
echo.
echo   To stop: close the Backend & Frontend windows (or Ctrl+C)
echo   and run "docker compose stop db" to stop PostgreSQL.
echo ==================================================
start "" "http://localhost:5173"
endlocal