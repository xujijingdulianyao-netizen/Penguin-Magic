@echo off
chcp 65001 >nul
echo ==========================================
echo   FlowCanvas 后端服务
echo ==========================================
echo.

:: 静默模式检查
set "SILENT_MODE=0"
if "%1"=="--silent" set "SILENT_MODE=1"

:: 设置环境变量
set NODE_ENV=production
set PORT=3000
set HOST=0.0.0.0

:: 检查 Node.js 是否安装
node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js
    if %SILENT_MODE%==1 (
        timeout /t 3 /nobreak >nul
        exit /b 1
    )
    pause
    exit /b 1
)

echo [信息] 正在启动后端服务...
echo [信息] 服务地址: http://localhost:3000
echo [信息] 管理后台: http://localhost:3000/admin
echo.

:: 启动服务
node src/server.js

:: 如果服务异常退出
echo.
echo [错误] 服务已停止

:: 静默模式：不暂停
if %SILENT_MODE%==1 (
    timeout /t 3 /nobreak >nul
    exit /b 0
)

pause
