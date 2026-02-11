/**
 * AI生成服务
 * 支持多API动态调度和负载均衡
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const authService = require('./authService');

/**
 * 获取可用的API配置
 */
async function getAvailableApiConfig(type = null) {
  const where = {
    isActive: true,
  };
  
  if (type) {
    where.type = type;
  }

  const config = await prisma.apiConfig.findFirst({
    where: {
      ...where,
      isDefault: true,
    },
  });

  if (config) return config;

  return await prisma.apiConfig.findFirst({
    where: { ...where },
    orderBy: { priority: 'asc' },
  });
}

/**
 * 记录API使用
 */
async function recordApiUsage(configId, success, errorMessage = null) {
  try {
    await prisma.apiUsage.create({
      data: {
        configId,
        success,
        errorMessage,
      },
    });
  } catch (error) {
    console.error('Failed to record API usage:', error);
  }
}

/**
 * 使用T8 Chat API生成内容
 */
async function generateWithT8Chat(config, prompt, imageBase64 = null) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const messages = [];

  if (imageBase64) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        {
          type: 'image_url',
          image_url: {
            url: `data:image/png;base64,${imageBase64}`,
          },
        },
      ],
    });
  } else {
    messages.push({ role: 'user', content: prompt });
  }

  const extraConfig = config.config ? JSON.parse(config.config) : {};

  const response = await fetch(`${config.baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: config.model,
      messages,
      max_tokens: extraConfig.max_tokens || 4096,
      temperature: extraConfig.temperature || 0.7,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'T8 Chat API error');
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * 使用T8 Image API生成图片（异步轮询模式）
 */
async function generateWithT8Image(config, params) {
  const { prompt, imageBase64, aspectRatio, imageSize } = params;

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const baseConfig = config.config ? JSON.parse(config.config) : {};

  const body = {
    model: config.model,
    prompt,
    response_format: 'url',
    ...baseConfig,
  };

  if (imageBase64) {
    body.image = imageBase64;
  }

  if (aspectRatio && aspectRatio !== 'Auto') {
    body.aspect_ratio = aspectRatio;
  }

  if (imageSize) {
    body.image_size = imageSize;
  }

  // 1. 提交异步任务
  const submitResponse = await fetch(`${config.baseUrl}/v1/images/generations?async=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!submitResponse.ok) {
    const error = await submitResponse.json();
    throw new Error(error.error?.message || error.message || '提交图片生成任务失败');
  }

  const submitData = await submitResponse.json();
  
  // 检查返回格式
  if (submitData.code !== 'success' && submitData.code !== 0) {
    throw new Error(submitData.message || '提交任务失败');
  }

  const taskId = submitData.data || submitData.task_id;
  if (!taskId) {
    throw new Error('未获取到任务ID');
  }

  console.log(`[T8 Image] 任务已提交，taskId: ${taskId}`);

  // 2. 轮询查询任务状态
  const maxAttempts = 120;  // 最多轮询120次
  const interval = 5000;    // 每5秒查询一次

  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(r => setTimeout(r, interval));

    const statusResponse = await fetch(
      `${config.baseUrl}/v1/images/tasks/${taskId}`,
      { headers }
    );

    if (!statusResponse.ok) {
      console.warn(`[T8 Image] 查询任务状态失败: ${statusResponse.status}`);
      continue;
    }

    const result = await statusResponse.json();
    console.log(`[T8 Image] 轮询 #${i + 1}, status: ${result.data?.status || 'unknown'}`);

    // 检查状态
    const status = result.data?.status;
    
    if (status === 'SUCCESS') {
      // 任务完成，获取图片URL
      const imageUrl = result.data?.data?.data?.[0]?.url;
      if (imageUrl) {
        console.log(`[T8 Image] 任务完成，图片URL: ${imageUrl}`);
        return imageUrl;
      }
      throw new Error('任务完成但未返回图片URL');
    }

    if (status === 'FAILURE') {
      // 任务失败
      const failReason = result.data?.fail_reason || result.data?.message || '未知错误';
      throw new Error(`图片生成失败: ${failReason}`);
    }

    if (status === 'IN_PROGRESS') {
      // 任务进行中，继续轮询
      const progress = result.data?.progress || '处理中';
      console.log(`[T8 Image] 任务进行中... ${progress}`);
      continue;
    }

    // 其他未知状态
    console.warn(`[T8 Image] 未知状态: ${status}`);
  }

  throw new Error('图片生成超时，请稍后查询结果');
}

/**
 * 使用T8 Video API生成视频
 */
