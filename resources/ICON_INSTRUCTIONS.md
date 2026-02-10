# 图标更新说明

## 用户提供了新的图标

用户提供了一个新的 X 形 logo 图标（黑白配色）。

## 需要手动操作

由于技术限制，我无法直接保存用户上传的图片。请手动完成以下步骤：

### 步骤 1: 保存图标文件

1. 右键点击聊天中的图标图片
2. 选择"另存为"或"保存图片"
3. 保存到以下位置：
   - `d:\githup\Penguin-Magic\resources\icon.png`
   - 建议尺寸：256x256 或 512x512 像素

### 步骤 2: 生成 ICO 文件

保存后，运行以下命令生成 Windows 专用的 ICO 文件：

```powershell
cd d:\githup\Penguin-Magic

# 使用 PowerShell 生成 ICO
$pngPath = "resources\icon.png"
$icoPath = "resources\icon.ico"

# 读取 PNG 文件
$pngBytes = [System.IO.File]::ReadAllBytes($pngPath)

# 创建 ICO 文件头 (6 bytes)
$icoHeader = [byte[]]::new(6)
$icoHeader[2] = 1  # Type: ICO
$icoHeader[4] = 1  # Count: 1 image

# 创建 ICONDIRENTRY (16 bytes)
$iconEntry = [byte[]]::new(16)
$iconEntry[0] = 0   # Width (0 = 256)
$iconEntry[1] = 0   # Height (0 = 256)
$iconEntry[2] = 0   # Colors
$iconEntry[3] = 0   # Reserved
$iconEntry[4] = 1   # Color planes
$iconEntry[5] = 0
$iconEntry[6] = 32  # Bits per pixel
$iconEntry[7] = 0

# 计算 PNG 数据大小
$pngSize = $pngBytes.Length
$iconEntry[8] = $pngSize -band 0xFF
$iconEntry[9] = ($pngSize -shr 8) -band 0xFF
$iconEntry[10] = ($pngSize -shr 16) -band 0xFF
$iconEntry[11] = ($pngSize -shr 24) -band 0xFF

# 偏移量 = 22
$iconEntry[12] = 22
$iconEntry[13] = 0
$iconEntry[14] = 0
$iconEntry[15] = 0

# 组合 ICO 文件
$icoData = $icoHeader + $iconEntry + $pngBytes

# 写入文件
[System.IO.File]::WriteAllBytes($icoPath, $icoData)

Write-Host "✅ ICO 文件已生成: $icoPath"
```

### 步骤 3: 重新打包

图标更新后，重新打包客户端和后端：

```powershell
# 清理旧的打包文件
Remove-Item -Path "release" -Recurse -Force -ErrorAction SilentlyContinue

# 重新打包客户端
npm run package

# 打包后端安装程序
cd backend-cloud
.\build-installer.bat
```

## 图标规格建议

- **格式**: PNG (源文件) + ICO (Windows)
- **尺寸**: 256x256 或 512x512 像素
- **背景**: 透明或纯色
- **颜色**: 当前为黑白配色，适合深色和浅色主题

## 更新日期

2026-02-10 - 用户提供新图标
