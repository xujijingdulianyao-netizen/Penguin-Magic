/**
 * 软件更新路由
 * 支持局域网内的版本管理和分发
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 更新包存放目录
const UPDATES_DIR = path.join(process.cwd(), 'public', 'updates');

// 确保更新目录存在
if (!fs.existsSync(UPDATES_DIR)) {
  fs.mkdirSync(UPDATES_DIR, { recursive: true });
}

/**
 * GET /api/update/version
 * 获取最新版本信息
 */
router.get('/version', async (req, res) => {
  try {
    // 读取版本信息文件
    const versionFile = path.join(UPDATES_DIR, 'version.json');
    
    if (!fs.existsSync(versionFile)) {
      return res.json({
        success: true,
        data: {
          version: '1.0.0',
          updateAvailable: false,
          message: '暂无更新'
        }
      });
    }

    const versionInfo = JSON.parse(fs.readFileSync(versionFile, 'utf-8'));
    
    res.json({
      success: true,
      data: {
        version: versionInfo.version,
        updateAvailable: true,
        releaseNotes: versionInfo.releaseNotes || '',
        releaseDate: versionInfo.releaseDate,
        downloadUrl: `/api/update/download`,
        forceUpdate: versionInfo.forceUpdate || false
      }
    });
  } catch (error) {
    console.error('获取版本信息失败:', error);
    res.status(500).json({
      success: false,
      error: '获取版本信息失败'
    });
  }
});

/**
 * GET /api/update/check/:currentVersion
 * 检查是否有更新
 */
router.get('/check/:currentVersion', async (req, res) => {
  try {
    const { currentVersion } = req.params;
    const versionFile = path.join(UPDATES_DIR, 'version.json');
    
    if (!fs.existsSync(versionFile)) {
      return res.json({
        success: true,
        data: {
          updateAvailable: false,
          currentVersion,
          message: '暂无更新'
        }
      });
    }

    const versionInfo = JSON.parse(fs.readFileSync(versionFile, 'utf-8'));
    const latestVersion = versionInfo.version;
    
    // 版本号比较
    const hasUpdate = compareVersions(latestVersion, currentVersion) > 0;
    
    res.json({
      success: true,
      data: {
        updateAvailable: hasUpdate,
        currentVersion,
        latestVersion,
        releaseNotes: hasUpdate ? versionInfo.releaseNotes : '',
        releaseDate: versionInfo.releaseDate,
        downloadUrl: hasUpdate ? `/api/update/download` : null,
        forceUpdate: versionInfo.forceUpdate || false
      }
    });
  } catch (error) {
    console.error('检查更新失败:', error);
    res.status(500).json({
      success: false,
      error: '检查更新失败'
    });
  }
});

/**
 * GET /api/update/download
 * 下载最新版本安装包
 */
router.get('/download', async (req, res) => {
  try {
    const versionFile = path.join(UPDATES_DIR, 'version.json');
    
    if (!fs.existsSync(versionFile)) {
      return res.status(404).json({
        success: false,
        error: '更新包不存在'
      });
    }

    const versionInfo = JSON.parse(fs.readFileSync(versionFile, 'utf-8'));
    const installerPath = path.join(UPDATES_DIR, versionInfo.filename);
    
    if (!fs.existsSync(installerPath)) {
      return res.status(404).json({
        success: false,
        error: '安装包文件不存在'
      });
    }

    // 获取文件信息
    const stat = fs.statSync(installerPath);
    
    // 设置响应头
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${versionInfo.filename}"`);
    
    // 流式传输文件
    const fileStream = fs.createReadStream(installerPath);
    fileStream.pipe(res);
    
    // 记录下载日志
    console.log(`[Update] 用户下载更新包: ${versionInfo.filename}, IP: ${req.ip}`);
    
  } catch (error) {
    console.error('下载更新包失败:', error);
    res.status(500).json({
      success: false,
      error: '下载更新包失败'
    });
  }
});

/**
 * POST /api/update/upload
 * 管理员上传新版本（仅管理员）
 */
