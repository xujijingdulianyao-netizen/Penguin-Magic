# FlowCanvas Electron 打包使用说明

## 已完成的工作

✅ 安装 Electron 相关依赖
✅ 创建 Electron 主进程（electron/main.cjs）
✅ 创建预加载脚本（electron/preload.cjs）
✅ 配置后端支持 Electron 环境
✅ 配置 Vite 构建
✅ 更新 package.json 脚本和配置
✅ 创建应用图标
✅ 测试开发模式 - 成功运行
✅ 前端构建 - 成功

## 开发模式

启动开发模式（包含热重载）：

```bash
npm run electron:dev
```

这将同时启动：
1. 后端服务（端口 8765）
2. Vite 开发服务器（端口 5176）
3. Electron 窗口

## 生产构建

### 仅构建前端
```bash
npm run build
```

### 打包 Windows 应用
```bash
npm run package
```

这将：
1. 构建前端（生成 dist/）
2. 使用 electron-builder 打包
3. 输出到 release/ 目录

### 打包所有平台
```bash
npm run package:all
```

支持的打包格式：
- **Windows**: NSIS 安装包、便携版
- **macOS**: DMG、ZIP
- **Linux**: AppImage、DEB

## 项目结构

```
FlowCanvas/
├── electron/
│   ├── main.cjs          # Electron 主进程
│   └── preload.cjs       # 预加载脚本
├── backend-nodejs/       # 后端服务
│   ├── src/
│   │   ├── server.js     # Express 服务器
│   │   ├── config.js     # 配置（支持 Electron 环境）
│   │   └── routes/       # API 路由
│   └── node_modules/     # 后端依赖（会打包进应用）
├── resources/            # 应用资源
│   ├── icon.svg          # SVG 图标
│   ├── icon.png          # PNG 图标
│   └── README.md         # 图标生成说明
├── dist/                 # 前端构建产物
├── release/              # 打包输出目录
└── package.json          # 项目配置
```

## 环境变量

### 开发环境
- `NODE_ENV=development`
- 使用项目根目录作为数据目录

### 生产环境（Electron）
- `NODE_ENV=production`
- `IS_ELECTRON=true`
- `USER_DATA_PATH`: 用户数据目录（由 Electron 提供）
- 数据存储在：`%APPDATA%/flowcanvas` (Windows)

## 路径处理

### 开发模式
- 基础目录：项目根目录
- 前端：http://localhost:5176
- 后端：http://localhost:8765

### 生产模式（Electron）
- 基础目录：用户数据目录
- 前端：从 dist/ 加载（由后端服务）
- 后端：内嵌在应用中，自动启动
