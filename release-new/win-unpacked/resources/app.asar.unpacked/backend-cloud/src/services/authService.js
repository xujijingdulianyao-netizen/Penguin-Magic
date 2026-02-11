/**
 * 用户认证服务
 * 处理用户注册、登录、令牌验证
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const TOKEN_EXPIRY = '7d';

/**
 * 密码加密
 */
async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

/**
 * 验证密码
 */
async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * 生成 JWT 令牌
 */
function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY }
  );
}

/**
 * 验证 JWT 令牌
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * 注册新用户
 */
async function register(username, email, password) {
  // 检查用户名是否已存在
  const existingUser = await global.prisma.user.findFirst({
    where: {
      OR: [
        { username },
        email ? { email } : { id: { not: '' } },
      ],
    },
  });

  if (existingUser) {
    throw new Error('用户名或邮箱已被注册');
  }

  // 加密密码
  const hashedPassword = await hashPassword(password);

  // 创建用户
  const user = await global.prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      role: 'USER',
      coins: 100, // 默认 100 金币
      dailyLimit: 50,
      usedToday: 0,
      lastResetDate: new Date(),
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      coins: true,
      dailyLimit: true,
      usedToday: true,
      createdAt: true,
    },
  });

  // 生成令牌
  const token = generateToken(user);

  return {
    user,
    token,
  };
}

/**
 * 用户登录
 */
async function login(username, password) {
  // 查找用户
  const user = await global.prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    throw new Error('用户名或密码错误');
  }

  // 验证密码
  const isValid = await verifyPassword(password, user.password);
  if (!isValid) {
    throw new Error('用户名或密码错误');
  }

  // 检查是否需要重置每日配额
  await resetDailyQuota(user.id);

  // 生成令牌
  const token = generateToken(user);

  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      coins: user.coins,
      dailyLimit: user.dailyLimit,
      usedToday: user.usedToday,
    },
    token,
  };
}

/**
 * 获取用户信息
 */
async function getUserById(userId) {
  const user = await global.prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      avatar: true,
      coins: true,
      dailyLimit: true,
      usedToday: true,
      lastResetDate: true,
      createdAt: true,
      _count: {
        select: {
          creativeIdeas: true,
          history: true,
          apiUsages: true,
        },
      },
    },
  });

  if (!user) {
    throw new Error('用户不存在');
  }

  return user;
}

/**
 * 检查并重置每日配额
 */
async function resetDailyQuota(userId) {
  const user = await global.prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 如果上次重置日期不是今天，重置配额
  if (!user.lastResetDate || new Date(user.lastResetDate) < today) {
    await global.prisma.user.update({
      where: { id: userId },
      data: {
        usedToday: 0,
        lastResetDate: today,
      },
    });
  }
}

/**
 * 消耗配额
 */
async function consumeQuota(userId, amount = 1) {
  await resetDailyQuota(userId);

  const user = await global.prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('用户不存在');
  }

  // 检查金币是否足够
  if (user.coins < amount) {
    throw new Error('金币不足，请充值');
  }

  // 检查每日配额
  if (user.usedToday >= user.dailyLimit) {
    throw new Error('今日配额已用完，请明天再试');
  }

  // 扣除金币和配额
  await global.prisma.user.update({
    where: { id: userId },
    data: {
      coins: user.coins - amount,
      usedToday: user.usedToday + amount,
    },
  });

  return true;
}

/**
 * 充值金币（管理员）
 */
async function addCoins(userId, amount) {
  const user = await global.prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('用户不存在');
  }

  await global.prisma.user.update({
    where: { id: userId },
    data: {
      coins: user.coins + amount,
    },
  });

  return { newBalance: user.coins + amount };
}

/**
 * 获取用户使用统计
 */
async function getUserStats(userId, days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const [usageStats, recentHistory, quotaInfo] = await Promise.all([
    // API 使用统计
    global.prisma.apiUsage.groupBy({
      by: ['createdAt'],
      where: {
        userId,
        createdAt: { gte: startDate },
      },
      _count: { id: true },
    }),

    // 最近生成记录
    global.prisma.generationHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        imageUrl: true,
        prompt: true,
        model: true,
        createdAt: true,
      },
    }),

    // 配额信息
    global.prisma.user.findUnique({
      where: { id: userId },
      select: {
        coins: true,
        dailyLimit: true,
        usedToday: true,
        lastResetDate: true,
      },
    }),
  ]);

  // 计算每日使用量
  const dailyUsage = {};
  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);
    dailyUsage[date.toISOString().split('T')[0]] = 0;
  }

  usageStats.forEach((usage) => {
    const dateKey = new Date(usage.createdAt).toISOString().split('T')[0];
    if (dailyUsage[dateKey] !== undefined) {
      dailyUsage[dateKey] += usage._count.id;
    }
  });

  return {
    dailyUsage,
    recentHistory,
    quota: quotaInfo,
    totalUsage: usageStats.reduce((sum, u) => sum + u._count.id, 0),
  };
}

module.exports = {
  register,
  login,
  getUserById,
  verifyToken,
  resetDailyQuota,
  consumeQuota,
  addCoins,
  getUserStats,
  hashPassword,
  verifyPassword,
};
