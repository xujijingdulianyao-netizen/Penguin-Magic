# FlowCanvas 分离部署指南

## 部署架构

```
┌─────────────────────────────────────────────────────────────┐
│                        局域网环境                            │
│                                                             │
│  ┌──────────────┐         ┌──────────────────────────────┐ │
│  │   员工电脑    │         │        服务器（老板/管理员）   │ │
│  │              │         │                              │ │
│  │  ┌────────┐  │         │  ┌────────────────────────┐  │ │
│  │  │前端客户端│  │◄────────┼─►│   后端服务 (Node.js)    │  │ │
│  │  │(WinApp)│  │  HTTP   │  │   - 端口: 3000         │  │ │
│  │  └────────┘  │         │  │   - 管理后台: /admin   │  │ │
│  │              │         │  │   - 数据库: SQLite     │  │ │
│  └──────────────┘         │  └────────────────────────┘  │ │
│                           │                              │ │
│                           │  ┌────────────────────────┐  │ │
│                           │  │  Windows 服务 (nssm)   │  │ │
│                           │  │  - 开机自启动          │  │ │
│                           │  │  - 自动重启            │  │ │
│                           │  └────────────────────────┘  │ │
│                           └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## 部署步骤

### 一、服务器部署（老板/管理员）

#### 1. 准备环境

```bash
# 1. 安装 Node.js 18+ LTS
# 下载地址: https://nodejs.org/

# 2. 验证安装
node --version  # v18.x.x
npm --version   # 9.x.x
```

#### 2. 部署后端服务

```bash
# 1. 复制 backend-cloud 文件夹到服务器
# 例如: C:\FlowCanvas\backend\

# 2. 进入目录
cd C:\FlowCanvas\backend

# 3. 安装依赖
npm install

# 4. 生成 Prisma 客户端
npx prisma generate

# 5. 初始化数据库
npx prisma db push

# 6. 创建管理员账号
node scripts/create-admin.js
```

#### 3. 启动方式（二选一）

**方式 A：手动启动（测试用）**

```bash
# 直接运行
start-server.bat

# 或使用 Node.js
npm start
```

**方式 B：Windows 服务（推荐）**

```bash
# 1. 下载 nssm
# 下载地址: https://nssm.cc/download
# 将 nssm.exe 放入 backend-cloud 目录

# 2. 以管理员身份运行安装脚本
install-service.bat

# 服务将自动:
# - 开机自启动
# - 异常自动重启
# - 日志记录到 logs/ 目录
```

#### 4. 验证服务

```
访问地址:
- 后端 API: http://服务器IP:3000
- 管理后台: http://服务器IP:3000/admin
- 健康检查: http://服务器IP:3000/api/health
```

#### 5. 防火墙配置

```bash
# 开放 3000 端口（Windows 防火墙）
netsh advfirewall firewall add rule name="FlowCanvas Backend" dir=in action=allow protocol=tcp localport=3000
```

---

### 二、员工端部署

#### 1. 打包前端客户端

```bash
# 在项目根目录执行

# 安装依赖
npm install

# 打包 Windows 客户端
npm run package

# 输出文件
release/FlowCanvas-1.6.0-setup.exe
```

#### 2. 安装客户端

```bash
# 在员工电脑上运行安装程序
FlowCanvas-1.6.0-setup.exe
```

#### 3. 配置服务器地址

```
1. 打开 FlowCanvas 客户端
2. 点击左下角「设置」按钮
3. 找到「服务器地址」配置项
4. 输入服务器地址，例如:
   http://192.168.1.100:3000
5. 点击「保存」
6. 重启客户端
```

---

## 目录结构

### 服务器端

```
C:\FlowCanvas\backend\
├── src/                    # 后端源码
│   ├── server.js          # 入口文件
│   ├── routes/            # API 路由
│   └── services/          # 业务逻辑
├── prisma/                # 数据库配置
│   ├── schema.prisma     # 数据模型
│   └── dev.db            # SQLite 数据库
├── public/                # 静态资源
│   └── admin/            # 管理后台
├── node_modules/          # 依赖
├── logs/                  # 日志目录
├── start-server.bat       # 手动启动脚本
├── install-service.bat    # 安装服务脚本
├── uninstall-service.bat  # 卸载服务脚本
└── package.json
```

### 员工端

```
C:\Users\用户名\AppData\Local\FlowCanvas\
├── FlowCanvas.exe         # 主程序
├── resources/             # 资源文件
└── ...
```

---

## 管理后台使用

### 访问方式

```
URL: http://服务器IP:3000/admin
默认账号: admin
默认密码: admin123
```

### 功能说明

| 功能 | 说明 |
|------|------|
| **用户管理** | 创建/编辑/删除员工账号 |
| **API 配置** | 配置 AI 生成接口 (T8/Gemini 等) |
| **系统设置** | 注册开关、配额设置 |
| **使用统计** | 查看生成次数、API 调用统计 |

---

## 常见问题

### 1. 员工无法连接服务器

```bash
# 检查网络连通性
ping 服务器IP

# 检查端口是否开放
telnet 服务器IP 3000

# 检查 Windows 防火墙
netsh advfirewall firewall show rule name="FlowCanvas Backend"
```

### 2. 服务无法启动

```bash
# 查看日志
cd C:\FlowCanvas\backend
npm start

# 检查端口占用
netstat -ano | findstr :3000
```

### 3. 数据库问题

```bash
# 重置数据库
npx prisma migrate reset

# 备份数据库
copy prisma\dev.db prisma\dev.db.backup
```

### 4. 修改服务配置

```bash
# 停止服务
net stop FlowCanvasBackend

# 修改配置后重新启动
net start FlowCanvasBackend
```

---

## 更新升级

### 后端更新

```bash
# 1. 备份数据
copy prisma\dev.db prisma\dev.db.backup.日期

# 2. 停止服务
net stop FlowCanvasBackend

# 3. 替换文件（保留 dev.db）
# 复制新的 backend-cloud 文件

# 4. 更新依赖
npm install

# 5. 更新数据库
npx prisma db push

# 6. 启动服务
net start FlowCanvasBackend
```

### 前端更新

```bash
# 重新打包并分发新的安装包
npm run package

# 员工下载安装即可
```

---

## 安全建议

1. **修改默认密码**
   - 首次登录后立即修改 admin 密码

2. **使用 HTTPS（生产环境）**
   ```bash
   # 配置反向代理 (Nginx/IIS)
   # 申请 SSL 证书
   ```

3. **定期备份**
   ```bash
   # 数据库备份
   copy prisma\dev.db \\备份服务器\flowcanvas\
   ```

4. **限制访问**
   ```bash
   # 仅允许局域网访问
   # 在防火墙中限制 IP 范围
   ```

---

## 技术支持

如有问题，请查看:
- 后端日志: `backend-cloud/logs/`
- 浏览器控制台 (F12)
- 文档: http://服务器IP:3000/api/health
