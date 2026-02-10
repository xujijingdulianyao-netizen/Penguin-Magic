@echo off
chcp 65001 >nul
title FlowCanvas 后端 - 初始化数据库
echo ==========================================
echo   FlowCanvas 后端服务 - 初始化数据库
echo ==========================================
echo.

:: 静默模式检查
set "SILENT_MODE=0"
if "%1"=="--silent" set "SILENT_MODE=1"

:: 检查是否已有数据库
if exist "prisma\dev.db" (
    echo [信息] 检测到已有数据库文件，跳过初始化
    goto :end
)

echo [信息] 正在初始化数据库...
echo [信息] 这可能需要几分钟时间...

:: 使用 npx 运行 prisma，设置超时
call npx prisma db push --accept-data-loss --skip-generate

if errorlevel 1 (
    echo [错误] 数据库初始化失败！
    if %SILENT_MODE%==1 (
        timeout /t 3 /nobreak >nul
        exit /b 1
    )
    pause
    exit /b 1
)

echo.
echo [成功] 数据库初始化完成！

:end
echo.
echo ==========================================

:: 静默模式：短暂等待后退出
if %SILENT_MODE%==1 (
    timeout /t 2 /nobreak >nul
    exit /b 0
)

timeout /t 2 /nobreak >nul
