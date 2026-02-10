/**
 * 请求日志中间件
 */

/**
 * 简单的请求日志
 */
function requestLogger(req, res, next) {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const path = req.path;

  // 记录请求开始
  console.log(`[${timestamp}] ${method} ${path}`);

  // 记录响应时间
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const status = res.statusCode;
    console.log(`[${timestamp}] ${method} ${path} - ${status} (${duration}ms)`);
  });

  next();
}

module.exports = {
  requestLogger,
};
