const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function createAdmin() {
  try {
    // 检查是否已存在管理员
    const existingAdmin = await prisma.user.findFirst({
      where: { role: 'ADMIN' }
    });
    
    if (existingAdmin) {
      console.log('[信息] 管理员账号已存在，跳过创建');
      console.log('[信息] 用户名: ' + existingAdmin.username);
      process.exit(0);
    }
    
    // 读取密码配置文件
    const fs = require('fs');
    const path = require('path');
    const configFile = path.join(__dirname, 'admin-config.txt');
    
    let password = 'admin123';
    if (fs.existsSync(configFile)) {
      password = fs.readFileSync(configFile, 'utf8').trim();
      // 删除配置文件
      fs.unlinkSync(configFile);
    }
    
    // 创建管理员
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const admin = await prisma.user.create({
      data: {
        username: 'admin',
        email: 'admin@flowcanvas.com',
        password: hashedPassword,
        plainPassword: password,
        role: 'ADMIN',
        coins: 999999,
        dailyLimit: 999999
      }
    });
    
    console.log('[成功] 管理员账号创建成功！');
    console.log('[信息] 用户名: ' + admin.username);
    console.log('[信息] 密码: ' + password);
    process.exit(0);
  } catch (error) {
    console.error('[错误] 创建管理员失败:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
