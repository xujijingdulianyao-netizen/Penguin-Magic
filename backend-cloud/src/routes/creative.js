/**
 * 创意库路由
 */

const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 所有路由都需要认证
router.use(authenticateToken);

/**
 * GET /api/creative-ideas
 * 获取当前用户的所有创意
 */
router.get('/', async (req, res, next) => {
  try {
    const ideas = await prisma.creativeIdea.findMany({
      where: { userId: req.userId },
      orderBy: [
        { order: 'asc' },
        { createdAt: 'desc' },
      ],
    });

    res.json({
      success: true,
      data: ideas,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/creative-ideas/:id
 * 获取单个创意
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

    const idea = await prisma.creativeIdea.findFirst({
      where: {
        id,
        userId: req.userId,
      },
    });

    if (!idea) {
      return res.status(404).json({
        success: false,
        message: 'Creative idea not found',
      });
    }

    res.json({
      success: true,
      data: idea,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/creative-ideas
 * 创建新创意
 */
router.post('/', [
  body('title').trim().notEmpty(),
  body('prompt').trim().notEmpty(),
  body('category').optional().isIn(['character', 'scene', 'product', 'art', 'tool', 'other']),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const data = req.body;

    // 获取当前最大order值
    const maxOrder = await prisma.creativeIdea.findFirst({
      where: { userId: req.userId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    const idea = await prisma.creativeIdea.create({
      data: {
        ...data,
        userId: req.userId,
        order: (maxOrder?.order || 0) + 1,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Creative idea created',
      data: idea,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/creative-ideas/:id
 * 更新创意
 */
router.put('/:id', [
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
    const existing = await prisma.creativeIdea.findFirst({
      where: { id, userId: req.userId },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Creative idea not found',
      });
    }

    const idea = await prisma.creativeIdea.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });

    res.json({
      success: true,
      message: 'Creative idea updated',
      data: idea,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/creative-ideas/:id
 * 删除创意
 */
router.delete('/:id', [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;

    // 检查所有权
    const existing = await prisma.creativeIdea.findFirst({
      where: { id, userId: req.userId },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Creative idea not found',
      });
    }

    await prisma.creativeIdea.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Creative idea deleted',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/creative-ideas/batch
 * 批量删除
 */
router.delete('/batch', [
  body('ids').isArray().notEmpty(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { ids } = req.body;

    await prisma.creativeIdea.deleteMany({
      where: {
        id: { in: ids },
        userId: req.userId,
      },
    });

    res.json({
      success: true,
      message: 'Creative ideas deleted',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/creative-ideas/:id/favorite
 * 切换收藏状态
 */
router.post('/:id/favorite', [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;

    const idea = await prisma.creativeIdea.findFirst({
      where: { id, userId: req.userId },
    });

    if (!idea) {
      return res.status(404).json({
        success: false,
        message: 'Creative idea not found',
      });
    }

    const updated = await prisma.creativeIdea.update({
      where: { id },
      data: { isFavorite: !idea.isFavorite },
    });

    res.json({
      success: true,
      data: { isFavorite: updated.isFavorite },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/creative-ideas/:id/category
 * 更新分类
 */
router.put('/:id/category', [
  param('id').isUUID(),
  body('category').isIn(['character', 'scene', 'product', 'art', 'tool', 'other']),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { category } = req.body;

    await prisma.creativeIdea.updateMany({
      where: { id, userId: req.userId },
      data: { category },
    });

    res.json({
      success: true,
      message: 'Category updated',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/creative-ideas/reorder
 * 重新排序
 */
router.put('/reorder', [
  body('ideas').isArray(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { ideas } = req.body;

    // 批量更新order
    await prisma.$transaction(
      ideas.map((idea, index) =>
        prisma.creativeIdea.updateMany({
          where: { id: idea.id, userId: req.userId },
          data: { order: index },
        })
      )
    );

    res.json({
      success: true,
      message: 'Order updated',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/creative-ideas/import
 * 导入创意
 */
router.post('/import', [
  body('ideas').isArray(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { ideas } = req.body;

    // 获取当前最大order
    const maxOrder = await prisma.creativeIdea.findFirst({
      where: { userId: req.userId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    let currentOrder = (maxOrder?.order || 0) + 1;

    // 批量创建
    await prisma.$transaction(
      ideas.map(idea =>
        prisma.creativeIdea.create({
          data: {
            ...idea,
            id: undefined, // 让数据库生成新ID
            userId: req.userId,
            order: currentOrder++,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        })
      )
    );

    res.json({
      success: true,
      message: `${ideas.length} ideas imported`,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/creative-ideas/export
 * 导出创意
 */
router.get('/export', async (req, res, next) => {
  try {
    const ideas = await prisma.creativeIdea.findMany({
      where: { userId: req.userId },
      orderBy: { order: 'asc' },
    });

    res.json({
      success: true,
      data: ideas,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
