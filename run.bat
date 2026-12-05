@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ==================================================
echo   Project_SASD - Webboard App Launcher
echo ==================================================
echo.

:: Ensure dotnet is on PATH if installed in default Program Files location
where dotnet >nul 2>&1
if errorlevel 1 (
    if exist "C:\Program Files\dotnet\dotnet.exe" (
        set "PATH=C:\Program Files\dotnet;%PATH%"
    ) else (
        echo [ERROR] ไม่พบ .NET SDK 10 กรุณาติดตั้งก่อนรันโปรเจกต์
        pause
        exit /b 1
    )
)

:: 1. Check Docker Desktop and start PostgreSQL container
echo [1/3] กำลังตรวจสอบ Docker และเปิดฐานข้อมูล PostgreSQL...
docker info >nul 2>&1
if not errorlevel 1 goto docker_ready

if not exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
    echo [ERROR] กรุณาเปิด Docker Desktop ก่อนรันโปรเจกต์
    pause
    exit /b 1
)

echo       Docker Desktop ยังไม่เปิด กำลังเปิดให้รอสักครู่...
start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
set /a tries=0

:wait_docker
timeout /t 3 /nobreak >nul
docker info >nul 2>&1
if not errorlevel 1 goto docker_ready
set /a tries+=1
if %tries% lss 20 goto wait_docker
echo [ERROR] Docker Desktop ยังไม่พร้อมใช้งาน กรุณาเปิด Docker Desktop แล้วลองใหม่อีกครั้ง
pause
exit /b 1

:docker_ready
docker compose up -d db
if errorlevel 1 (
    echo [ERROR] ไม่สามารถสตาร์ทฐานข้อมูล PostgreSQL ได้
    pause
    exit /b 1
)

:: 2. Install frontend dependencies if node_modules is missing
if not exist "src\webboard-web\node_modules" (
    echo [2/3] กำลังติดตั้ง dependencies ของ Frontend (ครั้งแรก)...
    call npm ci --prefix src\webboard-web
    if errorlevel 1 (
        echo [ERROR] ติดตั้ง npm packages ไม่สำเร็จ
        pause
        exit /b 1
    )
)

:: 3. Launch Backend API and Frontend in separate windows
echo [2/3] กำลังสตาร์ท Backend API (http://localhost:5001)...
start "Webboard Backend API (5001)" cmd /k "set PATH=%PATH% && dotnet run --project src\Webboard.Api"

echo [3/3] กำลังสตาร์ท Frontend Web (http://localhost:5173)...
start "Webboard Frontend (5173)" cmd /k "npm run dev --prefix src\webboard-web"

echo.
echo ==================================================
echo   รันโปรเจกต์เรียบร้อยแล้ว!
echo   - หน้าเว็บ (Frontend) : http://localhost:5173
echo   - Swagger UI (API)   : http://localhost:5001/swagger
echo.
echo   วิธีหยุดรัน: ปิดหน้าต่าง Backend และ Frontend (หรือกด Ctrl+C)
echo   และรัน "docker compose stop db" หากต้องการหยุดฐานข้อมูล
echo ==================================================
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"
endlocal
