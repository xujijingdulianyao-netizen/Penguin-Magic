/**
 * FlowCanvas 云端后端服务
 * 支持多API管理和团队协作
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

// 导入路由
const authRoutes = require('./routes/auth');
const creativeRoutes = require('./routes/creative');
const historyRoutes = require('./routes/history');
const desktopRoutes = require('./routes/desktop');
const aiRoutes = require('./routes/ai');
const apiConfigRoutes = require('./routes/apiConfig');
const fileRoutes = require('./routes/files');
const settingsRoutes = require('./routes/settings');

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

// CORS配置
const corsOptions = {
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173', 'http://localhost:5176', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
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

// 认证路由
app.use('/api/auth', authRoutes);

// 创意库路由
app.use('/api/creative-ideas', creativeRoutes);

// 历史记录路由
app.use('/api/history', historyRoutes);

// 桌面路由
app.use('/api/desktop', desktopRoutes);

// AI生成路由
app.use('/api/ai', aiRoutes);

// API配置路由
app.use('/api/api-configs', apiConfigRoutes);

// 认证路由
app.use('/api/auth', authRoutes);

// 文件路由
app.use('/api/files', fileRoutes);

// 设置路由
app.use('/api/settings', settingsRoutes);

// 软件更新路由
const updateRoutes = require('./routes/update');
app.use('/api/update', updateRoutes);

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

    // 启动服务器
    app.listen(PORT, () => {
      console.log('='.repeat(60));
      console.log(`✅ 服务器运行在 http://localhost:${PORT}`);
      console.log('='.repeat(60));
      console.log('API 文档:');
      console.log(`  - 健康检查: GET http://localhost:${PORT}/api/health`);
      console.log(`  - 认证:     POST http://localhost:${PORT}/api/auth/login`);
      console.log(`  - 创意库:   GET http://localhost:${PORT}/api/creative-ideas`);
      console.log('='.repeat(60));
    });
  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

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

// 启动
startServer();

module.exports = app;
