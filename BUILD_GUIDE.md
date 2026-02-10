# FlowCanvas WinApp 打包指南

## 项目架构

```
FlowCanvas WinApp
├── Electron (前端容器)
│   ├── 加载 Vite 构建的 dist/ 目录
│   └── 启动嵌入式后端 (backend-cloud)
├── 前端 (React + Vite)
│   └── 构建为 dist/ 目录
└── 后端 (Node.js + Express + Prisma)
    └── 嵌入在 Electron 中，作为子进程启动
```

## 打包前准备

### 1. 安装依赖

```bash
# 安装前端依赖
npm install

# 安装后端依赖
cd backend-cloud
npm install

# 生成 Prisma 客户端
npx prisma generate

# 返回根目录
cd ..
```

### 2. 配置环境

确保以下文件存在：
- `resources/icon.ico` - Windows 图标
- `resources/icon.png` - 通用图标
- `LICENSE.txt` - 许可证文件

## 打包步骤

### 方式一：使用 npm 脚本（推荐）

```bash
# 打包 Windows 版本（安装包 + 便携版）
npm run package

# 打包所有平台
npm run package:all

# 仅打包 Mac
npm run pack:mac
```

### 方式二：分步打包

```bash
# 1. 构建前端
npm run build

# 2. 打包 Electron
npm run electron:build
```

## 输出文件

打包完成后，文件位于 `release/` 目录：

```
release/
├── FlowCanvas-1.6.0-setup.exe      # Windows 安装包
├── FlowCanvas-1.6.0-portable.exe   # Windows 便携版
└── win-unpacked/                    # 未打包的 Windows 文件
```

## 配置说明

### package.json 关键配置

```json
{
  "build": {
    "appId": "com.flowcanvas.app",
    "productName": "FlowCanvas",
    "files": [
      "dist/**/*",                    // 前端构建文件
      "electron/**/*",                // Electron 主进程
      "backend-cloud/src/**/*",       // 后端源码
      "backend-cloud/prisma/**/*",    // Prisma 配置
      "backend-cloud/package.json"    // 后端依赖
    ],
    "extraResources": [
      {
        "from": "backend-cloud/node_modules",
        "to": "app.asar.unpacked/backend-cloud/node_modules"
      },
      {
        "from": "backend-cloud/prisma",
        "to": "app.asar.unpacked/backend-cloud/prisma"
      }
    ],
    "asarUnpack": [
      "backend-cloud/**/*"            // 后端不解包到 asar
    ]
  }
}
```

### Electron 主进程配置

后端启动逻辑在 `electron/main.cjs`：

```javascript
// 开发环境
backendPath = path.join(__dirname, '../backend-cloud/src/server.js');

// 生产环境（打包后）
backendPath = path.join(process.resourcesPath, 'app.asar.unpacked', 'backend-cloud', 'src', 'server.js');
```

## 后端服务启动流程

1. **Electron 启动时**
   - 显示启动画面（Splash Window）
   - 启动后端 Node.js 服务
   - 等待后端就绪（端口 3000）

2. **后端服务**
   - 使用 Express 提供 API
   - Prisma 连接 SQLite 数据库
   - 支持本地/云端双模式

3. **前端加载**
   - 开发环境：加载 Vite 开发服务器
   - 生产环境：加载 `http://localhost:3000`

## 常见问题

### 1. 后端文件找不到

检查 `electron/main.cjs` 中的路径配置是否正确。

### 2. Prisma 客户端未生成

```bash
cd backend-cloud
npx prisma generate
```

### 3. 打包后后端启动失败

检查 `extraResources` 配置是否正确包含 `node_modules`。

### 4. 图标不显示

确保 `resources/icon.ico` 和 `resources/icon.png` 存在。

## 发布流程

```bash
# 1. 更新版本号
# 修改 package.json 中的 version

# 2. 打包
npm run package

# 3. 上传（如果需要）
npm run upload
```

## 调试打包

```bash
# 查看打包日志
DEBUG=electron-builder npm run package

# 只打包不压缩（快速测试）
npm run build && electron-builder --win --dir
```

## 技术栈

- **前端**: React 19 + Vite + TypeScript
- **后端**: Node.js + Express + Prisma + SQLite
- **桌面**: Electron 39
- **打包**: electron-builder