async function generateWithT8Video(config, params) {
  const { prompt, aspectRatio, duration, fps } = params;

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const baseConfig = config.config ? JSON.parse(config.config) : {};

  const body = {
    prompt,
    model: config.model,
    ...baseConfig,
  };

  if (aspectRatio) {
    body.aspect_ratio = aspectRatio;
  }

  if (duration) {
    body.duration = duration;
  }

  if (fps) {
    body.fps = fps;
  }

  const createResponse = await fetch(`${config.baseUrl}/v2/videos/generations`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!createResponse.ok) {
    const error = await createResponse.json();
    throw new Error(error.error?.message || 'T8 Video API error');
  }

  const { task_id } = await createResponse.json();

  const maxAttempts = 120;
  const interval = 5000;

  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(r => setTimeout(r, interval));

    const statusResponse = await fetch(
      `${config.baseUrl}/v2/videos/generations/${task_id}`,
      { headers }
    );

    const result = await statusResponse.json();

    if (result.status === 'SUCCESS') {
      return result.data.output;
    }

    if (result.status === 'FAILURE') {
      throw new Error(result.fail_reason || 'Video generation failed');
    }
  }

  throw new Error('Video generation timeout');
}

/**
 * 使用RunningHub AI应用
 */
async function generateWithRunningHub(config, params) {
  const { imageBase64, prompt, aspectRatio } = params;

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const baseUrl = config.baseUrl || 'https://www.runninghub.cn';
  const webappId = config.model;

  if (!webappId || !/^\d+$/.test(webappId)) {
    throw new Error('RunningHub 需要配置 WebApp ID (纯数字)');
  }

  const nodeInfoListResponse = await fetch(
    `${baseUrl}/api/webapp/apiCallDemo?apiKey=${config.apiKey}&webappId=${webappId}`,
    { method: 'GET', headers }
  );

  if (!nodeInfoListResponse.ok) {
    throw new Error('获取 RunningHub 节点信息失败');
  }

  const nodeInfoData = await nodeInfoListResponse.json();
  let nodeInfoList = nodeInfoData.data?.nodeInfoList || [];

  if (nodeInfoList.length === 0) {
    throw new Error('未找到可用的节点配置');
  }

  if (imageBase64) {
    const uploadResponse = await fetch(`${baseUrl}/task/openapi/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `apiKey=${config.apiKey}&fileType=input`,
    });

    if (uploadResponse.ok) {
      const uploadResult = await uploadResponse.json();
      if (uploadResult.msg === 'success') {
        const imageNode = nodeInfoList.find(n => n.fieldType === 'IMAGE');
        if (imageNode) {
          imageNode.fieldValue = uploadResult.data.fileName;
        }
      }
    }
  }

  if (prompt) {
    const promptNode = nodeInfoList.find(n => n.fieldType === 'STRING');
    if (promptNode) {
      promptNode.fieldValue = prompt;
    }
  }

  const submitResponse = await fetch(`${baseUrl}/task/openapi/ai-app/run`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      webappId,
      apiKey: config.apiKey,
      nodeInfoList,
    }),
  });

  if (!submitResponse.ok) {
    throw new Error('提交 RunningHub 任务失败');
  }

  const submitResult = await submitResponse.json();

  if (submitResult.code !== 0) {
    throw new Error(submitResult.msg || 'RunningHub 任务提交失败');
  }

  const taskId = submitResult.data.taskId;
  const maxAttempts = 120;
  const interval = 5000;

  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(r => setTimeout(r, interval));

    const statusResponse = await fetch(`${baseUrl}/task/openapi/outputs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ apiKey: config.apiKey, taskId }),
    });

    const result = await statusResponse.json();

    if (result.code === 0 && result.data?.[0]?.fileUrl) {
      return result.data[0].fileUrl;
    }

    if (result.code === 805) {
      throw new Error(result.data?.failedReason || 'RunningHub 任务失败');
    }
  }

  throw new Error('RunningHub 任务超时');
}

/**
 * 使用Gemini API生成内容
 */
async function generateWithGemini(config, prompt, imageBase64 = null) {
  const genAI = new GoogleGenerativeAI(config.apiKey);
  const model = genAI.getGenerativeModel({ model: config.model });

  let result;

  if (imageBase64) {
    const imageData = {
      inlineData: {
        data: imageBase64,
        mimeType: 'image/png',
      },
    };
    result = await model.generateContent([prompt, imageData]);
  } else {
    result = await model.generateContent(prompt);
  }

  const response = await result.response;
  return response.text();
}

/**
 * 生成提示词
 */
