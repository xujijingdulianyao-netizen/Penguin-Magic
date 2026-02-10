# 贡献指南 Contributing Guide

感谢你考虑为 FlowCanvas 做出贡献！

我们欢迎任何形式的贡献，包括但不限于：

- 报告 Bug
- 提出新功能建议
- 改进文档
- 提交代码修复或新功能
- 优化界面和用户体验

---

## 行为准则

请遵守我们的行为准则，保持友善、尊重和包容。我们致力于为所有人提供一个无骚扰的协作环境。

---

## 如何贡献

### 报告 Bug

如果你发现了 Bug，请通过 GitHub Issues 报告。提交 Bug 报告时，请包含：

- **问题描述**：清晰简洁地描述问题
- **复现步骤**：列出重现问题的详细步骤
- **预期行为**：描述你期望发生的情况
- **实际行为**：描述实际发生的情况
- **环境信息**：
  - 操作系统（Windows 10/11, macOS, Linux）
  - Node.js 版本
  - 浏览器版本（如果是前端问题）
- **截图或日志**：如果可能，附上截图或错误日志

### 提出新功能建议

我们欢迎你提出新功能想法！请通过 GitHub Issues 提交功能建议，并包含：

- **功能描述**：清晰描述你希望添加的功能
- **使用场景**：说明这个功能解决什么问题或满足什么需求
- **可能的实现方案**：如果你有想法，可以简单描述实现思路
- **替代方案**：是否考虑过其他解决方案

### 提交代码

#### 开发环境准备

1. **Fork 本仓库**到你的 GitHub 账号

2. **克隆你的 Fork**：
   ```bash
   git clone https://github.com/your-username/PenguinMagic.git
   cd PenguinMagic
   ```

3. **安装依赖**：
   ```bash
   # 安装前端依赖
   npm install
   
   # 安装后端依赖
   cd backend-nodejs
   npm install
   cd ..
   ```

4. **启动开发环境**：
   ```bash
   # 启动前端开发服务器
   npm run dev
   
   # 在另一个终端启动后端服务
   cd backend-nodejs
   npm start
   ```

5. **访问应用**：
   打开浏览器访问 `http://127.0.0.1:8765`

#### 分支管理

- 从 `main` 或 `develop` 分支创建你的功能分支：
  ```bash
  git checkout -b feature/your-feature-name
  # 或
  git checkout -b bugfix/your-bugfix-name
  ```

- 分支命名规范：
  - `feature/*`：新功能开发
  - `bugfix/*`：Bug 修复
  - `docs/*`：文档改进
  - `refactor/*`：代码重构
  - `test/*`：测试相关

#### 代码规范

**前端（React/TypeScript）**：
