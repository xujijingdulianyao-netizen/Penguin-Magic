# FlowCanvas - 功能模块文档

> 本文档记录软件的所有功能模块，用于开发和修改参考
> 
> 版本：v0.2.4  
> 最后更新：2026-01-09

---

## 📋 目录

1. [AI 图像生成模块](#1-ai-图像生成模块)
2. [桌面管理模块](#2-桌面管理模块)
3. [文件夹系统](#3-文件夹系统)
4. [容器系统](#4-容器系统)
5. [创意库系统](#5-创意库系统)
6. [图片操作模块](#6-图片操作模块)
7. [画布系统](#7-画布系统)
8. [视图切换系统](#8-视图切换系统)
9. [系统设置模块](#9-系统设置模块)
10. [数据管理模块](#10-数据管理模块)

---

## 1. AI 图像生成模块

### 功能描述
基于 Gemini API / 贞贞 API 的 AI 图像生成功能

### 核心功能
| 功能项 | 说明 | 相关文件 |
|--------|------|----------|
| 智能生成 | 根据提示词生成 AI 图像 | `services/geminiService.ts` |
| 批量生成 | 支持 1-20 张图片的多并发生成 | `App.tsx` (batchCount) |
| 参数配置 | 画面比例、分辨率设置 | `App.tsx` (aspectRatio, imageSize) |
| 提示词管理 | 提示词输入、编辑、历史 | `App.tsx` (prompt) |
| 生成状态 | 实时显示生成进度 | `components/GenerateButton.tsx` |

### 画面比例选项
- 1:1, 3:4, 4:3, 9:16, 16:9, 2:3, 3:2, 4:5, 5:4, 21:9

### 分辨率选项
- 1K, 2K, 4K

---

## 2. 桌面管理模块

### 功能描述
类似操作系统桌面的可视化管理工作台

### 核心功能
| 功能项 | 说明 | 相关文件 |
|--------|------|----------|
| 桌面视图 | 主工作区，显示所有项目 | `components/Desktop.tsx` |
| 自由拖拽 | 项目自由拖拽摆放 | `Desktop.tsx` (drag and drop) |
| 智能叠放 | 同系列作品自动聚合 | `Desktop.tsx` (stack) |
| 网格吸附 | 自动对齐到网格 | `Desktop.tsx` (grid snap) |
| 多选操作 | 框选多个项目批量操作 | `Desktop.tsx` (selection) |

### 桌面项目类型
- 图片 (image)
- 文件夹 (folder)
- 叠放 (stack)
- 容器 (container)

---

## 3. 文件夹系统

### 功能描述
文件夹的创建、管理和组织功能

### 核心功能
| 功能项 | 说明 | 相关文件 |
|--------|------|----------|
| 创建文件夹 | 右键创建，自定义命名 | `Desktop.tsx` (context menu) |
| 拖入拖出 | 图片拖入/拖出文件夹 | `Desktop.tsx` (drag drop) |
| 文件夹层级 | 支持嵌套，无限层级 | `types.ts` (DesktopFolderItem) |
| 文件夹视图 | 双击打开独立视图 | `Desktop.tsx` (openFolderId) |
| 自动导入 | 拖拽文件夹自动导入图片 | `Desktop.tsx` (handleFileDrop) |

### 数据结构
```typescript
interface DesktopFolderItem extends BaseDesktopItem {
  type: 'folder';
  itemIds: string[];
  isOpen: boolean;
}
```

---

## 4. 容器系统

### 功能描述
智能分类容器，用于组织和展示图片

### 核心功能
| 功能项 | 说明 | 相关文件 |
|--------|------|----------|
| 4种容器尺寸 | 1×1, 1×2, 2×1, 2×2 | `types.ts` (ContainerSizeType) |
| 3种布局方式 | 网格、堆叠、自由 | `types.ts` (ContainerLayoutType) |
| 智能容量 | 根据尺寸限制项目数量 | `utils/container.ts` |
| 拖拽管理 | 项目拖入/拖出容器 | `Desktop.tsx` |
| 视觉样式 | 颜色、透明度、标题位置 | `types.ts` (DesktopContainerItem) |

### 容器尺寸规格
| 尺寸 | 网格占用 | 最大容量 | 适用场景 |
|------|---------|---------|---------|
| 1×1 | 1×1 格 | 1 个 | 单图强调 |
| 1×2 | 1×2 格 | 2 个 | 垂直对比 |
| 2×1 | 2×1 格 | 2 个 | 横向对比 |
| 2×2 | 2×2 格 | 4 个 | 主题集合 |

### 工具函数
- `utils/container.ts`: 容器相关的工具函数

---

## 5. 创意库系统

### 功能描述
创意模板的管理、收藏和使用系统

### 核心功能
| 功能项 | 说明 | 相关文件 |
|--------|------|----------|
| 创意模板 | 内置专业模板，一键应用 | `components/CreativeLibrary.tsx` |
| 收藏管理 | 收藏常用创意 | `CreativeLibrary.tsx` (favorite) |
| 分类标签 | 按类别分类管理 | `types.ts` (CreativeCategoryType) |
| 导入导出 | 创意库的导入/导出 | `App.tsx` (onExportIdeas, onImportIdeas) |
| 智能导入 | 从 opennana.com 按编号导入 | `App.tsx` (onImportById) |
| 最近使用 | 记录最近使用的创意 | `components/RightPanel.tsx` |

### 创意数据结构
```typescript
interface CreativeIdea {
  id: number;
  name: string;
  prompt: string;
  aspectRatio: string;
  resolution: string;
  category: CreativeCategoryType;
  isFavorite: boolean;
  usageCount: number;
  lastUsedAt?: string;
}
```

---

## 6. 图片操作模块

### 功能描述
图片的编辑、处理和操作功能

### 核心功能
| 功能项 | 说明 | 相关文件 |
|--------|------|----------|
| 图片合并 | 水平、垂直、网格合并 | `services/api/files.ts` (mergeImages) |
| 图片裁切 | 自定义裁切区域 | `Desktop.tsx` (context menu) |
| 调整尺寸 | 等比例缩放 | `Desktop.tsx` |
| 图片预览 | 点击放大预览 | `components/ImagePreviewModal.tsx` |
| 重新生成 | 基于原图重新生成 | `App.tsx` (onRegenerate) |
| 再次编辑 | 基于原图编辑提示词 | `App.tsx` (onEditAgain) |

### 合并方式
- 水平合并 (horizontal)
- 垂直合并 (vertical)
- 网格合并 (grid)

---

## 7. 画布系统 (PebblingCanvas)

### 功能描述
可视化节点编辑器，构建 AI 工作流

### 核心功能
| 功能项 | 说明 | 相关文件 |
|--------|------|----------|
| 节点编辑 | 可视化拖拽式节点编辑 | `components/PebblingCanvas/index.tsx` |
| 多节点类型 | 图片、文本、LLM、视频等 | `types/pebblingTypes.ts` (NodeType) |
| 节点连接 | 节点之间连线构建工作流 | `PebblingCanvas/index.tsx` (connections) |
| 自动保存 | 画布内容自动保存 | `PebblingCanvas/index.tsx` (auto save) |
| 画布管理 | 创建多个画布，独立管理 | `services/api/canvas.ts` |

### 节点类型
- image (图片)
- text (文本)
- llm (大语言模型)
- video (视频)
- edit (图片编辑)
- remove-bg (去背景)
- upscale (放大)
- resize (调整尺寸)
- idea (创意)
- relay (中继)

---

## 8. 视图切换系统

### 功能描述
三种主要视图的切换和管理

### 视图类型
| 视图 | 说明 | 相关代码 |
|------|------|----------|
| **桌面视图** (editor) | 主要的图片管理和生成界面 | `view === 'editor'` |
| **本地创意库** (local-library) | 全屏展示创意库 | `view === 'local-library'` |
| **画布视图** (canvas) | 节点编辑器 | `view === 'canvas'` |

### 视图切换位置
- 顶部中央标签按钮：`App.tsx` (line ~1270)
- 切换逻辑：`setView()` 函数

---

## 9. 系统设置模块

### 功能描述
软件的配置和设置功能

### 核心功能
| 功能项 | 说明 | 相关文件 |
|--------|------|----------|
| API 配置 | Gemini API Key / 第三方 API | `components/SettingsModal.tsx` |
| 明暗主题 | 白天/黑夜模式切换 | `contexts/ThemeContext.tsx` |
| 自动保存 | 开启/关闭自动保存 | `SettingsModal.tsx` |
| 后端状态 | 红房子/黄房子状态指示 | `App.tsx` (backendStatus) |

### 主题切换
- 白天模式 (theme-light)
- 黑夜模式 (theme-dark)

---

## 10. 数据管理模块

### 功能描述
数据的存储、导入导出和管理

### 核心功能
| 功能项 | 说明 | 相关文件 |
|--------|------|----------|
| 本地存储 | 数据存储在本地 | `services/db/` |
| 历史记录 | 保存生成历史 | `services/db/historyDb.ts` |
| 数据导入 | 导入图片和文件夹 | `App.tsx` (onFileDrop) |
| 数据导出 | 导出创意库 | `services/export/` |

### 数据库服务
- `services/db/creativeIdeasDb.ts`: 创意库本地存储
- `services/db/historyDb.ts`: 历史记录本地存储

### 导出服务
- `services/export/desktopExporter.ts`: 桌面数据导出

---

## 🛠️ 技术架构

| 层级 | 技术栈 |
|------|--------|
| 前端框架 | React 19 + TypeScript |
| 样式方案 | Tailwind CSS + TapNow 设计系统 |
| 构建工具 | Vite |
| 后端服务 | Node.js + Express |
| AI 能力 | Gemini API / 贞贞 API |
| 图片处理 | Sharp |
| 状态管理 | React Hooks + Context |

---

## 📁 关键文件位置

### 核心组件
- `App.tsx` - 主应用组件
- `components/Desktop.tsx` - 桌面组件
- `components/GenerateButton.tsx` - 生成按钮
- `components/CreativeLibrary.tsx` - 创意库
- `components/PebblingCanvas/index.tsx` - 画布系统

### 服务层
- `services/geminiService.ts` - AI 生成服务
- `services/api/` - API 接口
- `services/db/` - 本地数据库

### 类型定义
- `types.ts` - 主要类型定义
- `types/pebblingTypes.ts` - 画布类型定义

### 样式
- `index.css` - 全局样式和主题
- `TapNow 设计系统` - 组件样式

---

## 📝 修改记录

| 日期 | 修改内容 | 修改人 |
|------|---------|--------|
| 2026-01-09 | 创建功能模块文档 | AI Assistant |

---

**注意**：本文档用于开发和修改参考，如有功能变更请及时更新。
