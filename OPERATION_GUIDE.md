# FlowCanvas 完整操作流程指南

## 目录
1. [系统部署流程](#一系统部署流程)
2. [管理员操作流程](#二管理员操作流程)
3. [员工使用流程](#三员工使用流程)
4. [软件更新流程](#四软件更新流程)
5. [常见问题处理](#五常见问题处理)

---

## 一、系统部署流程

### 1.1 服务器环境准备

```bash
# 1. 安装 Node.js 18+ LTS
# 下载地址: https://nodejs.org/
# 验证安装
node --version  # 应显示 v18.x.x 或更高
npm --version   # 应显示 9.x.x 或更高

# 2. 安装 Git（可选，用于代码更新）
# 下载地址: https://git-scm.com/
```

### 1.2 后端服务部署（方式一：一键安装程序）

```bash
# 步骤 1: 获取安装包
# 从开发团队获取: FlowCanvas-Backend-Setup.exe

# 步骤 2: 双击运行安装程序
# 按向导提示完成安装:
# - 选择安装位置（建议默认 C:\FlowCanvas\Backend）
# - 勾选"安装为 Windows 服务"
# - 勾选"自动配置防火墙"
# - 设置管理员密码

# 步骤 3: 等待安装完成
# 安装程序会自动完成:
# - 安装 Node.js 依赖
# - 初始化数据库
# - 创建管理员账号
# - 配置 Windows 服务
# - 启动后端服务

# 步骤 4: 验证安装
# 浏览器访问: http://localhost:3000/api/health
# 应返回: { "status": "ok" }
```

### 1.3 后端服务部署（方式二：手动部署）

```bash
# 步骤 1: 复制项目到服务器
# 将 backend-cloud 文件夹复制到服务器
# 例如: C:\FlowCanvas\backend\

# 步骤 2: 进入目录
cd C:\FlowCanvas\backend

# 步骤 3: 安装依赖
npm install

# 步骤 4: 初始化数据库
npx prisma generate
npx prisma db push

# 步骤 5: 创建管理员账号
node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function createAdmin() {
  const hashedPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.create({
    data: {
      username: 'admin',
      email: 'admin@flowcanvas.com',
      password: hashedPassword,
      plainPassword: 'admin123',
      role: 'ADMIN',
      coins: 999999,
      dailyLimit: 999999
    }
  });
  console.log('管理员账号创建成功');
}

createAdmin().catch(console.error);
"

# 步骤 6: 启动服务（测试）
npm start

# 步骤 7: 验证服务
# 浏览器访问: http://localhost:3000/api/health
# 应返回: { "status": "ok" }
```

### 1.4 配置 Windows 服务（开机自启）

```bash
# 步骤 1: 下载 nssm
# 下载地址: https://nssm.cc/download
# 将 nssm.exe 放入 C:\FlowCanvas\backend\ 目录

# 步骤 2: 以管理员身份运行 install-service.bat
cd C:\FlowCanvas\backend
install-service.bat

# 步骤 3: 验证服务
# 打开服务管理器: services.msc
# 查找 "FlowCanvas 后端服务"
# 状态应为 "正在运行"
```

### 1.5 防火墙配置

```bash
# 以管理员身份运行 PowerShell

# 添加入站规则
New-NetFirewallRule `
  -DisplayName "FlowCanvas Backend" `
  -Direction Inbound `
  -Protocol TCP `
  -LocalPort 3000 `
  -Action Allow

# 验证规则
Get-NetFirewallRule -DisplayName "FlowCanvas Backend"
```

### 1.6 客户端打包

```bash
# 在开发电脑上执行

# 步骤 1: 进入项目根目录
cd D:\githup\Penguin-Magic

# 步骤 2: 安装依赖
npm install

# 步骤 3: 构建前端
npm run build

# 步骤 4: 打包 Windows 客户端
npm run package

# 步骤 5: 获取安装包
# 输出路径: release\FlowCanvas-1.6.0-setup.exe
```

---

## 二、管理员操作流程

### 2.1 首次登录管理后台

```
1. 浏览器访问: http://服务器IP:3000/admin
2. 输入默认账号: admin
3. 输入默认密码: [安装时设置的密码]
4. 点击登录
5. 首次登录后建议立即修改密码
```

### 2.2 创建员工账号

```
路径: 管理后台 → 用户管理 → 添加用户

操作步骤:
1. 点击"添加用户"按钮
2. 填写用户信息:
   - 用户名: 员工姓名拼音（如 zhangsan）
   - 邮箱: 员工邮箱（可选）
   - 密码: 初始密码（建议统一规则）
   - 角色: USER（普通员工）
   - 金币: 100（默认）
   - 每日限额: 50（默认）
3. 点击"保存"
4. 将账号信息告知员工
```

### 2.3 配置 AI API

```
路径: 管理后台 → API 配置

操作步骤:
1. 点击"添加配置"
2. 选择 API 类型:
   - T8_CHAT: 文本生成
   - T8_IMAGE: 图片生成
   - T8_VIDEO: 视频生成
   - GEMINI: Google Gemini
3. 填写配置信息:
   - 名称: 便于识别的名称（如"T8图片生成"）
   - Base URL: API 地址（如 https://ai.t8star.cn）
   - API Key: 从服务商获取的密钥
   - 模型: 具体模型名称（如 nano-banana-2）
4. 勾选"启用"和"设为默认"
5. 点击"保存"
6. 点击"测试连接"验证配置
```

### 2.4 查看使用统计

```
路径: 管理后台 → 仪表盘

查看内容:
- 今日生成次数
- API 调用统计
- 用户使用情况
- 系统状态监控
```

### 2.5 用户配额管理

```
路径: 管理后台 → 用户管理

充值金币:
1. 找到目标用户
2. 点击"充值"按钮
3. 输入充值金额
4. 点击确认

调整限额:
1. 找到目标用户
2. 点击"调整限额"按钮
3. 输入新的每日限额
4. 点击确认
```

### 2.6 后端更新管理

```
路径: 管理后台 → 🔄 软件更新

检查更新:
1. 进入"软件更新"页面
2. 查看当前版本和最新版本
3. 点击"🔍 检查更新"按钮刷新

执行更新:
1. 发现新版本后，点击"⬇️ 立即更新"
2. 确认提示后，系统自动完成:
   - 停止后端服务
   - 备份当前版本
   - 下载新版本
   - 解压并安装
   - 更新数据库
   - 启动服务
3. 查看版本号确认更新成功

上传新版本:
1. 在"上传新版本"区域填写:
   - 版本号: 例如 1.1.0
   - 更新说明: 详细描述更新内容
   - 强制更新: 是否要求所有后端必须更新
   - 更新包文件: 选择 .zip 或 .exe 文件
2. 点击"📤 上传新版本"
3. 确认上传成功后，所有后端会自动检测更新
```

---

## 三、员工使用流程

### 3.1 首次使用

```
步骤 1: 安装客户端
1. 从管理员处获取安装包
2. 双击 FlowCanvas-1.6.0-setup.exe
3. 按提示完成安装

步骤 2: 配置服务器地址
1. 打开 FlowCanvas 客户端
2. 点击左下角"设置"按钮
3. 找到"服务器地址"配置项
4. 输入服务器地址: http://192.168.1.100:3000
5. 点击"保存"
6. 重启客户端

步骤 3: 登录账号
1. 使用管理员提供的账号密码登录
2. 首次登录建议修改密码
```

### 3.2 生成图片（基础流程）

```
步骤 1: 选择创意
1. 在左侧创意库选择模板
2. 或点击"新建创意"创建空白项目

步骤 2: 上传图片（可选）
1. 点击"上传图片"按钮
2. 选择本地图片或拖拽到上传区域
3. 支持 JPG、PNG 格式

步骤 3: 输入提示词
1. 在文本框输入描述
2. 可使用智能提示词功能优化

步骤 4: 配置参数
1. 选择宽高比（1:1、16:9、9:16 等）
2. 选择图片尺寸（1K、2K、4K）
3. 调整其他参数（如需要）

步骤 5: 生成图片
1. 点击"生成"按钮
2. 等待生成完成（通常 10-30 秒）
3. 查看生成结果

步骤 6: 保存图片
1. 点击图片预览
2. 右键选择"保存图片"
3. 或开启自动保存功能
```

### 3.3 使用创意库

```
浏览创意:
1. 点击左侧"创意库"标签
2. 按分类浏览模板
3. 点击预览效果

使用创意:
1. 找到喜欢的创意
2. 点击"使用此创意"
3. 自动加载到工作区
4. 根据需要修改参数
5. 点击生成

收藏创意:
1. 点击创意卡片上的星形图标
2. 收藏的创意会显示在"我的收藏"
```

### 3.4 桌面管理

```
创建文件夹:
1. 在桌面空白处右键
2. 选择"新建文件夹"
3. 输入文件夹名称

移动项目:
1. 拖拽项目到目标文件夹
2. 或右键选择"移动到"

批量操作:
1. 按住 Ctrl 多选项目
2. 右键选择批量操作
3. 支持批量删除、移动、导出

搜索项目:
1. 使用顶部搜索框
2. 输入关键词搜索
3. 支持按时间、类型筛选
```

### 3.5 历史记录

```
查看历史:
1. 点击底部"历史"标签
2. 查看所有生成记录
3. 点击可重新生成

重新生成:
1. 找到历史记录
2. 点击"重新生成"按钮
3. 使用相同参数再次生成

删除记录:
1. 右键点击历史记录
2. 选择"删除"
3. 确认删除
```

---

## 四、软件更新流程

### 4.1 更新类型说明

| 类型 | 说明 | 更新方式 |
|------|------|---------|
| **客户端更新** | 员工使用的桌面应用 | 自动检测下载安装 |
| **后端更新** | 服务器端服务 | 管理后台一键更新 |

### 4.2 客户端更新（员工端）

#### 自动更新

```
1. 员工打开客户端
2. 自动检测服务器上的新版本
3. 弹出更新提示窗口
4. 点击"立即更新"
5. 自动下载并安装
6. 重启后使用新版本
```

#### 手动检查更新

```
1. 点击左下角"设置"按钮
2. 点击"检查更新"
3. 如有更新，点击"立即更新"
4. 等待下载安装完成
5. 重启客户端
```

### 4.3 后端更新（管理员端）

#### 方式一：管理后台一键更新（推荐）

```
步骤 1: 登录管理后台
- 浏览器访问: http://服务器IP:3000/admin
- 输入管理员账号密码

步骤 2: 进入更新页面
- 点击左侧菜单: 🔄 软件更新

步骤 3: 检查更新
- 页面自动显示当前版本和最新版本
- 点击"🔍 检查更新"按钮刷新

步骤 4: 执行更新
- 发现新版本后，点击"⬇️ 立即更新"
- 确认提示后，系统自动完成:
  1. 停止后端服务
  2. 备份当前版本
  3. 下载新版本
  4. 解压并安装
  5. 更新数据库
  6. 启动服务

步骤 5: 验证更新
- 查看版本号是否已更新
- 测试各项功能是否正常
```

#### 方式二：命令行自动更新

```bash
# 步骤 1: 进入后端目录
cd C:\FlowCanvas\Backend

# 步骤 2: 配置更新服务器（首次需要）
echo http://192.168.1.100:3000 > update-server.conf

# 步骤 3: 检查更新
check-update.bat

# 步骤 4: 根据提示选择是否更新
# 输入 y 确认后自动执行更新
```

#### 方式三：手动更新

```bash
# 步骤 1: 停止服务
net stop FlowCanvasBackend

# 步骤 2: 备份数据
copy C:\FlowCanvas\Backend\prisma\dev.db C:\Backup\dev.db.backup
xcopy C:\FlowCanvas\Backend\uploads C:\Backup\uploads\ /E /I

# 步骤 3: 下载新版本
# 从 http://服务器IP:3000/api/update/backend/download 下载

# 步骤 4: 解压替换文件
# 保留: prisma/dev.db, .env, uploads/

# 步骤 5: 更新依赖
cd C:\FlowCanvas\Backend
npm install --production

# 步骤 6: 更新数据库
npx prisma db push --accept-data-loss

# 步骤 7: 启动服务
net start FlowCanvasBackend
```

### 4.4 发布新版本（开发团队）

#### 发布客户端更新

```bash
# 步骤 1: 打包客户端
cd D:\githup\Penguin-Magic
npm run package

# 步骤 2: 复制到服务器
copy release\FlowCanvas-1.7.0-setup.exe \\服务器IP\FlowCanvas\Backend\public\updates\

# 步骤 3: 创建版本信息文件
# 在服务器创建: public/updates/version.json
```

version.json 内容:
```json
{
  "version": "1.7.0",
  "releaseNotes": "🎉 欢迎使用新版本 v1.7.0\n\n本次更新内容：\n\n✨ 新功能\n• 新增XX功能\n• 优化XX体验\n\n🔧 修复\n• 修复了XX问题\n\n感谢您的使用！",
  "releaseDate": "2024-01-15T10:00:00Z",
  "filename": "FlowCanvas-1.7.0-setup.exe",
  "forceUpdate": false
}
```

#### 发布后端更新

```bash
# 步骤 1: 更新版本号
# 修改 package.json 中的 version 字段

# 步骤 2: 创建后端更新包
# 打包以下文件（不包含 node_modules 和用户数据）:
# - src/
# - prisma/
# - package.json
# - package-lock.json

# 步骤 3: 上传到服务器
# 复制到: public/updates/backend-1.1.0.zip

# 步骤 4: 创建后端版本信息文件
# 创建: public/updates/backend-version.json
```

backend-version.json 内容:
```json
{
  "version": "1.1.0",
  "releaseNotes": "后端更新内容...",
  "releaseDate": "2024-01-15T10:00:00Z",
  "filename": "backend-1.1.0.zip",
  "forceUpdate": false
}
```

### 4.5 上传新版本到管理后台

```
步骤 1: 登录管理后台
- 访问: http://服务器IP:3000/admin

步骤 2: 进入软件更新页面
- 点击左侧: 🔄 软件更新

步骤 3: 上传新版本
- 在"上传新版本"区域填写:
  - 版本号: 例如 1.1.0
  - 更新说明: 详细描述更新内容
  - 强制更新: 是否要求所有后端必须更新
  - 更新包文件: 选择 .zip 或 .exe 文件
- 点击"📤 上传新版本"

步骤 4: 确认上传成功
- 版本列表会显示新版本
- 所有连接的后端会自动检测到更新
```

---

## 五、常见问题处理

### 5.1 无法连接服务器

**现象**: 客户端显示"连接失败"或"网络错误"

**排查步骤**:
```
1. 检查网络连接
   - ping 服务器IP
   - 确认网络通畅

2. 检查服务器状态
   - 浏览器访问 http://服务器IP:3000/api/health
   - 应返回 {"status": "ok"}

3. 检查防火墙
   - 确认 3000 端口已开放
   - 临时关闭防火墙测试

4. 检查客户端配置
   - 确认服务器地址正确
   - 格式: http://192.168.1.100:3000
```

### 5.2 生成失败

**现象**: 点击生成后报错或长时间无响应

**排查步骤**:
```
1. 检查 API 配置
   - 管理后台检查 API 配置是否正常
   - 测试 API 连接

2. 检查用户配额
   - 确认金币充足
   - 确认未超过每日限额

3. 检查 API 密钥
   - 确认密钥未过期
   - 确认余额充足

4. 查看错误日志
   - 客户端: F12 打开开发者工具
   - 服务端: 查看控制台日志
```

### 5.3 客户端卡顿

**现象**: 客户端运行缓慢或卡死

**解决方案**:
```
1. 清理缓存
   - 设置 → 清理缓存
   - 或手动删除 %APPDATA%\FlowCanvas\Cache

2. 关闭不必要的节点
   - 桌面项目过多时，整理或删除旧项目

3. 重启客户端
   - 完全退出后重新打开

4. 检查系统资源
   - 关闭其他占用内存的程序
   - 确保磁盘空间充足
```

### 5.4 忘记密码

**员工忘记密码**:
```
1. 联系管理员
2. 管理员在后台重置密码
3. 使用新密码登录
4. 建议立即修改密码
```

**管理员忘记密码**:
```bash
# 在服务器执行
cd C:\FlowCanvas\backend

# 重置管理员密码
node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function resetPassword() {
  const hashedPassword = await bcrypt.hash('newpassword', 10);
  await prisma.user.update({
    where: { username: 'admin' },
    data: { 
      password: hashedPassword,
      plainPassword: 'newpassword'
    }
  });
  console.log('密码已重置为: newpassword');
}

resetPassword().catch(console.error);
"
```

### 5.5 后端更新失败

**现象**: 后端更新过程中断或失败

**解决方案**:
```bash
# 步骤 1: 检查服务状态
sc query FlowCanvasBackend

# 步骤 2: 如果服务未运行，使用备份恢复
# 备份目录: %TEMP%\FlowCanvas-Backup-日期时间\
xcopy %TEMP%\FlowCanvas-Backup-* C:\FlowCanvas\Backend /E /I /Y

# 步骤 3: 重新启动服务
net start FlowCanvasBackend

# 步骤 4: 重新执行更新
cd C:\FlowCanvas\Backend
check-update.bat
```

### 5.6 数据备份与恢复

**备份数据**:
```bash
# 备份数据库
copy C:\FlowCanvas\backend\prisma\dev.db \\备份位置\flowcanvas_backup_日期.db

# 备份上传文件
xcopy C:\FlowCanvas\backend\uploads \\备份位置\uploads\ /E /I
```

**恢复数据**:
```bash
# 停止服务
net stop FlowCanvasBackend

# 恢复数据库
copy \\备份位置\flowcanvas_backup_日期.db C:\FlowCanvas\backend\prisma\dev.db

# 恢复上传文件
xcopy \\备份位置\uploads C:\FlowCanvas\backend\uploads\ /E /I

# 启动服务
net start FlowCanvasBackend
```

---

## 附录

### A. 常用命令速查

```bash
# 服务管理
net start FlowCanvasBackend      # 启动服务
net stop FlowCanvasBackend       # 停止服务
net restart FlowCanvasBackend    # 重启服务
sc query FlowCanvasBackend       # 查询服务状态

# 后端更新
check-update.bat                 # 检查后端更新
update-backend.bat               # 执行后端更新

# 防火墙
netsh advfirewall firewall add rule name="FlowCanvas Backend" dir=in action=allow protocol=tcp localport=3000
netsh advfirewall firewall delete rule name="FlowCanvas Backend"

# 进程管理
tasklist | findstr node          # 查找 Node.js 进程
taskkill /F /IM node.exe         # 强制结束 Node.js 进程

# 端口检查
netstat -ano | findstr :3000     # 检查 3000 端口占用
```

### B. 配置文件位置

```
服务端配置:
- 数据库: C:\FlowCanvas\backend\prisma\dev.db
- 上传文件: C:\FlowCanvas\backend\uploads\
- 日志文件: C:\FlowCanvas\backend\logs\
- 更新包: C:\FlowCanvas\backend\public\updates\
- 配置文件: C:\FlowCanvas\backend\.env

客户端配置:
- 用户数据: %APPDATA%\FlowCanvas\
- 缓存文件: %APPDATA%\FlowCanvas\Cache\
- 日志文件: %APPDATA%\FlowCanvas\logs\
```

### C. 相关文档索引

| 文档 | 说明 |
|------|------|
| `BACKEND_INSTALL_GUIDE.md` | 后端安装指南（小白版） |
| `BACKEND_UPDATE_GUIDE.md` | 后端更新详细指南 |
| `UPDATE_GUIDE.md` | 客户端更新指南 |
| `DEPLOYMENT_GUIDE.md` | 部署架构说明 |
| `BUILD_GUIDE.md` | 打包构建指南 |

### D. 联系支持

遇到问题时的处理流程:
1. 查看本文档的"常见问题"章节
2. 查看日志文件定位问题
3. 联系系统管理员
4. 提交问题报告（包含日志和截图）
