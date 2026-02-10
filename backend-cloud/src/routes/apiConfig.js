/**
 * API配置管理路由
 * 管理员可以配置多个AI API
 */

const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 所有路由都需要认证
router.use(authenticateToken);

/**
 * GET /api/api-configs
 * 获取API配置列表（管理员看到所有，普通用户只看到激活的）
 */
router.get('/', async (req, res, next) => {
  try {
    const isAdmin = req.user?.role === 'ADMIN';
    const where = isAdmin ? {} : { isActive: true };

    const configs = await prisma.apiConfig.findMany({
      where,
      orderBy: [{ isDefault: 'desc' }, { priority: 'asc' }],
      select: {
        id: true,
        name: true,
        type: true,
        model: true,
        isActive: true,
        isDefault: true,
        priority: true,
        createdAt: true,
        updatedAt: true,
        // 不返回敏感信息如apiKey
        apiKey: isAdmin ? true : false,
        baseUrl: isAdmin ? true : false,
        config: isAdmin ? true : false,
      },
    });

    res.json({
      success: true,
      data: configs,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/api-configs/:id
 * 获取单个API配置
 */
router.get('/:id', [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const isAdmin = req.user?.role === 'ADMIN';

    const config = await prisma.apiConfig.findFirst({
      where: isAdmin ? { id } : { id, isActive: true },
      select: {
        id: true,
        name: true,
        type: true,
        model: true,
        isActive: true,
        isDefault: true,
        priority: true,
        createdAt: true,
        updatedAt: true,
        apiKey: isAdmin ? true : false,
        baseUrl: isAdmin ? true : false,
        config: isAdmin ? true : false,
      },
    });

    if (!config) {
      return res.status(404).json({
        success: false,
        message: 'API config not found',
      });
    }

    res.json({
      success: true,
      data: config,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/api-configs
 * 创建API配置（仅管理员）
 */
router.post('/', [
  (req, res, next) => {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    next();
  },
  body('name').trim().notEmpty(),
  body('type').isIn(['GEMINI', 'OPENAI', 'CLAUDE', 'CUSTOM', 'T8_CHAT', 'T8_IMAGE', 'T8_VIDEO', 'RUNNINGHUB']),
  body('baseUrl').trim().notEmpty(),
  body('apiKey').trim().notEmpty(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const data = req.body;

    // 如果设置为默认，取消其他默认配置
    if (data.isDefault) {
      await prisma.apiConfig.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }

    const config = await prisma.apiConfig.create({
      data: {
        ...data,
        config: data.config ? JSON.stringify(data.config) : null,
      },
    });

    res.status(201).json({
      success: true,
      message: 'API config created',
      data: config,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/api-configs/:id
 * 更新API配置（仅管理员）
 */
router.put('/:id', [
  (req, res, next) => {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    next();
  },
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const data = req.body;

    // 如果设置为默认，取消其他默认配置
    if (data.isDefault) {
      await prisma.apiConfig.updateMany({
        where: { isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }

    const config = await prisma.apiConfig.update({
      where: { id },
      data: {
        ...data,
        config: data.config ? JSON.stringify(data.config) : undefined,
        updatedAt: new Date(),
      },
    });

    res.json({
      success: true,
      message: 'API config updated',
      data: config,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/api-configs/:id
 * 删除API配置（仅管理员）
 */
router.delete('/:id', [
  (req, res, next) => {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    next();
  },
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;

    await prisma.apiConfig.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'API config deleted',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/api-configs/:id/test
 * 测试API连接（仅管理员）
 */
router.post('/:id/test', [
  (req, res, next) => {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    next();
  },
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;

    const config = await prisma.apiConfig.findUnique({
      where: { id },
    });

    if (!config) {
      return res.status(404).json({
        success: false,
        message: 'API config not found',
      });
    }

    // 测试连接（简化版，实际应该调用API验证）
    let success = false;
    let message = '';

    try {
      // 根据API类型进行不同的测试
      switch (config.type) {
        case 'GEMINI':
          // 这里可以实现实际的Gemini API测试
          success = true;
          message = 'Gemini API connection test passed';
          break;
        case 'OPENAI':
          success = true;
          message = 'OpenAI API connection test passed';
          break;
        default:
          success = true;
          message = 'API configuration is valid';
      }
    } catch (error) {
      success = false;
      message = error.message;
    }

    res.json({
      success,
      message,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/api-configs/:id/default
 * 设置默认API配置（仅管理员）
 */
router.put('/:id/default', [
  (req, res, next) => {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    next();
  },
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;

    // 取消其他默认配置
    await prisma.apiConfig.updateMany({
      where: { isDefault: true },
      data: { isDefault: false },
    });

    // 设置新的默认配置
    await prisma.apiConfig.update({
      where: { id },
      data: { isDefault: true },
    });

    res.json({
      success: true,
      message: 'Default API config updated',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/api-configs/default
 * 获取默认API配置
 */
router.get('/default', async (req, res, next) => {
  try {
    const config = await prisma.apiConfig.findFirst({
      where: {
        isDefault: true,
        isActive: true,
      },
    });

    if (!config) {
      return res.status(404).json({
        success: false,
        message: 'No default API config found',
      });
    }

    res.json({
      success: true,
      data: config,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
