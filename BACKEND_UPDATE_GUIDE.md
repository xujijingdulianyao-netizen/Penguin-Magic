# FlowCanvas 后端更新指南

## 更新方案概述

后端更新采用**自更新机制**，与前端更新类似，通过管理后台统一管理。

```
┌─────────────────────────────────────────────────────────────┐
│                     后端更新流程                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. 开发团队发布新版本                                       │
│     ↓                                                       │
│  2. 管理员上传到更新服务器                                   │
│     ↓                                                       │
│  3. 后端自动检测到新版本                                     │
│     ↓                                                       │
│  4. 管理员一键执行更新                                       │
│     ↓                                                       │
│  5. 自动备份、下载、安装、重启                               │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 更新方式对比

| 方式 | 适用场景 | 复杂度 | 推荐度 |
|------|---------|--------|--------|
| **管理后台一键更新** | 有管理后台访问权限 | ⭐ 简单 | ⭐⭐⭐⭐⭐ |
| **命令行自动更新** | 服务器命令行访问 | ⭐⭐ 较简单 | ⭐⭐⭐⭐ |
| **手动替换文件** | 紧急情况 | ⭐⭐⭐ 中等 | ⭐⭐⭐ |

---

## 方式一：管理后台一键更新（推荐）

### 步骤 1: 打开管理后台

```
浏览器访问: http://服务器IP:3000/admin
登录管理员账号
```

### 步骤 2: 进入更新页面

```
点击左侧菜单: 🔄 软件更新
```

### 步骤 3: 检查更新

```
页面会自动显示:
- 当前后端版本: 1.0.0
- 最新版本: 1.1.0
- 更新状态: 🎉 发现新版本！

点击: [🔍 检查更新] 按钮刷新
```

### 步骤 4: 查看更新内容

```
在"更新历史"区域查看:
- 版本号
- 更新日期
- 更新说明（新功能、修复内容）
```

### 步骤 5: 执行更新

```
点击: [⬇️ 立即更新] 按钮
确认提示: "确定要更新后端服务吗？"

更新过程:
1. 自动停止后端服务
2. 备份当前版本
3. 下载新版本
4. 解压并安装
5. 更新数据库
6. 启动服务
7. 完成！
```

---

## 方式二：命令行自动更新

### 步骤 1: 配置更新服务器

```bash
# 进入后端目录
cd C:\FlowCanvas\Backend

# 创建更新服务器配置文件
echo http://192.168.1.100:3000 > update-server.conf
```

### 步骤 2: 检查更新

```bash
# 运行检查更新脚本
check-update.bat

# 输出示例:
# ==========================================
# FlowCanvas 后端服务 - 检查更新
# ==========================================
# [信息] 当前版本: 1.0.0
# [信息] 更新服务器: http://192.168.1.100:3000
# [信息] 正在检查更新...
# [更新] 发现新版本: 1.1.0
# [更新] 更新内容:
# - 新增XX功能
# - 修复XX问题
# 是否立即更新? (y/n): y
```

### 步骤 3: 执行更新

```bash
# 如果检查更新提示需要更新，会自动运行 update-backend.bat
# 或者手动运行:
update-backend.bat

# 输出示例:
# ==========================================
# FlowCanvas 后端服务 - 自动更新
# ==========================================
# [步骤 1/6] 停止后端服务...
# [步骤 2/6] 备份当前版本...
# [步骤 3/6] 下载更新包...
# [步骤 4/6] 解压更新包...
# [步骤 5/6] 应用更新...
# [步骤 6/6] 启动后端服务...
# ==========================================
# [成功] 后端更新完成！
# [信息] 旧版本: 1.0.0
# [信息] 新版本: 1.1.0
```

---

## 方式三：手动更新

### 步骤 1: 停止服务

```bash
net stop FlowCanvasBackend
```

### 步骤 2: 备份数据

```bash
# 备份数据库
copy C:\FlowCanvas\Backend\prisma\dev.db C:\Backup\dev.db.backup.%date%.bak

# 备份配置文件
copy C:\FlowCanvas\Backend\.env C:\Backup\.env.backup

# 备份整个目录
xcopy C:\FlowCanvas\Backend C:\Backup\Backend-%date% /E /I
```

### 步骤 3: 下载新版本

```bash
# 从更新服务器下载
curl -O http://服务器IP:3000/api/update/backend/download

# 或使用浏览器下载到本地
```

### 步骤 4: 解压替换

```bash
# 解压更新包
powershell Expand-Archive -Path update-package.zip -DestinationPath C:\FlowCanvas\Backend -Force