router.post('/upload', authenticateToken, async (req, res) => {
  try {
    // 检查权限
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: '权限不足，仅管理员可上传更新包'
      });
    }

    const { version, releaseNotes, forceUpdate } = req.body;
    
    if (!version) {
      return res.status(400).json({
        success: false,
        error: '版本号不能为空'
      });
    }

    // 这里简化处理，实际应该使用 multer 处理文件上传
    // 暂时假设文件已通过其他方式上传到 UPDATES_DIR
    
    // 更新版本信息
    const versionInfo = {
      version,
      releaseNotes: releaseNotes || '',
      releaseDate: new Date().toISOString(),
      filename: `FlowCanvas-${version}-setup.exe`,
      forceUpdate: forceUpdate || false
    };
    
    fs.writeFileSync(
      path.join(UPDATES_DIR, 'version.json'),
      JSON.stringify(versionInfo, null, 2)
    );
    
    console.log(`[Update] 管理员上传新版本: ${version}`);
    
    res.json({
      success: true,
      message: '版本信息已更新',
      data: versionInfo
    });
  } catch (error) {
    console.error('上传更新包失败:', error);
    res.status(500).json({
      success: false,
      error: '上传更新包失败'
    });
  }
});

/**
 * GET /api/update/list
 * 获取版本历史列表（仅管理员）
 */
router.get('/list', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: '权限不足'
      });
    }

    const versionFile = path.join(UPDATES_DIR, 'version.json');
    
    if (!fs.existsSync(versionFile)) {
      return res.json({
        success: true,
        data: []
      });
    }

    const versionInfo = JSON.parse(fs.readFileSync(versionFile, 'utf-8'));
    
    res.json({
      success: true,
      data: [versionInfo]
    });
  } catch (error) {
    console.error('获取版本列表失败:', error);
    res.status(500).json({
      success: false,
      error: '获取版本列表失败'
    });
  }
});

/**
 * GET /api/update/backend/check/:currentVersion
 * 检查后端是否有更新（用于后端自更新）
 */
router.get('/backend/check/:currentVersion', async (req, res) => {
  try {
    const { currentVersion } = req.params;
    
    // 读取后端版本信息（使用不同的文件名区分前后端）
    const backendVersionFile = path.join(UPDATES_DIR, 'backend-version.json');
    
    if (!fs.existsSync(backendVersionFile)) {
      return res.json({
        success: true,
        data: {
          updateAvailable: false,
          currentVersion,
          message: '暂无后端更新'
        }
      });
    }

    const versionInfo = JSON.parse(fs.readFileSync(backendVersionFile, 'utf-8'));
    const latestVersion = versionInfo.version;
    
    // 版本号比较
    const hasUpdate = compareVersions(latestVersion, currentVersion) > 0;
    
    res.json({
      success: true,
      data: {
        updateAvailable: hasUpdate,
        currentVersion,
        latestVersion,
        releaseNotes: hasUpdate ? versionInfo.releaseNotes : '',
        releaseDate: versionInfo.releaseDate,
        downloadUrl: hasUpdate ? `/api/update/backend/download` : null,
        forceUpdate: versionInfo.forceUpdate || false,
        updateScript: versionInfo.updateScript || null
      }
    });
  } catch (error) {
    console.error('检查后端更新失败:', error);
    res.status(500).json({
      success: false,
      error: '检查后端更新失败'
    });
  }
});

/**
 * GET /api/update/backend/download
 * 下载后端更新包
 */
router.get('/backend/download', async (req, res) => {
  try {
    const backendVersionFile = path.join(UPDATES_DIR, 'backend-version.json');
    
    if (!fs.existsSync(backendVersionFile)) {
      return res.status(404).json({
        success: false,
        error: '后端更新包不存在'
      });
    }

    const versionInfo = JSON.parse(fs.readFileSync(backendVersionFile, 'utf-8'));
    const updatePackagePath = path.join(UPDATES_DIR, versionInfo.filename);
    
    if (!fs.existsSync(updatePackagePath)) {
      return res.status(404).json({
        success: false,
        error: '后端更新包文件不存在'
      });
    }

    // 获取文件信息
    const stat = fs.statSync(updatePackagePath);
    
    // 设置响应头
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${versionInfo.filename}"`);
    
    // 流式传输文件
    const fileStream = fs.createReadStream(updatePackagePath);
    fileStream.pipe(res);
    
    console.log(`[Update] 下载后端更新包: ${versionInfo.filename}, IP: ${req.ip}`);
    
  } catch (error) {
    console.error('下载后端更新包失败:', error);
    res.status(500).json({
      success: false,
      error: '下载后端更新包失败'
    });
  }
});

/**
 * 版本号比较函数
 * @param {string} v1 - 版本1
 * @param {string} v2 - 版本2
 * @returns {number} - 1: v1>v2, 0: v1=v2, -1: v1<v2
 */
function compareVersions(v1, v2) {
  const parts1 = v1.split('.').map(Number);
  const parts2 = v2.split('.').map(Number);
  
  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const part1 = parts1[i] || 0;
    const part2 = parts2[i] || 0;
    
    if (part1 > part2) return 1;
    if (part1 < part2) return -1;
  }
  
  return 0;
}

module.exports = router;
