@echo off
chcp 65001 >nul
echo ==========================================
echo   FlowCanvas 后端服务 - Windows服务安装
echo ==========================================
echo.

:: 静默模式检查
set "SILENT_MODE=0"
if "%1"=="--silent" set "SILENT_MODE=1"

:: 检查管理员权限
net session >nul 2>&1
if errorlevel 1 (
    echo [错误] 请以管理员身份运行此脚本
    if %SILENT_MODE%==1 (
        timeout /t 3 /nobreak >nul
        exit /b 1
    )
    pause
    exit /b 1
)

:: 设置变量
set SERVICE_NAME=FlowCanvasBackend
set SERVICE_DISPLAY=FlowCanvas 后端服务
set NODE_PATH=%~dp0node.exe
set SERVICE_JS=%~dp0src\server.js
set WORK_DIR=%~dp0

:: 检查 Node.js
if not exist "%NODE_PATH%" (
    echo [信息] 使用系统 Node.js
    set NODE_PATH=node
)

:: 使用 nssm 安装服务
set NSSM_PATH=%~dp0nssm.exe

if not exist "%NSSM_PATH%" (
    echo [错误] 未找到 nssm.exe，请下载并放置到当前目录
    echo [信息] 下载地址: https://nssm.cc/download
    if %SILENT_MODE%==1 (
        timeout /t 3 /nobreak >nul
        exit /b 1
    )
    pause
    exit /b 1
)

:: 停止并删除旧服务
echo [信息] 停止旧服务...
net stop %SERVICE_NAME% >nul 2>&1
"%NSSM_PATH%" remove %SERVICE_NAME% confirm >nul 2>&1

:: 安装新服务
echo [信息] 安装服务...
"%NSSM_PATH%" install %SERVICE_NAME% "%NODE_PATH%"
"%NSSM_PATH%" set %SERVICE_NAME% Application "%NODE_PATH%"
"%NSSM_PATH%" set %SERVICE_NAME% AppParameters "%SERVICE_JS%"
"%NSSM_PATH%" set %SERVICE_NAME% AppDirectory "%WORK_DIR%"
"%NSSM_PATH%" set %SERVICE_NAME% DisplayName "%SERVICE_DISPLAY%"
"%NSSM_PATH%" set %SERVICE_NAME% Description "FlowCanvas AI图像生成后端服务"
"%NSSM_PATH%" set %SERVICE_NAME% Start SERVICE_AUTO_START
"%NSSM_PATH%" set %SERVICE_NAME% AppStdout "%WORK_DIR%logs\service.log"
"%NSSM_PATH%" set %SERVICE_NAME% AppStderr "%WORK_DIR%logs\error.log"
"%NSSM_PATH%" set %SERVICE_NAME% AppRotateFiles 1
"%NSSM_PATH%" set %SERVICE_NAME% AppRotateBytes 10485760

:: 创建日志目录
if not exist "%WORK_DIR%logs" mkdir "%WORK_DIR%logs"

:: 启动服务（非阻塞方式）
echo [信息] 正在启动服务...
echo [信息] 服务将在后台启动，可能需要几秒钟...

:: 使用 start 命令在后台启动服务，不等待完成
start /b cmd /c "net start %SERVICE_NAME% >nul 2>&1"

:: 等待2秒让服务开始启动
timeout /t 2 /nobreak >nul

echo.
echo ==========================================
echo [成功] 服务已安装！
echo.
echo 服务名称: %SERVICE_NAME%
echo 访问地址: http://localhost:3000
echo 管理后台: http://localhost:3000/admin
echo.
echo [信息] 服务正在后台启动，请稍等片刻...
echo ==========================================
echo.

:: 静默模式：不暂停
if %SILENT_MODE%==1 (
    timeout /t 2 /nobreak >nul
    exit /b 0
)

pause
