# FlowCanvas 局域网软件更新指南

## 更新方案概述

```
┌──────────────────────────────────────────────────────────────┐
│                      局域网更新流程                           │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  1. 管理员打包新版本                                          │
│     ↓                                                        │
│  2. 上传到服务器 backend-cloud/public/updates/               │
│     ↓                                                        │
│  3. 更新 version.json 版本信息                               │
│     ↓                                                        │
│  4. 员工打开客户端，自动检测更新                              │
│     ↓                                                        │
│  5. 从服务器下载并安装更新                                    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

## 更新 API 接口

### 1. 检查更新
```http
GET /api/update/check/{currentVersion}

响应:
{
  "success": true,
  "data": {
    "updateAvailable": true,
    "currentVersion": "1.6.0",
    "latestVersion": "1.7.0",
    "releaseNotes": "本次更新内容...",
    "releaseDate": "2024-01-15T10:00:00Z",
    "downloadUrl": "/api/update/download",
    "forceUpdate": false
  }
}
```

### 2. 下载更新包
```http
GET /api/update/download

响应: 二进制文件流 (FlowCanvas-1.7.0-setup.exe)
```

### 3. 获取版本信息（管理员）
```http
GET /api/update/version

响应:
{
  "success": true,
  "data": {
    "version": "1.7.0",
    "releaseNotes": "...",
    "releaseDate": "..."
  }
}
```

### 4. 上传新版本（管理员）
```http
POST /api/update/upload
Authorization: Bearer {admin_token}
Content-Type: application/json

{
  "version": "1.7.0",
  "releaseNotes": "本次更新内容...",
  "forceUpdate": false
}
```

---

## 管理员操作步骤

### 第一步：打包新版本

```bash
# 在项目根目录执行
npm run package

# 输出文件
release/FlowCanvas-1.7.0-setup.exe
```

### 第二步：上传到服务器

```bash
# 1. 复制安装包到服务器
# 目标路径: C:\FlowCanvas\backend\public\updates\

copy release\FlowCanvas-1.7.0-setup.exe \\\服务器IP\FlowCanvas\backend\public\updates\
```

### 第三步：更新版本信息

创建 `backend-cloud/public/updates/version.json`：

```json
{
  "version": "1.7.0",
  "releaseNotes": "🎉 欢迎使用新版本 v1.7.0\n\n本次更新内容：\n\n✨ 新功能\n• 新增XX功能\n• 优化XX体验\n\n🔧 修复\n• 修复了XX问题\n\n感谢您的使用！",
  "releaseDate": "2024-01-15T10:00:00Z",
  "filename": "FlowCanvas-1.7.0-setup.exe",
  "forceUpdate": false
}
```

### 第四步：通知员工更新

员工打开客户端后，会自动检测到新版本并提示更新。

---

## 员工更新流程

### 自动更新

1. **打开客户端**
   - 客户端自动连接配置的局域网服务器
   - 检查是否有新版本

2. **检测到更新**
   - 弹出更新提示窗口
   - 显示版本号和更新内容

3. **下载更新**
   - 点击「立即更新」
   - 自动从服务器下载安装包
   - 显示下载进度

4. **安装更新**
   - 下载完成后自动启动安装程序
   - 安装完成后重启客户端

### 手动检查更新

```
设置 → 检查更新 → 立即检查
```

---

## 目录结构

### 服务器端更新目录

```
backend-cloud/public/updates/
├── version.json                    # 版本信息
├── FlowCanvas-1.7.0-setup.exe     # 最新安装包
└── FlowCanvas-1.6.0-setup.exe     # 历史版本（可选）
```

### version.json 格式

```json
{
  "version": "1.7.0",
  "releaseNotes": "更新说明（支持换行\\n）",
  "releaseDate": "2024-01-15T10:00:00Z",
  "filename": "FlowCanvas-1.7.0-setup.exe",
  "forceUpdate": false,
  "minVersion": "1.5.0"
}
```

字段说明：
| 字段 | 说明 |
|------|------|
| `version` | 新版本号 |
| `releaseNotes` | 更新说明，支持 `\n` 换行 |
| `releaseDate` | 发布日期（ISO 8601 格式）|
| `filename` | 安装包文件名 |
| `forceUpdate` | 是否强制更新 |
| `minVersion` | 最低支持版本（可选）|

---

## 更新脚本（自动化）

### Windows 批处理脚本

创建 `deploy-update.bat`：

```batch
@echo off
chcp 65001 >nul
echo ==========================================
echo   FlowCanvas 更新部署脚本
echo ==========================================
echo.