# 保留用户数据（不要覆盖）
# - prisma/dev.db （数据库）
# - .env （配置文件）
# - uploads/ （上传文件）
```

### 步骤 5: 更新依赖

```bash
cd C:\FlowCanvas\Backend
npm install --production
```

### 步骤 6: 更新数据库

```bash
npx prisma db push --accept-data-loss
```

### 步骤 7: 启动服务

```bash
net start FlowCanvasBackend
```

---

## 更新包制作

### 开发团队发布新版本

```bash
# 1. 更新版本号
# 修改 package.json 中的 version 字段

# 2. 创建更新包
# 打包需要更新的文件（不包含 node_modules 和用户数据）

# 3. 上传到更新服务器
# 将更新包放到 public/updates/ 目录
# 创建 backend-version.json 文件
```

### backend-version.json 格式

```json
{
  "version": "1.1.0",
  "releaseNotes": "🎉 新版本更新内容\n\n✨ 新功能\n• 新增XX功能\n• 优化XX体验\n\n🔧 修复\n• 修复了XX问题\n\n感谢您的使用！",
  "releaseDate": "2024-01-15T10:00:00Z",
  "filename": "backend-1.1.0.zip",
  "forceUpdate": false,
  "updateScript": "update.sh"
}
```

---

## 管理后台上传新版本

### 步骤 1: 进入更新管理页面

```
管理后台 → 🔄 软件更新
```

### 步骤 2: 上传新版本

```
填写信息:
- 版本号: 1.1.0
- 更新说明: 输入本次更新的内容
- 强制更新: ☑ 是否强制所有后端更新
- 更新包文件: 选择 .zip 或 .exe 文件

点击: [📤 上传新版本]
```

### 步骤 3: 确认上传成功

```
上传成功后:
- 版本列表会显示新版本
- 所有连接的后端会自动检测到更新
```

---

## 常见问题

### Q1: 更新失败如何恢复？

```bash
# 方法 1: 使用备份恢复
# 备份目录: %TEMP%\FlowCanvas-Backup-日期时间\
xcopy %TEMP%\FlowCanvas-Backup-* C:\FlowCanvas\Backend /E /I /Y

# 方法 2: 重新安装
# 运行安装程序重新安装
```

### Q2: 更新后数据库不兼容？

```bash
# 手动执行数据库迁移
cd C:\FlowCanvas\Backend
npx prisma migrate reset --force
# 或
npx prisma db push --accept-data-loss
```

### Q3: 如何跳过某个版本？

```
在管理后台的更新页面:
- 点击"忽略此版本"
- 或修改 backend-version.json 中的 forceUpdate 为 false
```

### Q4: 多台服务器如何批量更新？

```bash
# 方法 1: 每台服务器分别运行 check-update.bat

# 方法 2: 使用远程管理工具
# 通过 PowerShell Remoting 批量执行
Invoke-Command -ComputerName Server1,Server2,Server3 -ScriptBlock {
    cd C:\FlowCanvas\Backend
    .\update-backend.bat
}
```

### Q5: 更新过程中断怎么办？

```bash
# 1. 检查服务状态
sc query FlowCanvasBackend

# 2. 如果服务未运行，手动恢复备份
xcopy %TEMP%\FlowCanvas-Backup-* C:\FlowCanvas\Backend /E /I /Y

# 3. 重新启动服务
net start FlowCanvasBackend

# 4. 重新执行更新
.\update-backend.bat
```

---

## 更新策略建议

### 版本号规范

```
主版本.次版本.修订号
1.0.0
│ │ │
│ │ └── 修订号: Bug 修复
│ └──── 次版本: 新功能（兼容）
└────── 主版本: 重大更新（可能不兼容）
```

### 发布流程

```
1. 开发团队内部测试
   ↓
2. 发布测试版本 (1.1.0-beta)
   ↓
3. 小范围灰度更新（1-2台服务器）
   ↓
4. 全量发布 (1.1.0)
   ↓
5. 监控运行情况
```

### 更新时机

| 类型 | 建议操作 |
|------|---------|
| 安全补丁 | 立即更新（forceUpdate: true） |
| 重要功能 | 一周内更新 |
| 优化改进 | 可选择性更新 |
| 重大版本 | 充分测试后再更新 |

---

## 命令速查

```bash
# 检查更新
check-update.bat

# 执行更新
update-backend.bat

# 停止服务
net stop FlowCanvasBackend

# 启动服务
net start FlowCanvasBackend

# 重启服务
net stop FlowCanvasBackend && net start FlowCanvasBackend

# 查看服务状态
sc query FlowCanvasBackend

# 查看日志
tail -f C:\FlowCanvas\Backend\logs\server.log
```

---

## 技术支持

遇到问题时的处理流程：

```
1. 查看本文档"常见问题"章节
2. 检查更新日志: C:\FlowCanvas\Backend\logs\
3. 查看备份目录: %TEMP%\FlowCanvas-Backup-*
4. 联系开发团队，提供以下信息：
   - 当前版本号
   - 目标版本号
   - 错误截图
   - 日志文件内容
```
