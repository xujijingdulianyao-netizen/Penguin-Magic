/**
 * RunningHub API 路由
 * 用于调用 RunningHub AI 服务
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const FormData = require('form-data');
const fetch = require('node-fetch');

// 获取 RunningHub 配置
router.get('/config', authenticateToken, async (req, res, next) => {
  try {
    const config = await global.prisma.systemSettings.findUnique({
      where: { key: 'runninghub_config' },
    });
    res.json({
      success: true,
      data: config ? JSON.parse(config.value) : null,
    });
  } catch (error) {
    next(error);
  }
});

// 保存 RunningHub 配置
router.post('/config', authenticateToken, async (req, res, next) => {
  try {
    const { apiKey, baseUrl } = req.body;
    await global.prisma.systemSettings.upsert({
      where: { key: 'runninghub_config' },
      update: {
        value: JSON.stringify({ apiKey, baseUrl }),
      },
      create: {
        key: 'runninghub_config',
        value: JSON.stringify({ apiKey, baseUrl }),
      },
    });
    res.json({
      success: true,
      message: '配置保存成功',
    });
  } catch (error) {
    next(error);
  }
});

// 上传图片到 RunningHub
router.post('/upload', authenticateToken, async (req, res, next) => {
  try {
    // 这里简化处理，实际应该调用 RunningHub 的 API
    res.json({
      success: true,
      data: {
        url: req.body.imageUrl,
        message: '图片上传功能待实现',
      },
    });
  } catch (error) {
    next(error);
  }
});

// 运行 AI 应用
router.post('/run', authenticateToken, async (req, res, next) => {
  try {
    const { appId, inputs } = req.body;
    // 这里简化处理，实际应该调用 RunningHub 的 API
    res.json({
      success: true,
      data: {
        taskId: 'mock-task-' + Date.now(),
        status: 'pending',
        message: 'AI 应用运行功能待实现',
      },
    });
  } catch (error) {
    next(error);
  }
});

// 获取任务状态
router.get('/task/:taskId', authenticateToken, async (req, res, next) => {
  try {
    // 这里简化处理
    res.json({
      success: true,
      data: {
        taskId: req.params.taskId,
        status: 'completed',
        outputs: [],
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
