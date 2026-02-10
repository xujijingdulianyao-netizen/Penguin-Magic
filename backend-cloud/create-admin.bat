@echo off
chcp 65001 >nul
title FlowCanvas 后端 - 创建管理员账号
echo ==========================================
echo   FlowCanvas 后端服务 - 创建管理员账号
echo ==========================================
echo.

:: 静默模式检查
set "SILENT_MODE=0"
if "%1"=="--silent" set "SILENT_MODE=1"

echo [信息] 正在检查/创建管理员账号...

:: 使用独立的 JS 文件创建管理员
call node create-admin.js

if errorlevel 1 (
    echo [错误] 创建管理员账号失败！
    if %SILENT_MODE%==1 (
        timeout /t 3 /nobreak >nul
        exit /b 1
    )
    pause
    exit /b 1
)

echo.
echo ==========================================
echo [成功] 管理员账号检查完成！
echo ==========================================
echo.

:: 静默模式：不暂停
if %SILENT_MODE%==1 (
    timeout /t 2 /nobreak >nul
    exit /b 0
)

echo [信息] 管理后台地址: http://localhost:3000/admin
echo.
timeout /t 3 /nobreak >nul
