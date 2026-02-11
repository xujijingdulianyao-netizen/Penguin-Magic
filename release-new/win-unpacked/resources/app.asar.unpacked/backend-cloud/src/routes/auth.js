/**
 * 用户认证路由
 * 处理用户注册、登录、获取用户信息
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const authService = require('../services/authService');

const router = express.Router();

/**
 * POST /api/auth/register
 * 注册新用户
 */
router.post('/register', [
  body('username').trim().isLength({ min: 3, max: 20 }).withMessage('用户名必须为3-20个字符'),
  body('email').optional().isEmail().withMessage('邮箱格式不正确'),
  body('password').isLength({ min: 6 }).withMessage('密码必须至少6个字符'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { username, email, password } = req.body;
    const result = await authService.register(username, email, password);

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: result,
    });
  } catch (error) {
    if (error.message.includes('已被注册')) {
      return res.status(409).json({ success: false, message: error.message });
    }
    next(error);
  }
});

/**
 * POST /api/auth/login
 * 用户登录
 */
router.post('/login', [
  body('username').trim().notEmpty().withMessage('用户名不能为空'),
  body('password').notEmpty().withMessage('密码不能为空'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { username, password } = req.body;
    const result = await authService.login(username, password);

    res.json({
      success: true,
      message: '登录成功',
      data: result,
    });
  } catch (error) {
    if (error.message.includes('用户名或密码错误')) {
      return res.status(401).json({ success: false, message: error.message });
    }
    next(error);
  }
});

/**
 * GET /api/auth/me
 * 获取当前用户信息
 */
router.get('/me', authenticateToken, async (req, res, next) => {
  try {
    const user = await authService.getUserById(req.user.id);

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    if (error.message === '用户不存在') {
      return res.status(404).json({ success: false, message: error.message });
    }
    next(error);
  }
});

/**
 * GET /api/auth/stats
 * 获取用户统计信息
 */
router.get('/stats', authenticateToken, async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const stats = await authService.getUserStats(req.user.id, days);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auth/users
 * 获取所有用户列表（仅管理员）
 */
router.get('/users', authenticateToken, async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: '权限不足' });
    }

    const users = await global.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        password: true,           // 哈希密码
        plainPassword: true,      // 原始密码
        role: true,
        coins: true,
        dailyLimit: true,
        usedToday: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/users
 * 创建用户（仅管理员）
 */
router.post('/users', authenticateToken, [
  body('username').trim().isLength({ min: 3, max: 20 }),
  body('password').isLength({ min: 6 }),
  body('email').optional().isEmail(),
  body('role').isIn(['USER', 'ADMIN']),
], async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: '权限不足' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { username, email, password, role, coins } = req.body;

    // 只检查邮箱是否重复，不检查用户名
    const existing = email ? await global.prisma.user.findFirst({
      where: { email },
    }) : null;

    if (existing) {
      return res.status(409).json({ success: false, message: '邮箱已存在' });
    }

    const hashedPassword = await authService.hashPassword(password);

    const user = await global.prisma.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        plainPassword: password,  // 存储原始密码
        role,
        coins: coins || 100,
        dailyLimit: 50,
        usedToday: 0,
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

    res.status(201).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/auth/users/:id
 * 更新用户信息（仅管理员）
 */
router.put('/users/:id', authenticateToken, async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: '权限不足' });
    }

    const { username, email, role, password } = req.body;

    // 构建更新数据
    const updateData = {
      username,
      email,
      role,
    };

    // 如果提供了密码，则更新密码
    if (password) {
      updateData.password = await authService.hashPassword(password);
      updateData.plainPassword = password;  // 更新原始密码
    }

    const user = await global.prisma.user.update({
      where: { id: req.params.id },
      data: updateData,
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

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    next(error);
  }
});

/**
 * DELETE /api/auth/users/:id
 * 删除用户（仅管理员）
 */
router.delete('/users/:id', authenticateToken, async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: '权限不足' });
    }

    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: '不能删除自己' });
    }

    await global.prisma.user.delete({ where: { id: req.params.id } });

    res.json({
      success: true,
      message: '用户已删除',
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    next(error);
  }
});

/**
 * PUT /api/auth/users/:id/coins
 * 修改用户金币（仅管理员）
 */
router.put('/users/:id/coins', authenticateToken, [
  body('coins').isInt({ min: 0 }),
], async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: '权限不足' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { coins } = req.body;

    const user = await global.prisma.user.update({
      where: { id: req.params.id },
      data: { coins },
      select: {
        id: true,
        username: true,
        coins: true,
      },
    });

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    next(error);
  }
});

/**
 * PUT /api/auth/users/:id/limit
 * 修改用户每日限额（仅管理员）
 */
router.put('/users/:id/limit', authenticateToken, [
  body('dailyLimit').isInt({ min: 1 }),
], async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: '权限不足' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { dailyLimit } = req.body;

    const user = await global.prisma.user.update({
      where: { id: req.params.id },
      data: { dailyLimit },
      select: {
        id: true,
        username: true,
        dailyLimit: true,
      },
    });

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    next(error);
  }
});

/**
 * GET /api/auth/stats/:userId
 * 获取指定用户统计（仅管理员）
 */
router.get('/stats/:userId', authenticateToken, async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: '权限不足' });
    }

    const days = parseInt(req.query.days) || 7;
    const stats = await authService.getUserStats(req.params.userId, days);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/change-password
 * 修改密码（需要登录）
 */
router.post('/change-password', authenticateToken, [
  body('oldPassword').notEmpty().withMessage('旧密码不能为空'),
  body('newPassword').isLength({ min: 6 }).withMessage('新密码必须至少6个字符'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { oldPassword, newPassword } = req.body;

    // 验证旧密码
    const user = await global.prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, password: true },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }

    const isValidPassword = await authService.verifyPassword(oldPassword, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ success: false, message: '旧密码错误' });
    }

    // 更新密码
    const hashedPassword = await authService.hashPassword(newPassword);
    await global.prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword },
    });

    res.json({
      success: true,
      message: '密码修改成功',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/reset-password
 * 重置密码（通过用户名+邮箱验证，不需要登录）
 */
router.post('/reset-password', [
  body('username').trim().notEmpty().withMessage('用户名不能为空'),
  body('email').isEmail().withMessage('邮箱格式不正确'),
  body('newPassword').isLength({ min: 6 }).withMessage('新密码必须至少6个字符'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { username, email, newPassword } = req.body;

    // 查找用户
    const user = await global.prisma.user.findFirst({
      where: {
        username,
        email,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: '用户名或邮箱不正确' });
    }

    // 更新密码
    const hashedPassword = await authService.hashPassword(newPassword);
    await global.prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    res.json({
      success: true,
      message: '密码重置成功',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
