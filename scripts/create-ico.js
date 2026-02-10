const fs = require('fs');
const path = require('path');
const PNG = require('pngjs').PNG;
const ICO = require('icojs');

const inputPath = path.join(__dirname, '..', 'resources', 'icon.png');
const outputPath = path.join(__dirname, '..', 'resources', 'icon.ico');

// 读取 PNG 文件
const pngBuffer = fs.readFileSync(inputPath);
const png = PNG.sync.read(pngBuffer);

// 创建 ICO 文件（使用 256x256 尺寸）
const icoBuffer = ICO.encode([{
  width: png.width,
  height: png.height,
  bpp: 32,
  data: png.data
}]);

fs.writeFileSync(outputPath, icoBuffer);
console.log('ICO file created successfully:', outputPath);