set VERSION=%1
set SERVER_PATH=\\192.168.1.100\FlowCanvas\backend\public\updates

if "%VERSION%"=="" (
    echo [错误] 请提供版本号
    echo 用法: deploy-update.bat 1.7.0
    pause
    exit /b 1
)

echo [信息] 部署版本: %VERSION%
echo [信息] 服务器路径: %SERVER_PATH%
echo.

:: 检查安装包是否存在
set INSTALLER=release\FlowCanvas-%VERSION%-setup.exe
if not exist "%INSTALLER%" (
    echo [错误] 安装包不存在: %INSTALLER%
    echo [信息] 请先执行 npm run package 打包
    pause
    exit /b 1
)

echo [信息] 复制安装包到服务器...
copy "%INSTALLER%" "%SERVER_PATH%\FlowCanvas-%VERSION%-setup.exe"

echo [信息] 创建版本信息文件...
echo {> "%SERVER_PATH%\version.json"
echo   "version": "%VERSION%",>> "%SERVER_PATH%\version.json"
echo   "releaseNotes": "新版本 %VERSION%",>> "%SERVER_PATH%\version.json"
echo   "releaseDate": "%date:~0,4%-%date:~5,2%-%date:~8,2%T%time:~0,2%:%time:~3,2%:%time:~6,2%Z",>> "%SERVER_PATH%\version.json"
echo   "filename": "FlowCanvas-%VERSION%-setup.exe",>> "%SERVER_PATH%\version.json"
echo   "forceUpdate": false>> "%SERVER_PATH%\version.json"
echo }>> "%SERVER_PATH%\version.json"

echo.
echo [成功] 更新已部署！
echo [信息] 员工下次打开客户端时将自动检测更新
echo.
pause
```

使用方式：
```bash
deploy-update.bat 1.7.0
```

---

## 常见问题

### Q1: 员工无法检测到更新

**检查清单：**
1. 服务器是否正常运行
2. version.json 文件是否存在且格式正确
3. 安装包文件是否存在
4. 员工客户端是否配置了正确的服务器地址

**调试命令：**
```bash
# 在员工电脑上测试访问
curl http://服务器IP:3000/api/update/check/1.6.0
```

### Q2: 下载更新失败

**可能原因：**
1. 防火墙阻止了下载
2. 安装包文件损坏
3. 磁盘空间不足

**解决方案：**
```bash
# 检查文件完整性
certutil -hashfile FlowCanvas-1.7.0-setup.exe MD5

# 手动下载测试
curl -O http://服务器IP:3000/api/update/download
```

### Q3: 如何强制所有员工更新

修改 `version.json`：
```json
{
  "forceUpdate": true,
  "minVersion": "1.6.0"
}
```

设置为 `forceUpdate: true` 后，旧版本客户端会强制要求更新才能使用。

### Q4: 如何回滚版本

1. 替换 `version.json` 中的版本号为旧版本
2. 确保旧版本的安装包存在
3. 员工重新检查更新即可

---

## 更新策略建议

### 版本号规范

使用语义化版本号：`主版本.次版本.修订号`

- **主版本**：重大更新，不兼容旧版本
- **次版本**：新增功能，兼容旧版本
- **修订号**：Bug 修复

### 发布流程

```
1. 内部测试 → 2. 小范围灰度 → 3. 全量发布
```

### 更新时机

- **强制更新**：安全漏洞修复、重大 Bug 修复
- **推荐更新**：新功能发布、性能优化
- **可选更新**：UI 调整、小功能改进

---

## 安全注意事项

1. **验证安装包签名**（可选）
   ```bash
   # 使用代码签名证书签名安装包
   signtool sign /f certificate.pfx /p password FlowCanvas-1.7.0-setup.exe
   ```

2. **限制更新接口访问**
   ```javascript
   // 在服务器配置中，只允许局域网访问
   app.use('/api/update', ipFilter(['192.168.1.0/24']), updateRoutes);
   ```

3. **备份旧版本**
   - 保留最近 3 个版本的安装包
   - 便于紧急回滚

---

## 技术支持

如有问题，请查看：
- 服务器日志：`backend-cloud/logs/`
- 客户端日志：`%APPDATA%\FlowCanvas\logs\`
- API 测试：`http://服务器IP:3000/api/update/version`
