/**
 * 全局错误处理中间件
 */

const { Prisma } = require('@prisma/client');

function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  // Prisma错误处理
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // 唯一约束冲突
    if (err.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Resource already exists',
        code: 'DUPLICATE_ENTRY',
      });
    }

    // 外键约束失败
    if (err.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message: 'Referenced resource not found',
        code: 'FOREIGN_KEY_CONSTRAINT',
      });
    }

    // 记录不存在
    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
        code: 'NOT_FOUND',
      });
    }
  }

  // 验证错误
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: err.message,
      code: 'VALIDATION_ERROR',
    });
  }

  // JWT错误
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
      code: 'INVALID_TOKEN',
    });
  }

  // 默认错误响应
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  res.status(statusCode).json({
    success: false,
    message,
    code: err.code || 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

module.exports = errorHandler;
