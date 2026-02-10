# FlowCanvas 云端后端 - 快速启动指南

## 1. 安装依赖

```bash
cd backend-cloud
npm install
```

## 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，设置数据库连接和JWT密钥
```

## 3. 初始化数据库

```bash
# 生成Prisma客户端
npx prisma generate

# 运行数据库迁移
npx prisma migrate dev --name init

# (可选) 查看数据库
npx prisma studio
```

## 4. 启动服务器

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

服务器将在 http://localhost:3000 启动

## 5. 测试API

```bash
# 健康检查
curl http://localhost:3000/api/health

# 登录 (默认管理员账号: admin / admin123)
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# 获取创意库 (需要Token)
curl http://localhost:3000/api/creative-ideas \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 6. 前端配置

在前端 `.env` 文件中设置：

```
VITE_API_BASE_URL=http://localhost:3000/api
```

## 目录结构

```
backend-cloud/
├── src/
│   ├── server.js          # 主入口
│   ├── routes/            # API路由
│   ├── middleware/        # 中间件
│   ├── services/          # 业务逻辑
│   └── utils/             # 工具函数
├── prisma/
│   └── schema.prisma      # 数据库模型
├── uploads/               # 文件上传目录
├── .env                   # 环境变量
└── package.json
```

## 核心API列表

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 登录 |
| POST | /api/auth/register | 注册 |
| GET | /api/auth/me | 获取当前用户 |
| GET | /api/creative-ideas | 获取创意列表 |
| POST | /api/creative-ideas | 创建创意 |
| PUT | /api/creative-ideas/:id | 更新创意 |
| DELETE | /api/creative-ideas/:id | 删除创意 |
| GET | /api/history | 获取历史记录 |
| POST | /api/ai/generate | AI生成图片 |
| GET | /api/api-configs | 获取API配置 |

## 部署建议

### Docker部署

```bash
# 构建镜像
docker build -t flowcanvas-backend .

# 运行容器
docker run -d \
  -p 3000:3000 \
  -e DATABASE_URL=postgresql://... \
  -e JWT_SECRET=your-secret \
  flowcanvas-backend
```

### 使用Docker Compose

```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/flowcanvas
      - JWT_SECRET=your-super-secret
    depends_on:
      - db
  
  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=flowcanvas
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

## 注意事项

1. **生产环境必须修改默认密码和JWT密钥**
2. **使用HTTPS部署时配置SSL证书**
3. **定期备份数据库**
4. **配置防火墙限制访问IP**