async function generatePrompt(params) {
  const {
    userId,
    userPrompt,
    imageBase64,
    systemInstruction,
    temperature = 0.7,
  } = params;

  // 检查用户配额
  if (userId) {
    await authService.resetDailyQuota(userId);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user.usedToday >= user.dailyLimit) {
      throw new Error('今日配额已用完');
    }
    if (user.coins < 1) {
      throw new Error('金币不足');
    }
  }

  const config = await getAvailableApiConfig();

  if (!config) {
    throw new Error('No available API configuration');
  }

  try {
    let result;

    switch (config.type) {
      case 'T8_CHAT':
        result = await generateWithT8Chat(config, { prompt: userPrompt, imageBase64 });
        break;
      case 'GEMINI':
        result = await generateWithGemini(config, userPrompt, imageBase64);
        break;
      case 'OPENAI':
      case 'CLAUDE':
      case 'CUSTOM':
        result = await generateWithGemini(config, userPrompt, imageBase64);
        break;
      default:
        throw new Error(`Unsupported API type: ${config.type}`);
    }

    await recordApiUsage(config.id, true);

    // 扣除配额
    if (userId) {
      await authService.consumeQuota(userId, 1);
    }

    return {
      success: true,
      result,
      config: {
        id: config.id,
        name: config.name,
        type: config.type,
        model: config.model,
      },
    };
  } catch (error) {
    await recordApiUsage(config.id, false, error.message);
    throw error;
  }
}

/**
 * 生成图片
 */
async function generateImage(params) {
  const {
    userId,
    prompt,
    imageBase64,
    aspectRatio = '1:1',
    imageSize,
    temperature = 0.7,
  } = params;

  // 检查用户配额
  if (userId) {
    await authService.resetDailyQuota(userId);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user.usedToday >= user.dailyLimit) {
      throw new Error('今日配额已用完');
    }
    if (user.coins < 1) {
      throw new Error('金币不足');
    }
  }

  const config = await getAvailableApiConfig('T8_IMAGE');

  if (!config) {
    throw new Error('No available API configuration');
  }

  try {
    let imageUrl;

    switch (config.type) {
      case 'T8_IMAGE':
        imageUrl = await generateWithT8Image(config, { prompt, imageBase64, aspectRatio, imageSize });
        break;
      case 'GEMINI':
        const geminiResult = await generateWithGemini(config, prompt, imageBase64);
        const geminiParts = geminiResult.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (geminiParts) {
          imageUrl = `data:${geminiParts.inlineData.mimeType};base64,${geminiParts.inlineData.data}`;
        } else {
          throw new Error('No image generated');
        }
        break;
      default:
        throw new Error(`Image generation not supported for type: ${config.type}`);
    }

    await recordApiUsage(config.id, true);

    // 扣除配额
    if (userId) {
      await authService.consumeQuota(userId, 1);
    }

    return {
      success: true,
      imageUrl,
      config: {
        id: config.id,
        name: config.name,
        type: config.type,
        model: config.model,
      },
    };
  } catch (error) {
    await recordApiUsage(config.id, false, error.message);
    throw error;
  }
}

/**
 * 生成视频
 */
async function generateVideo(params) {
  const { prompt, aspectRatio, duration, fps } = params;

  const config = await getAvailableApiConfig();

  if (!config) {
    throw new Error('No available API configuration');
  }

  try {
    let videoUrl;

    switch (config.type) {
      case 'T8_VIDEO':
        videoUrl = await generateWithT8Video(config, { prompt, aspectRatio, duration, fps });
        break;
      case 'RUNNINGHUB':
        videoUrl = await generateWithRunningHub(config, { prompt, aspectRatio });
        break;
      default:
        throw new Error(`Video generation not supported for type: ${config.type}`);
    }

    await recordApiUsage(config.id, true);

    return {
      success: true,
      videoUrl,
      config: {
        id: config.id,
        name: config.name,
        type: config.type,
        model: config.model,
      },
    };
  } catch (error) {
    await recordApiUsage(config.id, false, error.message);
    throw error;
  }
}

/**
 * 获取API使用统计
 */
async function getApiUsageStats(configId, days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const stats = await prisma.apiUsage.groupBy({
    by: ['success'],
    where: {
      configId,
      createdAt: { gte: startDate },
    },
    _count: { id: true },
  });

  const total = stats.reduce((sum, s) => sum + s._count.id, 0);
  const successful = stats.find(s => s.success)?._count.id || 0;

  return {
    total,
    successful,
    failed: total - successful,
    successRate: total > 0 ? (successful / total * 100).toFixed(2) : 0,
  };
}

module.exports = {
  generatePrompt,
  generateImage,
  generateVideo,
  getApiUsageStats,
  getAvailableApiConfig,
};
