/**
 * 初始化服务
 * 首次启动时创建默认数据
 */

const bcrypt = require('bcryptjs');

/**
 * 初始化默认数据
 */
async function initializeDefaultData() {
  console.log('🔄 初始化默认数据...');

  try {
    // 检查是否已有管理员账号
    const adminExists = await prisma.user.findFirst({
      where: { role: 'ADMIN' },
    });

    if (!adminExists) {
      console.log('👤 创建默认管理员账号...');

      const adminPassword = await bcrypt.hash(
        process.env.ADMIN_PASSWORD || 'admin123',
        10
      );

      await prisma.user.create({
        data: {
          username: process.env.ADMIN_USERNAME || 'admin',
          password: adminPassword,
          email: process.env.ADMIN_EMAIL || 'admin@flowcanvas.com',
          role: 'ADMIN',
        },
      });

      console.log('✅ 管理员账号创建成功');
      console.log(`   用户名: ${process.env.ADMIN_USERNAME || 'admin'}`);
      console.log(`   密码: ${process.env.ADMIN_PASSWORD || 'admin123'}`);
    }

    // 检查是否已有默认API配置
    const defaultApiExists = await prisma.apiConfig.findFirst({
      where: { isDefault: true },
    });

    if (!defaultApiExists && process.env.DEFAULT_AI_API_KEY) {
      console.log('🔧 创建默认AI API配置...');

      await prisma.apiConfig.create({
        data: {
          name: 'Default Gemini',
          type: 'GEMINI',
          baseUrl: 'https://generativelanguage.googleapis.com',
          apiKey: process.env.DEFAULT_AI_API_KEY,
          model: process.env.DEFAULT_AI_MODEL || 'gemini-2.0-flash-exp',
          isActive: true,
          isDefault: true,
          priority: 1,
          config: {
            apiVersion: 'v1beta',
          },
        },
      });

      console.log('✅ 默认API配置创建成功');
    }

    // 初始化系统设置
    const settings = [
      { key: 'site_name', value: JSON.stringify('FlowCanvas') },
      { key: 'allow_registration', value: JSON.stringify(false) },
      { key: 'default_theme', value: JSON.stringify('dark') },
    ];

    for (const setting of settings) {
      await prisma.systemSetting.upsert({
        where: { key: setting.key },
        update: {},
        create: setting,
      });
    }

    console.log('✅ 系统设置初始化完成');
    console.log('='.repeat(60));
  } catch (error) {
    console.error('❌ 初始化默认数据失败:', error);
    throw error;
  }
}

module.exports = {
  initializeDefaultData,
};
