/**
 * 文件上传/下载路由
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 确保上传目录存在
const uploadDirs = {
  input: path.join(__dirname, '../../uploads/input'),
  output: path.join(__dirname, '../../uploads/output'),
  thumbnails: path.join(__dirname, '../../uploads/thumbnails'),
};

Object.values(uploadDirs).forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// 配置multer存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirs.input);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

// 文件过滤器
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only images are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
});

/**
 * POST /api/files/upload
 * 上传文件
 */
router.post('/upload', authenticateToken, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    const fileUrl = `/uploads/input/${req.file.filename}`;

    res.json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        url: fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/files/delete
 * 删除文件
 */
router.post('/delete', authenticateToken, async (req, res, next) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: 'File URL is required',
      });
    }

    // 从URL中提取文件路径
    const filePath = path.join(__dirname, '../..', url);

    // 安全检查：确保文件在uploads目录内
    const resolvedPath = path.resolve(filePath);
    const uploadsDir = path.resolve(path.join(__dirname, '../../uploads'));

    if (!resolvedPath.startsWith(uploadsDir)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid file path',
      });
    }

    // 删除文件
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({
      success: true,
      message: 'File deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/files/thumbnail/:filename
 * 获取缩略图（如果不存在则生成）
 */
router.get('/thumbnail/:filename', async (req, res, next) => {
  try {
    const { filename } = req.params;
    const originalPath = path.join(uploadDirs.output, filename);
    const thumbnailPath = path.join(uploadDirs.thumbnails, filename);

    // 如果缩略图已存在，直接返回
    if (fs.existsSync(thumbnailPath)) {
      return res.sendFile(thumbnailPath);
    }

    // 如果原图不存在，返回404
    if (!fs.existsSync(originalPath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found',
      });
    }

    // 生成缩略图
    const sharp = require('sharp');
    await sharp(originalPath)
      .resize(300, 300, { fit: 'cover' })
      .toFile(thumbnailPath);

    res.sendFile(thumbnailPath);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
