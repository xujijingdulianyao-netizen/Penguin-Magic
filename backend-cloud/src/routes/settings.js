/**
 * 系统设置路由
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 所有路由都需要认证
router.use(authenticateToken);

/**
 * GET /api/settings
 * 获取用户设置和系统设置
 */
router.get('/', async (req, res, next) => {
  try {
    // 获取系统设置
    const systemSettings = await prisma.systemSetting.findMany();

    // 解析JSON值
    const settings = {};
    systemSettings.forEach(setting => {
      try {
        settings[setting.key] = JSON.parse(setting.value);
      } catch {
        settings[setting.key] = setting.value;
      }
    });

    res.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/settings
 * 更新设置（仅管理员可以更新系统设置）
 */
router.put('/', [
  requireAdmin,
  body().isObject(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const settings = req.body;

    // 批量更新设置
    await prisma.$transaction(
      Object.entries(settings).map(([key, value]) =>
        prisma.systemSetting.upsert({
          where: { key },
          update: {
            value: JSON.stringify(value),
            updatedAt: new Date(),
          },
          create: {
            key,
            value: JSON.stringify(value),
          },
        })
      )
    );

    res.json({
      success: true,
      message: 'Settings updated',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/settings/theme
 * 获取当前主题
 */
router.get('/theme', async (req, res, next) => {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'default_theme' },
    });

    const theme = setting ? JSON.parse(setting.value) : 'dark';

    res.json({
      success: true,
      data: { theme },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/settings/theme
 * 更新主题
 */
router.put('/theme', [
  body('theme').isIn(['light', 'dark']),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { theme } = req.body;

    await prisma.systemSetting.upsert({
      where: { key: 'default_theme' },
      update: {
        value: JSON.stringify(theme),
        updatedAt: new Date(),
      },
      create: {
        key: 'default_theme',
        value: JSON.stringify(theme),
      },
    });

    res.json({
      success: true,
      message: 'Theme updated',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
