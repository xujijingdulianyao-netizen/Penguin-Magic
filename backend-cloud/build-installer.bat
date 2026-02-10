@echo off
chcp 65001 >nul
title FlowCanvas 后端 - 构建安装程序
echo ==========================================
echo   FlowCanvas 后端服务 - 构建安装程序
echo ==========================================
echo.

:: 检查 Inno Setup
if not exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" (
    if not exist "C:\Program Files\Inno Setup 6\ISCC.exe" (
        echo [错误] 未检测到 Inno Setup！
        echo [信息] 请先下载并安装 Inno Setup 6
        echo [信息] 下载地址: https://jrsoftware.org/isdl.php
        echo.
        echo [信息] 是否自动下载？(需要联网)
        choice /c yn /m "请选择"
        if errorlevel 2 (
            pause
            exit /b 1
        )
        
        echo [信息] 正在下载 Inno Setup...
        powershell -Command "Invoke-WebRequest -Uri 'https://jrsoftware.org/download.php/is.exe' -OutFile 'is.exe'"
        echo [信息] 请手动安装 is.exe，然后重新运行此脚本
        start is.exe
        pause
        exit /b 1
    )
)

echo [信息] 检查环境...

:: 检查 Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Node.js！
    echo [信息] 请先安装 Node.js 18+
    pause
    exit /b 1
)

echo [信息] Node.js 版本: 
node --version
echo.

:: 安装依赖
echo [信息] 步骤 1/4: 安装依赖...
call npm install
if errorlevel 1 (
    echo [错误] 依赖安装失败！
    pause
    exit /b 1
)
echo [成功] 依赖安装完成
echo.

:: 生成 Prisma 客户端
echo [信息] 步骤 2/4: 生成数据库客户端...
call npx prisma generate
if errorlevel 1 (
    echo [错误] Prisma 客户端生成失败！
    pause
    exit /b 1
)
echo [成功] 数据库客户端生成完成
echo.

:: 创建必要的批处理文件
echo [信息] 步骤 3/4: 准备安装文件...

:: 确保所有批处理文件存在
if not exist "install-deps.bat" (
    echo [错误] 缺少 install-deps.bat
    pause
    exit /b 1
)

if not exist "init-db.bat" (
    echo [错误] 缺少 init-db.bat
    pause
    exit /b 1
)

if not exist "create-admin.bat" (
    echo [错误] 缺少 create-admin.bat
    pause
    exit /b 1
)

if not exist "config-firewall.bat" (
    echo [错误] 缺少 config-firewall.bat
    pause
    exit /b 1
)

if not exist "install-service.bat" (
    echo [错误] 缺少 install-service.bat
    pause
    exit /b 1
)

if not exist "uninstall-service.bat" (
    echo [错误] 缺少 uninstall-service.bat
    pause
    exit /b 1
)

if not exist "start-server.bat" (
    echo [错误] 缺少 start-server.bat
    pause
    exit /b 1
)

echo [成功] 安装文件准备完成
echo.

:: 构建安装程序
echo [信息] 步骤 4/4: 构建安装程序...

set "ISCC=C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
if not exist "%ISCC%" set "ISCC=C:\Program Files\Inno Setup 6\ISCC.exe"

"%ISCC%" "installer\setup.iss"

if errorlevel 1 (
    echo [错误] 安装程序构建失败！
    pause
    exit /b 1
)

echo.
echo ==========================================
echo [成功] 安装程序构建完成！
echo ==========================================
echo.
echo [信息] 安装程序位置:
echo        ..\release\FlowCanvas-Backend-Setup.exe
echo.
echo [信息] 文件大小:
for %%I in ("..\release\FlowCanvas-Backend-Setup.exe") do (
    echo        %%~zI bytes
echo.
)
echo [信息] 使用方法:
echo        1. 将安装程序复制到服务器
echo        2. 双击运行
echo        3. 按向导完成安装
echo.
pause
