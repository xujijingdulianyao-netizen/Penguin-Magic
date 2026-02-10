@echo off
chcp 65001 >nul
title FlowCanvas 后端 - 安装依赖
echo ==========================================
echo   FlowCanvas 后端服务 - 安装依赖
echo ==========================================
echo.
echo [信息] 正在安装 Node.js 依赖...
echo [信息] 这可能需要几分钟时间，请耐心等待
echo.

:: 检查 Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Node.js！
    echo [信息] 请先安装 Node.js 18+ 版本
    echo [信息] 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

echo [信息] Node.js 版本:
node --version
echo.

:: 安装依赖
echo [信息] 执行 npm install...
call npm install

if errorlevel 1 (
    echo [错误] 依赖安装失败！
    pause
    exit /b 1
)

echo.
echo [成功] 依赖安装完成！
echo.

:: 生成 Prisma 客户端
echo [信息] 生成数据库客户端...
call npx prisma generate

if errorlevel 1 (
    echo [错误] Prisma 客户端生成失败！
    pause
    exit /b 1
)

echo.
echo [成功] 数据库客户端生成完成！
echo.

:: 安装 nssm（用于 Windows 服务）
echo [信息] 检查 NSSM 服务管理工具...
if not exist "nssm.exe" (
    echo [信息] 下载 NSSM...
    powershell -Command "Invoke-WebRequest -Uri 'https://nssm.cc/release/nssm-2.24.zip' -OutFile 'nssm.zip'"
    powershell -Command "Expand-Archive -Path 'nssm.zip' -DestinationPath '.' -Force"
    copy "nssm-2.24\win64\nssm.exe" "nssm.exe" >nul
    rmdir /s /q "nssm-2.24" >nul
    del "nssm.zip" >nul
    echo [成功] NSSM 下载完成！
) else (
    echo [信息] NSSM 已存在
)

echo.
echo ==========================================
echo [成功] 所有依赖安装完成！
echo ==========================================
echo.
timeout /t 3 /nobreak >nul
