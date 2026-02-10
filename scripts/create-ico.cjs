const fs = require('fs');
const path = require('path');

// 使用 png-to-ico 包
const pngToIco = require('png-to-ico');

const inputPath = path.join(__dirname, '..', 'resources', 'icon.png');
const outputPath = path.join(__dirname, '..', 'resources', 'icon.ico');

pngToIco(inputPath)
  .then(buf => {
    fs.writeFileSync(outputPath, buf);
    console.log('ICO file created successfully:', outputPath);
  })
  .catch(err => {
    console.error('Error creating ICO:', err);
    process.exit(1);
  });
