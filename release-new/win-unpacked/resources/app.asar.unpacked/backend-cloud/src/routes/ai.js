/**
 * AI生成路由
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { generatePrompt, generateImage, getApiUsageStats } = require('../services/aiService');

const router = express.Router();

// 所有路由都需要认证
router.use(authenticateToken);

/**
 * POST /api/ai/generate
 * 生成提示词
 */
router.post('/generate', [
  body('prompt').trim().notEmpty(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { prompt, imageBase64, systemInstruction, temperature } = req.body;

    const result = await generatePrompt({
      userId: req.user.id,
      userPrompt: prompt,
      imageBase64,
      systemInstruction,
      temperature,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/generate-image
 * 生成图片
 */
router.post('/generate-image', [
  body('prompt').trim().notEmpty(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { prompt, imageBase64, aspectRatio, imageSize, temperature } = req.body;

    const result = await generateImage({
      userId: req.user.id,
      prompt,
      imageBase64,
      aspectRatio,
      imageSize,
      temperature,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/enhance-prompt
 * 增强提示词
 */
router.post('/enhance-prompt', [
  body('prompt').trim().notEmpty(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { prompt, style } = req.body;

    const enhancementInstruction = `请优化以下提示词，使其更加详细和专业。${style ? `风格：${style}。` : ''}只返回优化后的提示词，不要添加任何解释。\n\n原始提示词：${prompt}`;

    const result = await generatePrompt({
      userPrompt: enhancementInstruction,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/ai/stats/:configId
 * 获取API使用统计
 */
router.get('/stats/:configId', async (req, res, next) => {
  try {
    const { configId } = req.params;
    const days = parseInt(req.query.days) || 7;

    const stats = await getApiUsageStats(configId, days);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/ai/models
 * 获取支持的模型列表
 */
router.get('/models', async (req, res, next) => {
  try {
    const models = [
      {
        id: 'gemini-2.0-flash-exp',
        name: 'Gemini 2.0 Flash',
        provider: 'google',
        capabilities: ['text', 'vision'],
        description: '快速多模态模型',
      },
      {
        id: 'gemini-2.0-flash-exp-image-generation',
        name: 'Gemini 2.0 Flash Image',
        provider: 'google',
        capabilities: ['text', 'vision', 'image-generation'],
        description: '支持图像生成的多模态模型',
      },
      {
        id: 'gpt-4o',
        name: 'GPT-4o',
        provider: 'openai',
        capabilities: ['text', 'vision'],
        description: 'OpenAI多模态旗舰模型',
      },
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        provider: 'openai',
        capabilities: ['text', 'vision'],
        description: '轻量级多模态模型',
      },
    ];

    res.json({
      success: true,
      data: models,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
