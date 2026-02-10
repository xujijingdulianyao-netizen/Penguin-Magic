@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
title FlowCanvas 后端 - 自动更新
echo ==========================================
echo   FlowCanvas 后端服务 - 自动更新
echo ==========================================
echo.

:: 配置
set "UPDATE_SERVER="
if exist "update-server.conf" (
    set /p UPDATE_SERVER=<"update-server.conf"
)

if "%UPDATE_SERVER%"=="" (
    echo [错误] 未配置更新服务器！
    pause
    exit /b 1
)

set "CURRENT_VERSION=1.0.0"
if exist "package.json" (
    for /f "tokens=2 delims=:," %%a in ('findstr "version" package.json ^| head -1') do (
        set "CURRENT_VERSION=%%a"
        set "CURRENT_VERSION=!CURRENT_VERSION:"=!"
        set "CURRENT_VERSION=!CURRENT_VERSION: =!"
    )
)

set "TEMP_DIR=%TEMP%\FlowCanvas-Update"
set "BACKUP_DIR=%TEMP%\FlowCanvas-Backup-%date:~0,4%%date:~5,2%%date:~8,2%-%time:~0,2%%time:~3,2%%time:~6,2%"
set "BACKUP_DIR=!BACKUP_DIR: =0!"

echo [信息] 当前版本: %CURRENT_VERSION%
echo [信息] 更新服务器: %UPDATE_SERVER%
echo.

:: 步骤 1: 停止服务
echo [步骤 1/6] 停止后端服务...
net stop FlowCanvasBackend >nul 2>&1
if errorlevel 1 (
    echo [警告] 服务停止失败，可能未运行
) else (
    echo [成功] 服务已停止
)
echo.

:: 步骤 2: 备份当前版本
echo [步骤 2/6] 备份当前版本...
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"
xcopy /E /I /Y "src" "%BACKUP_DIR%\src\" >nul
xcopy /E /I /Y "prisma" "%BACKUP_DIR%\prisma\" >nul
copy "package.json" "%BACKUP_DIR%\" >nul
copy "package-lock.json" "%BACKUP_DIR%\" >nul
echo [成功] 备份完成: %BACKUP_DIR%
echo.

:: 步骤 3: 下载更新
echo [步骤 3/6] 下载更新包...
if exist "%TEMP_DIR%" rmdir /s /q "%TEMP_DIR%"
mkdir "%TEMP_DIR%"

powershell -Command "
try {
    $downloadUrl = '%UPDATE_SERVER%/api/update/backend/download'
    $outputFile = '%TEMP_DIR%\update-package.zip'
    
    Write-Host '[信息] 下载地址: ' $downloadUrl
    Invoke-WebRequest -Uri $downloadUrl -OutFile $outputFile -TimeoutSec 300
    
    if (Test-Path $outputFile) {
        Write-Host '[成功] 下载完成'
        exit 0
    } else {
        Write-Host '[错误] 下载失败'
        exit 1
    }
} catch {
    Write-Host '[错误] 下载失败: ' $_.Exception.Message
    exit 1
}
"

if errorlevel 1 (
    echo [错误] 更新包下载失败！
    echo [信息] 正在恢复备份...
    xcopy /E /I /Y "%BACKUP_DIR%\*" ".\" >nul
    net start FlowCanvasBackend >nul 2>&1
    pause
    exit /b 1
)
echo.

:: 步骤 4: 解压更新
echo [步骤 4/6] 解压更新包...
powershell -Command "
try {
    Expand-Archive -Path '%TEMP_DIR%\update-package.zip' -DestinationPath '%TEMP_DIR%\extracted' -Force
    Write-Host '[成功] 解压完成'
    exit 0
} catch {
    Write-Host '[错误] 解压失败: ' $_.Exception.Message
    exit 1
}
"

if errorlevel 1 (
    echo [错误] 解压失败！
    echo [信息] 正在恢复备份...
    xcopy /E /I /Y "%BACKUP_DIR%\*" ".\" >nul
    net start FlowCanvasBackend >nul 2>&1
    pause
    exit /b 1
)
echo.

:: 步骤 5: 应用更新
echo [步骤 5/6] 应用更新...

:: 保留用户数据
if exist "prisma\dev.db" (
    copy "prisma\dev.db" "%TEMP_DIR%\dev.db.backup" >nul
    echo [信息] 数据库已备份
)

if exist ".env" (
    copy ".env" "%TEMP_DIR%\.env.backup" >nul
    echo [信息] 配置文件已备份
)

if exist "uploads" (
    xcopy /E /I /Y "uploads" "%TEMP_DIR%\uploads.backup\" >nul
    echo [信息] 上传文件已备份
)

:: 复制新文件
xcopy /E /I /Y "%TEMP_DIR%\extracted\*" ".\" >nul

:: 恢复用户数据
if exist "%TEMP_DIR%\dev.db.backup" (
    copy "%TEMP_DIR%\dev.db.backup" "prisma\dev.db" >nul
    echo [信息] 数据库已恢复
)

if exist "%TEMP_DIR%\.env.backup" (
    copy "%TEMP_DIR%\.env.backup" ".env" >nul
    echo [信息] 配置文件已恢复
)

if exist "%TEMP_DIR%\uploads.backup" (
    xcopy /E /I /Y "%TEMP_DIR%\uploads.backup\*" "uploads\" >nul
    echo [信息] 上传文件已恢复
)

:: 安装新依赖
echo [信息] 安装新依赖...
call npm install --production
if errorlevel 1 (
    echo [警告] 依赖安装可能有问题，但继续启动服务
)

:: 更新数据库
echo [信息] 更新数据库...
call npx prisma db push --accept-data-loss
if errorlevel 1 (
    echo [警告] 数据库更新可能有问题
)

echo [成功] 更新应用完成
echo.

:: 步骤 6: 启动服务
echo [步骤 6/6] 启动后端服务...
net start FlowCanvasBackend
if errorlevel 1 (
    echo [错误] 服务启动失败！
    echo [信息] 请手动检查: net start FlowCanvasBackend
    pause
    exit /b 1
)
echo [成功] 服务已启动
echo.

:: 清理临时文件
echo [信息] 清理临时文件...
rmdir /s /q "%TEMP_DIR%" >nul 2>&1
echo [成功] 清理完成
echo.

:: 读取新版本
set "NEW_VERSION=1.0.0"
if exist "package.json" (
    for /f "tokens=2 delims=:," %%a in ('findstr "version" package.json ^| head -1') do (
        set "NEW_VERSION=%%a"
        set "NEW_VERSION=!NEW_VERSION:"=!"
        set "NEW_VERSION=!NEW_VERSION: =!"
    )
)

echo ==========================================
echo [成功] 后端更新完成！
echo ==========================================
echo.
echo [信息] 旧版本: %CURRENT_VERSION%
echo [信息] 新版本: %NEW_VERSION%
echo [信息] 备份位置: %BACKUP_DIR%
echo [信息] 服务状态: 运行中
echo.
echo [信息] 按任意键退出...
pause >nul
