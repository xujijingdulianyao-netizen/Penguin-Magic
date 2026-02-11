/**
 * API 代理路由
 * 转发前端请求到外部 AI API
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const https = require('https');

// 获取默认 API 配置
async function getDefaultApiConfig() {
  const config = await global.prisma.apiConfig.findFirst({
    where: { isDefault: true, isActive: true },
  });
  return config;
}

// 记录 API 使用情况
async function logApiUsage(userId, apiConfigId, callCount, tokenCount, cost, duration) {
  await global.prisma.apiUsage.create({
    data: {
      userId,
      apiConfigId,
      callCount,
      tokenCount,
      cost,
      duration,
    },
  });
}

// 转发请求到外部 API
async function forwardRequest(apiConfig, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${apiConfig.baseUrl}/v1beta/models/${apiConfig.model}:generateContent`);
    
    const options = {
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiConfig.apiKey,
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ raw: data });
        }
      });
    });

    req.on('error', reject);
    req.write(JSON.stringify(body));
    req.end();
  });
}

// 代理生成请求
router.post('/generate', authenticateToken, async (req, res, next) => {
  try {
    const config = await getDefaultApiConfig();
    if (!config) {
      return res.status(400).json({
        success: false,
        error: '未配置默认 API',
      });
    }

    const startTime = Date.now();
    const data = await forwardRequest(config, req.body);
    const duration = Date.now() - startTime;

    // 记录使用情况
    await logApiUsage(
      req.user.id,
      config.id,
      1,
      data.usageMetadata?.totalTokenCount || 0,
      0,
      duration
    );

    res.json({
      success: true,
      data,
      duration,
    });
  } catch (error) {
    next(error);
  }
});

// 代理图片生成请求
router.post('/generate-image', authenticateToken, async (req, res, next) => {
  try {
    const config = await getDefaultApiConfig();
    if (!config) {
      return res.status(400).json({
        success: false,
        error: '未配置默认 API',
      });
    }

    const startTime = Date.now();
    const data = await forwardRequest(config, req.body);
    const duration = Date.now() - startTime;

    await logApiUsage(
      req.user.id,
      config.id,
      1,
      data.usageMetadata?.totalTokenCount || 0,
      0,
      duration
    );

    res.json({
      success: true,
      data,
      duration,
    });
  } catch (error) {
    next(error);
  }
});

// 获取员工 API 使用统计
router.get('/usage', authenticateToken, async (req, res, next) => {
  try {
    // 只有管理员可以查看所有员工的使用情况
    if (req.user.role !== 'ADMIN') {
      // 普通员工只能查看自己的
      const usage = await global.prisma.apiUsage.findMany({
        where: { userId: req.user.id },
        include: { apiConfig: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      return res.json({ success: true, data: usage });
    }

    // 管理员查看所有
    const { userId, startDate, endDate } = req.query;
    const where = {};
    
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const usage = await global.prisma.apiUsage.findMany({
      where,
      include: { 
        apiConfig: true,
        user: { select: { username: true, email: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    // 统计汇总
    const summary = await global.prisma.apiUsage.groupBy({
      by: ['userId'],
      _sum: { callCount: true, tokenCount: true },
      _count: { id: true },
    });

    res.json({
      success: true,
      data: usage,
      summary,
    });
  } catch (error) {
    next(error);
  }
});

// 获取使用统计摘要（管理员）
router.get('/stats', authenticateToken, async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: '无权访问',
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalCalls, todayCalls, totalTokens, userCount] = await Promise.all([
      global.prisma.apiUsage.aggregate({
        _sum: { callCount: true },
      }),
      global.prisma.apiUsage.aggregate({
        where: { createdAt: { gte: today } },
        _sum: { callCount: true },
      }),
      global.prisma.apiUsage.aggregate({
        _sum: { tokenCount: true },
      }),
      global.prisma.user.count(),
    ]);

    res.json({
      success: true,
      data: {
        totalCalls: totalCalls._sum.callCount || 0,
        todayCalls: todayCalls._sum.callCount || 0,
        totalTokens: totalTokens._sum.tokenCount || 0,
        userCount,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
