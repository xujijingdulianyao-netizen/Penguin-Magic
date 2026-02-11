/**
 * 画布管理路由
 * 支持多画布创建和管理
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// 获取所有画布
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const canvases = await global.prisma.canvas.findMany({
      where: { userId: req.user.id },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({
      success: true,
      data: canvases,
    });
  } catch (error) {
    next(error);
  }
});

// 获取单个画布
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const canvas = await global.prisma.canvas.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });
    if (!canvas) {
      return res.status(404).json({
        success: false,
        error: '画布不存在',
      });
    }
    res.json({
      success: true,
      data: canvas,
    });
  } catch (error) {
    next(error);
  }
});

// 创建画布
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { name, description, nodes, edges } = req.body;
    const canvas = await global.prisma.canvas.create({
      data: {
        name: name || '未命名画布',
        description,
        nodes: nodes || [],
        edges: edges || [],
        userId: req.user.id,
      },
    });
    res.json({
      success: true,
      data: canvas,
    });
  } catch (error) {
    next(error);
  }
});

// 更新画布
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { name, description, nodes, edges } = req.body;
    const canvas = await global.prisma.canvas.updateMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      data: {
        name,
        description,
        nodes,
        edges,
        updatedAt: new Date(),
      },
    });
    if (canvas.count === 0) {
      return res.status(404).json({
        success: false,
        error: '画布不存在',
      });
    }
    res.json({
      success: true,
      message: '画布更新成功',
    });
  } catch (error) {
    next(error);
  }
});

// 删除画布
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const result = await global.prisma.canvas.deleteMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });
    if (result.count === 0) {
      return res.status(404).json({
        success: false,
        error: '画布不存在',
      });
    }
    res.json({
      success: true,
      message: '画布删除成功',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
