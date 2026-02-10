/**
 * 桌面数据路由
 */

const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 所有路由都需要认证
router.use(authenticateToken);

/**
 * GET /api/desktop/items
 * 获取桌面项目列表
 */
router.get('/items', async (req, res, next) => {
  try {
    const items = await prisma.desktopItem.findMany({
      where: { userId: req.userId },
      orderBy: { sortOrder: 'asc' },
    });

    res.json({
      success: true,
      data: items,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/desktop/items
 * 创建桌面项目
 */
router.post('/items', [
  body('type').notEmpty(),
  body('name').trim().notEmpty(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const data = req.body;

    // 获取当前最大sortOrder
    const maxOrder = await prisma.desktopItem.findFirst({
      where: { userId: req.userId },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });

    const item = await prisma.desktopItem.create({
      data: {
        ...data,
        userId: req.userId,
        sortOrder: (maxOrder?.sortOrder || 0) + 1,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Desktop item created',
      data: item,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/desktop/items
 * 批量更新桌面项目（保存整个桌面状态）
 */
router.put('/items', [
  body('items').isArray(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { items } = req.body;

    // 删除该用户的所有项目
    await prisma.desktopItem.deleteMany({
      where: { userId: req.userId },
    });

    // 批量创建新项目
    if (items.length > 0) {
      await prisma.desktopItem.createMany({
        data: items.map((item, index) => ({
          ...item,
          id: item.id || undefined, // 如果没有id，让数据库生成
          userId: req.userId,
          sortOrder: index,
        })),
      });
    }

    res.json({
      success: true,
      message: 'Desktop items saved',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/desktop/items/:id
 * 更新单个桌面项目
 */
router.put('/items/:id', [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const data = req.body;

    // 检查所有权
    const existing = await prisma.desktopItem.findFirst({
      where: { id, userId: req.userId },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Desktop item not found',
      });
    }

    const item = await prisma.desktopItem.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });

    res.json({
      success: true,
      message: 'Desktop item updated',
      data: item,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/desktop/items/:id
 * 删除桌面项目
 */
router.delete('/items/:id', [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;

    // 检查所有权
    const existing = await prisma.desktopItem.findFirst({
      where: { id, userId: req.userId },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Desktop item not found',
      });
    }

    await prisma.desktopItem.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Desktop item deleted',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/desktop/items/batch
 * 批量删除桌面项目
 */
router.delete('/items/batch', [
  body('ids').isArray().notEmpty(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { ids } = req.body;

    await prisma.desktopItem.deleteMany({
      where: {
        id: { in: ids },
        userId: req.userId,
      },
    });

    res.json({
      success: true,
      message: 'Desktop items deleted',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
