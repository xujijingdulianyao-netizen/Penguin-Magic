@echo off
echo ==========================================
echo   FlowCanvas Backend Service
echo ==========================================
echo.

:: Silent mode check
set "SILENT_MODE=0"
if "%1"=="--silent" set "SILENT_MODE=1"

:: Set environment variables
set NODE_ENV=production
set PORT=3000
set HOST=0.0.0.0

:: Use bundled Node.js
set NODE_PATH=%~dp0node.exe

:: Check if bundled Node.js exists
if not exist "%NODE_PATH%" (
    echo [Error] Bundled Node.js not found at %NODE_PATH%
    echo [Info] Trying system Node.js...
    set NODE_PATH=node
)

:: Check Node.js version
"%NODE_PATH%" --version >nul 2>&1
if errorlevel 1 (
    echo [Error] Node.js not detected, please install Node.js
    if %SILENT_MODE%==1 (
        timeout /t 3 /nobreak >nul
        exit /b 1
    )
    pause
    exit /b 1
)

echo [Info] Starting backend service...
echo [Info] Service address: http://localhost:3000
echo [Info] Admin panel: http://localhost:3000/admin
echo.

:: Start service
"%NODE_PATH%" src/server.js

:: If service exits unexpectedly
echo.
echo [Error] Service stopped

:: Silent mode: don't pause
if %SILENT_MODE%==1 (
    timeout /t 3 /nobreak >nul
    exit /b 0
)

pause
