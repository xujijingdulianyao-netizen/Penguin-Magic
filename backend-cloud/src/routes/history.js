/**
 * 历史记录路由
 */

const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 所有路由都需要认证
router.use(authenticateToken);

/**
 * GET /api/history
 * 获取当前用户的历史记录
 */
router.get('/', async (req, res, next) => {
  try {
    const history = await prisma.generationHistory.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
    });

    // 解析JSON字段
    const parsedHistory = history.map(item => ({
      ...item,
      inputImagePaths: JSON.parse(item.inputImagePaths || '[]'),
      bpInputs: item.bpInputs ? JSON.parse(item.bpInputs) : null,
      smartPlusOverrides: item.smartPlusOverrides ? JSON.parse(item.smartPlusOverrides) : null,
    }));

    res.json({
      success: true,
      data: parsedHistory,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/history
 * 添加历史记录
 */
router.post('/', [
  body('imageUrl').notEmpty(),
  body('prompt').notEmpty(),
  body('model').notEmpty(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const data = req.body;

    const history = await prisma.generationHistory.create({
      data: {
        ...data,
        userId: req.userId,
        inputImagePaths: JSON.stringify(data.inputImagePaths || []),
        bpInputs: data.bpInputs ? JSON.stringify(data.bpInputs) : null,
        smartPlusOverrides: data.smartPlusOverrides ? JSON.stringify(data.smartPlusOverrides) : null,
      },
    });

    res.status(201).json({
      success: true,
      message: 'History record created',
      data: {
        ...history,
        inputImagePaths: JSON.parse(history.inputImagePaths || '[]'),
        bpInputs: history.bpInputs ? JSON.parse(history.bpInputs) : null,
        smartPlusOverrides: history.smartPlusOverrides ? JSON.parse(history.smartPlusOverrides) : null,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/history/:id
 * 删除单条历史记录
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
    const existing = await prisma.generationHistory.findFirst({
      where: { id, userId: req.userId },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'History record not found',
      });
    }

    await prisma.generationHistory.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'History record deleted',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/history
 * 清空所有历史记录
 */
router.delete('/', async (req, res, next) => {
  try {
    await prisma.generationHistory.deleteMany({
      where: { userId: req.userId },
    });

    res.json({
      success: true,
      message: 'All history records cleared',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/history/batch
 * 批量删除历史记录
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

    await prisma.generationHistory.deleteMany({
      where: {
        id: { in: ids },
        userId: req.userId,
      },
    });

    res.json({
      success: true,
      message: 'History records deleted',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
