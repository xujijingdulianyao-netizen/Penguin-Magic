@echo off
chcp 65001 >nul
title FlowCanvas 后端 - 检查更新
echo ==========================================
echo   FlowCanvas 后端服务 - 检查更新
echo ==========================================
echo.

:: 读取当前版本
set "CURRENT_VERSION=1.0.0"
if exist "package.json" (
    for /f "tokens=2 delims=:," %%a in ('findstr "version" package.json ^| head -1') do (
        set "CURRENT_VERSION=%%a"
        set "CURRENT_VERSION=!CURRENT_VERSION:"=!"
        set "CURRENT_VERSION=!CURRENT_VERSION: =!"
    )
)

echo [信息] 当前版本: %CURRENT_VERSION%
echo.

:: 检查更新服务器配置
set "UPDATE_SERVER="
if exist "update-server.conf" (
    set /p UPDATE_SERVER=<"update-server.conf"
)

if "%UPDATE_SERVER%"=="" (
    echo [错误] 未配置更新服务器！
    echo [信息] 请创建 update-server.conf 文件，内容为更新服务器地址
echo [示例] echo http://192.168.1.100:3000 ^> update-server.conf
    pause
    exit /b 1
)

echo [信息] 更新服务器: %UPDATE_SERVER%
echo.

:: 检查更新
echo [信息] 正在检查更新...
powershell -Command "
try {
    $response = Invoke-WebRequest -Uri '%UPDATE_SERVER%/api/update/backend/check/%CURRENT_VERSION%' -Method GET -TimeoutSec 10
    $data = $response.Content | ConvertFrom-Json
    
    if ($data.success -and $data.data.updateAvailable) {
        Write-Host '[更新] 发现新版本: ' $data.data.latestVersion -ForegroundColor Green
        Write-Host '[更新] 更新内容:' -ForegroundColor Green
        Write-Host $data.data.releaseNotes -ForegroundColor Gray
        Write-Host ''
        
        $confirm = Read-Host '是否立即更新? (y/n)'
        if ($confirm -eq 'y' -or $confirm -eq 'Y') {
            exit 1  # 需要更新
        } else {
            exit 0  # 跳过更新
        }
    } else {
        Write-Host '[信息] 当前已是最新版本' -ForegroundColor Green
        exit 0
    }
} catch {
    Write-Host '[错误] 检查更新失败: ' $_.Exception.Message -ForegroundColor Red
    exit 0
}
"

if errorlevel 1 (
    echo.
    echo [信息] 开始更新...
    call update-backend.bat
) else (
    echo.
    echo [信息] 按任意键退出...
    pause >nul
)
