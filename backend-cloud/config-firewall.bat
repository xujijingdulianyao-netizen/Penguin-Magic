@echo off
chcp 65001 >nul
title FlowCanvas 后端 - 配置防火墙
echo ==========================================
echo   FlowCanvas 后端服务 - 配置防火墙
echo ==========================================
echo.

echo [信息] 正在配置 Windows 防火墙...
echo [信息] 开放端口: 3000
echo.

:: 删除旧规则（如果存在）
netsh advfirewall firewall delete rule name="FlowCanvas Backend" >nul 2>&1

:: 添加新规则
netsh advfirewall firewall add rule name="FlowCanvas Backend" dir=in action=allow protocol=tcp localport=3000 >nul

if errorlevel 1 (
    echo [警告] 防火墙规则添加失败！
    echo [信息] 可能需要手动配置防火墙
    echo [信息] 端口: 3000 (TCP)
) else (
    echo [成功] 防火墙规则添加成功！
    echo [信息] 端口 3000 已开放
)

echo.
echo ==========================================
timeout /t 2 /nobreak >nul
