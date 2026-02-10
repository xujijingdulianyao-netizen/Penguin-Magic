# FlowCanvas 云端后端部署指南

## 快速部署（Docker）

### 1. 环境准备

确保已安装：
- Docker Engine 20.10+
- Docker Compose 2.0+

### 2. 配置环境变量

```bash
# 复制生产环境配置模板
cp .env.production.example .env

# 编辑 .env 文件，填入实际值
nano .env
```

### 3. 启动服务

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f app

# 查看状态
docker-compose ps
```

### 4. 初始化数据库

```bash
# 运行数据库迁移
docker-compose exec app npx prisma migrate deploy

# 验证数据初始化
docker-compose exec app npx prisma studio
```

### 5. 更新部署

```bash
# 拉取最新代码
git pull

# 重新构建
docker-compose up -d --build

# 运行迁移
docker-compose exec app npx prisma migrate deploy
```

---

## 手动部署

### 1. 环境要求

- Node.js 20+
- SQLite 或 PostgreSQL
- PM2（进程管理）

### 2. 安装依赖

```bash
npm ci --only=production
```

### 3. 配置环境变量

```bash
cp .env.production.example .env
# 编辑 .env 文件
```

### 4. 初始化数据库

```bash
npx prisma generate
npx prisma migrate deploy
```

### 5. 使用 PM2 启动

```bash
# 安装 PM2
npm install -g pm2

# 启动应用
pm2 start src/server.js --name flowcanvas-backend

# 保存配置
pm2 save
pm2 startup
```

---

## Nginx 反向代理配置

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    
    # 强制 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;
    
    # SSL 证书
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    # 代理配置
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # 上传文件大小限制
    client_max_body_size 50M;
}
```

---

## 监控与维护

### 查看日志

```bash
# Docker
docker-compose logs -f app --tail 100

# PM2
pm2 logs flowcanvas-backend
```

### 备份数据

```bash
# 备份 SQLite 数据库
docker-compose exec app cp /app/prisma/prod.db /app/prisma/prod.db.backup.$(date +%Y%m%d)

# 备份上传文件
tar -czf uploads-backup-$(date +%Y%m%d).tar.gz uploads/
```

### 更新 SSL 证书

```bash
# 使用 Certbot
sudo certbot renew

# 重启 Nginx
sudo systemctl restart nginx
```

---

## 故障排查

### 服务无法启动

```bash
# 检查端口占用
sudo lsof -i :3000

# 检查环境变量
docker-compose exec app env

# 查看详细日志
docker-compose logs app --no-color
```

### 数据库连接失败

```bash
# 检查数据库文件权限
ls -la prisma/

# 重置数据库（谨慎操作！）
docker-compose exec app npx prisma migrate reset
```

### API 请求失败

```bash
# 测试健康检查
curl http://localhost:3000/api/health

# 检查 CORS 配置
curl -H "Origin: https://yourdomain.com" -I http://localhost:3000/api/health
```

---

## 安全建议

1. **修改默认密码**：首次部署后立即修改管理员密码
2. **使用 HTTPS**：生产环境必须使用 SSL/TLS
3. **定期备份**：设置自动备份任务
4. **更新依赖**：定期运行 `npm audit` 和更新
5. **防火墙配置**：只开放必要的端口（80, 443）
6. **监控告警**：配置日志监控和异常告警
