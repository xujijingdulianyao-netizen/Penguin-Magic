/**
 * FlowCanvas 云端后端服务
 * 核心功能：API配置管理、API代理转发、员工使用监控
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

// 导入路由
const authRoutes = require('./routes/auth');
const apiConfigRoutes = require('./routes/apiConfig');
const proxyRoutes = require('./routes/proxy');

// 导入中间件
const errorHandler = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/logger');

// 导入服务
const { initializeDefaultData } = require('./services/initService');

// 创建Express应用
const app = express();
const PORT = process.env.PORT || 3000;

// 创建Prisma客户端
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

// 全局prisma实例
global.prisma = prisma;

// ============== 中间件配置 ==============

// CORS配置 - 开发环境允许所有来源
const corsOptions = {
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
};
app.use(cors(corsOptions));

// 请求体解析
app.use(express.json({ limit: process.env.UPLOAD_MAX_SIZE || '50mb' }));
app.use(express.urlencoded({ extended: true, limit: process.env.UPLOAD_MAX_SIZE || '50mb' }));

// 请求日志
app.use(requestLogger);

// ============== 静态文件服务 ==============

// 管理后台静态文件
app.use('/admin', express.static(path.join(__dirname, '../public/admin')));

// 上传文件访问
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ============== API路由 ==============

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: require('../package.json').version,
  });
});

// 状态检查（用于前端健康检测）
app.get('/api/status', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: require('../package.json').version,
    mode: 'cloud',
  });
});

// 认证路由
app.use('/api/auth', authRoutes);

// API配置路由（管理外部API密钥）
app.use('/api/api-configs', apiConfigRoutes);

// API代理路由（转发到外部AI API）
app.use('/api/proxy', proxyRoutes);

// ============== 错误处理 ==============

// 404处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    path: req.path,
  });
});

// 全局错误处理
app.use(errorHandler);

// ============== 启动服务器 ==============

async function startServer() {
  try {
    console.log('='.repeat(60));
    console.log('🚀 FlowCanvas 云端后端服务');
    console.log('='.repeat(60));

    // 测试数据库连接
    await prisma.$connect();
    console.log('✅ 数据库连接成功');

    // 初始化默认数据
    await initializeDefaultData();
    console.log('✅ 系统设置初始化完成');

    // 启动服务器
    app.listen(PORT, '0.0.0.0', () => {
      console.log('='.repeat(60));
      console.log(`✅ 服务器运行在 http://localhost:${PORT}`);
      console.log('='.repeat(60));
      console.log('API 文档:');
      console.log(`  - 健康检查: GET http://localhost:${PORT}/api/health`);
      console.log(`  - 认证:     POST http://localhost:${PORT}/api/auth/login`);
      console.log(`  - API配置:  GET http://localhost:${PORT}/api/api-configs`);
      console.log(`  - 代理生成: POST http://localhost:${PORT}/api/proxy/generate`);
      console.log(`  - 使用统计: GET http://localhost:${PORT}/api/proxy/usage`);
      console.log('='.repeat(60));
    });
  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

// 启动服务器
startServer();

// 优雅关闭
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});
