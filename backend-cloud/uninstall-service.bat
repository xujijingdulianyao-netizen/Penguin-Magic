@echo off
chcp 65001 >nul
echo ==========================================
echo   FlowCanvas 后端服务 - 卸载服务
echo ==========================================
echo.

:: 检查管理员权限
net session >nul 2>&1
if errorlevel 1 (
    echo [错误] 请以管理员身份运行此脚本
    pause
    exit /b 1
)

set SERVICE_NAME=FlowCanvasBackend
set NSSM_PATH=%~dp0nssm.exe

echo [信息] 停止服务...
net stop %SERVICE_NAME% >nul 2>&1

echo [信息] 卸载服务...
if exist "%NSSM_PATH%" (
    "%NSSM_PATH%" remove %SERVICE_NAME% confirm >nul 2>&1
) else (
    sc delete %SERVICE_NAME% >nul 2>&1
)

echo.
echo [成功] 服务已卸载
echo.
pause
