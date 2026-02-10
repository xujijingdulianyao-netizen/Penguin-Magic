# FlowCanvas 多API管理架构设计

> 本文档描述 FlowCanvas 的多API管理和前后端分离架构设计

## 架构概览

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                              渐进式架构 (Progressive Architecture)                         │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                         │
│  ┌─────────────────────────────────────────────────────────────────────────────────┐   │
│  │                        前端应用 (Frontend Application)                           │   │
│  │                                                                                  │   │
│  │  ┌─────────────────────────────────────────────────────────────────────────┐    │   │
│  │  │                    抽象服务层 (Abstract Service Layer)                   │    │   │
│  │  │                                                                          │    │   │
│  │  │   ┌─────────────┐         ┌─────────────┐         ┌─────────────┐       │    │   │
│  │  │   │   IAuth     │◄───────►│  ICreative  │◄───────►│  IHistory   │       │    │   │
│  │  │   │  Service    │         │  Service    │         │  Service    │       │    │   │
│  │  │   └─────────────┘         └─────────────┘         └─────────────┘       │    │   │
│  │  │          ▲                       ▲                       ▲               │    │   │
│  │  │          │                       │                       │               │    │   │
│  │  │   ┌─────────────┐         ┌─────────────┐         ┌─────────────┐       │    │   │
│  │  │   │  IDesktop   │◄───────►│    IAI      │◄───────►│ IApiConfig  │       │    │   │
│  │  │   │  Service    │         │  Service    │         │  Service    │       │    │   │
│  │  │   └─────────────┘         └─────────────┘         └─────────────┘       │    │   │
│  │  │                                                                          │    │   │
│  │  │   统一接口定义: services/abstract/types.ts                               │    │   │
│  │  └─────────────────────────────────────────────────────────────────────────┘    │   │
│  │                              │                                                   │   │
│  │                              ▼                                                   │   │
│  │  ┌─────────────────────────────────────────────────────────────────────────┐    │   │
│  │  │                    服务工厂 (Service Factory)                             │    │   │
│  │  │                                                                          │    │   │
│  │  │   getDataService(RuntimeMode.LOCAL)  ──►  LocalDataService              │    │   │
│  │  │   getDataService(RuntimeMode.CLOUD)  ──►  CloudDataService              │    │   │
│  │  │                                                                          │    │   │
│  │  │   实现: services/DataServiceFactory.ts                                  │    │   │
│  │  └─────────────────────────────────────────────────────────────────────────┘    │   │
│  │                              │                                                   │   │
│  │                              ▼                                                   │   │
│  │  ┌─────────────────────────────────────────────────────────────────────────┐    │   │
│  │  │                    服务实现层 (Service Implementation)                    │    │   │
│  │  │                                                                          │    │   │
│  │  │   本地模式 (Local)                    云端模式 (Cloud)                   │    │   │
│  │  │   ─────────────────                   ─────────────────                  │    │   │
│  │  │   services/local/                     services/cloud/                    │    │   │
│  │  │   ├─ LocalDataService.ts              ├─ CloudDataService.ts             │    │   │
│  │  │   │   ├─ LocalAuthService             │   ├─ CloudAuthService            │    │   │
│  │  │   │   ├─ LocalCreativeService         │   ├─ CloudCreativeService        │    │   │
│  │  │   │   ├─ LocalHistoryService          │   ├─ CloudHistoryService         │    │   │
│  │  │   │   ├─ LocalDesktopService          │   ├─ CloudDesktopService         │    │   │
│  │  │   │   ├─ LocalAIService               │   ├─ CloudAIService              │    │   │
│  │  │   │   ├─ LocalApiConfigService        │   ├─ CloudApiConfigService       │    │   │
│  │  │   │   └─ ...                          │   └─ ...                         │    │   │
│  │  │                                                                          │    │   │
│  │  └─────────────────────────────────────────────────────────────────────────┘    │   │
│  │                                                                                  │   │
│  └─────────────────────────────────────────────────────────────────────────────────┘   │
│                                    │                                                    │
│                                    │  两种通信方式                                       │
│                    ┌───────────────┴───────────────┐                                    │
│                    │                               │                                    │
│                    ▼                               ▼                                    │
│  ┌─────────────────────────────────┐   ┌─────────────────────────────────┐              │
│  │        本地后端 (Local)          │   │        云端后端 (Cloud)          │              │
│  │        backend-nodejs/          │   │        远程服务器                 │              │
│  │                                 │   │                                 │              │
│  │  ┌─────────────────────────┐   │   │  ┌─────────────────────────┐   │              │
│  │  │  Express Server (8765)  │   │   │  │  REST API Server        │   │              │
│  │  │  - 本地文件系统访问      │   │   │  │  - 用户认证 (JWT)        │   │              │
│  │  │  - JSON文件存储          │   │   │  │  - PostgreSQL数据库      │   │              │
│  │  │  - 图片文件服务          │   │   │  │  - Redis缓存            │   │              │
│  │  │  - AI API代理           │   │   │  │  - 对象存储             │   │              │
│  │  └─────────────────────────┘   │   │  └─────────────────────────┘   │              │
│  │                                 │   │                                 │              │
│  │  数据存储:                      │   │  数据存储:                      │              │
│  │  - data/*.json                  │   │  - PostgreSQL                   │              │
│  │  - input/                       │   │  - Redis                        │              │
│  │  - output/                      │   │  - S3/MinIO                     │              │
│  │  - thumbnails/                  │   │                                 │              │
│  └─────────────────────────────────┘   └─────────────────────────────────┘              │
│                                                                                         │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

## 核心设计原则

### 1. 抽象服务层 (Abstract Service Layer)

所有数据操作通过统一接口定义，与具体实现解耦：

```typescript
// services/abstract/types.ts
export interface ICreativeService {
  getCreativeIdeas(): Promise<CreativeIdea[]>;
  createCreativeIdea(idea: Omit<CreativeIdea, 'id'>): Promise<CreativeIdea>;
  updateCreativeIdea(id: number, idea: Partial<CreativeIdea>): Promise<CreativeIdea>;
  deleteCreativeIdea(id: number): Promise<void>;
  // ...
}
```

### 2. 运行模式 (Runtime Mode)

支持两种运行模式，无缝切换：

| 特性 | 本地模式 (LOCAL) | 云端模式 (CLOUD) |
|------|-----------------|-----------------|
| **目标用户** | 个人用户 | 企业/团队用户 |
| **数据存储** | 本地文件系统 | 远程数据库 |
| **用户认证** | 可选/模拟 | JWT Token |
| **部署方式** | 本地安装 | 服务端部署 |
| **协作能力** | 无 | 支持 |
| **API管理** | 本地配置 | 企业统一配置 |

### 3. 服务工厂模式 (Factory Pattern)

```typescript
// 获取当前模式的数据服务
const service = getDataService();

// 或指定模式
const localService = getDataService(RuntimeMode.LOCAL);
const cloudService = getDataService(RuntimeMode.CLOUD);

// 切换模式
await switchRuntimeMode(RuntimeMode.CLOUD);
```

## 文件结构

```
services/
├── abstract/
│   └── types.ts              # 抽象接口定义
├── local/
│   └── LocalDataService.ts   # 本地模式实现
├── cloud/
│   └── CloudDataService.ts   # 云端模式实现
└── DataServiceFactory.ts     # 服务工厂

contexts/
└── DataServiceContext.tsx    # React Context Provider

components/
└── ModeSwitcher.tsx          # 模式切换UI组件

hooks/
└── useCreativeIdeas.ts       # 使用新服务层的Hook示例
```

## 使用示例

### 1. 在应用根组件添加Provider

```tsx
// App.tsx
import { DataServiceProvider } from './contexts/DataServiceContext';

function App() {
  return (
    <DataServiceProvider>
      <YourAppComponents />
    </DataServiceProvider>
  );
}
```

### 2. 使用服务Hook

```tsx
// 使用便捷Hooks
import { useCreativeService, useHistoryService } from './contexts/DataServiceContext';

function MyComponent() {
  const creativeService = useCreativeService();
  const historyService = useHistoryService();

  const handleCreate = async () => {
    const newIdea = await creativeService.createCreativeIdea({
      title: '新创意',
      prompt: '提示词...',
      // ...
    });
  };
}
```

### 3. 使用封装Hook

```tsx
// 使用封装好的Hook
import { useCreativeIdeas } from './hooks/useCreativeIdeas';

function CreativeList() {
  const { ideas, isLoading, refresh, toggleFavorite } = useCreativeIdeas();

  if (isLoading) return <Loading />;

  return (
    <div>
      {ideas.map(idea => (
        <CreativeCard
          key={idea.id}
          idea={idea}
          onFavorite={() => toggleFavorite(idea.id)}
        />
      ))}
    </div>
  );
}
```

### 4. 模式切换

```tsx
import { ModeSwitcher } from './components/ModeSwitcher';

function SettingsPage() {
  return (
    <div>
      <h2>运行模式</h2>
      <ModeSwitcher />
    </div>
  );
}
```

## 迁移指南

### 从旧代码迁移到新架构

**旧代码：**
```typescript
import * as creativeIdeasApi from '../services/api/creativeIdeas';

function OldComponent() {
  const [ideas, setIdeas] = useState([]);

  useEffect(() => {
    creativeIdeasApi.getCreativeIdeas().then(setIdeas);
  }, []);

  const handleDelete = (id) => {
    creativeIdeasApi.deleteCreativeIdea(id);
  };
}
```

**新代码：**
```typescript
import { useCreativeIdeas } from '../hooks/useCreativeIdeas';

function NewComponent() {
  const { ideas, deleteIdea } = useCreativeIdeas();

  const handleDelete = (id) => {
    deleteIdea(id);
  };
}
```

## 多API管理设计

### API配置模型

```typescript
interface ApiConfig {
  id: string;
  name: string;           // 显示名称
  type: 'gemini' | 'openai' | 'claude' | 'custom';
  baseUrl: string;        // API基础URL
  apiKey: string;         // API密钥
  model: string;          // 默认模型
  config?: Record<string, any>;  // 额外配置
  isActive: boolean;      // 是否启用
  isDefault: boolean;     // 是否为默认
  priority: number;       // 优先级（用于负载均衡）
}
```

### 企业版特性

1. **统一API管理**
   - 管理员统一配置所有API
   - 用户无感知使用
   - 支持API池和负载均衡

2. **用量统计**
   ```typescript
   interface ApiUsage {
     apiId: string;
     userId: string;
     callCount: number;
     tokenCount: number;
     cost: number;
     date: string;
   }
   ```

3. **权限控制**
   - 不同用户组使用不同API池
   - 用量配额管理
   - 访问日志审计

## 后端API设计 (云端模式)

### RESTful API 规范

```
GET    /api/creative-ideas          # 获取创意列表
POST   /api/creative-ideas          # 创建创意
GET    /api/creative-ideas/:id      # 获取单个创意
PUT    /api/creative-ideas/:id      # 更新创意
DELETE /api/creative-ideas/:id      # 删除创意

POST   /api/auth/login              # 登录
POST   /api/auth/logout             # 登出
GET    /api/auth/me                 # 获取当前用户
POST   /api/auth/refresh            # 刷新Token

GET    /api/api-configs             # 获取API配置列表
POST   /api/api-configs             # 创建API配置
POST   /api/api-configs/:id/test    # 测试API连接

POST   /api/ai/generate             # AI生成图片
POST   /api/ai/edit                 # AI编辑图片
```

## 未来扩展

### 1. 混合模式
支持部分数据本地存储，部分数据云端同步：
```typescript
enum StorageStrategy {
  LOCAL_ONLY,      // 仅本地
  CLOUD_ONLY,      // 仅云端
  HYBRID,          // 混合（本地+云端同步）
}
```

### 2. 离线支持
- 本地缓存
- 离线队列
- 网络恢复后自动同步

### 3. 多租户支持
- 企业版支持多团队/多项目隔离
- 数据权限控制

---

**设计日期**: 2026-01-09  
**版本**: v1.0
