# neutralino-installer

跨平台桌面应用打包工具，一键打包 Neutralino 项目为 macOS/Windows/Linux 安装包。

[![npm version](https://img.shields.io/npm/v/neutralino-installer.svg)](https://www.npmjs.com/package/neutralino-installer)
[![npm downloads](https://img.shields.io/npm/dm/neutralino-installer)](https://www.npmjs.com/package/neutralino-installer)
[![license](https://img.shields.io/npm/l/neutralino-installer)](LICENSE)

## 特性

- 零配置，运行即打包
- 自动检测并安装所需工具（Wine、Inno Setup、ImageMagick）
- 输出 `.dmg` / `.exe` / `.AppImage` 完整安装包
- 支持完全自定义安装包样式

## 输出格式

```
dist/packages/
├── AppName.dmg              ← macOS 安装包
├── AppName Setup.exe        ← Windows 安装程序
├── AppName Setup.zip        ← Windows 便携版（fallback）
├── AppName.AppImage         ← Linux 安装包
└── AppName-linux-x64.tar.gz ← Linux 便携版（fallback）
```

## 安装

```bash
npm install -g neutralino-installer
```

## 使用

在 Neutralino 项目根目录运行：

```bash
neu-installer          # 打包所有平台
neu-installer clean    # 清理输出目录
neu-installer --help
```

也可以作为项目脚本：

```json
{
  "scripts": {
    "pack": "neu-installer",
    "pack:clean": "neu-installer clean"
  }
}
```

或作为库调用：

```js
import { build, buildMac, buildWin, buildLinux, getConfig } from 'neutralino-installer';

const cfg = getConfig();
build();
buildMac();
```

## 前提条件

- Node.js 18+
- 已通过 `npx neu build` 生成 Neutralino 二进制文件

## 配置

从 `neutralino.config.json` 自动读取应用名称、版本、ID：

```json
{
  "applicationId": "com.example.myapp",
  "version": "1.0.0",
  "cli": {
    "binaryName": "MyApp"
  }
}
```

### 自定义安装包样式

在项目中创建 `packager/lib/platform-config.js`（可复制 `platform-config.example.js`）：

```js
export const platformConfig = {
  macos: {
    dmg: {
      window: { width: 600, height: 450 },
      background: {
        color: '#f8f8f8',
        title: { text: 'MyApp', fontSize: 32, color: '#1a1a1a', yOffset: 80 },
        subtitle: { text: 'Drag to Applications', fontSize: 14, yOffset: 120 },
        arrow: { color: '#cccccc', strokeWidth: 3, startY: 220, startX: 260, endX: 320 }
      },
      icons: {
        size: 120,
        appPosition: { x: 150, y: 220 },
        applicationsPosition: { x: 450, y: 220 }
      },
      finder: {
        windowBounds: { x: 100, y: 100, width: 600, height: 450 },
        toolbarVisible: false,
        statusbarVisible: false,
        showsItemInfo: false
      }
    }
  },
  windows: {
    installer: {
      title: 'MyApp',
      setupTitle: 'Setup',
      appPublisher: 'Your Name',
      appCopyright: '© 2024',
      defaultDirName: '{autopf}\\{#MyAppName}'
    }
  },
  linux: {
    appImage: {
      title: 'MyApp',
      category: 'Utility',   // AudioVideo Audio Video Development Education Game Graphics Network Office Settings System Utility
      description: ''
    }
  }
};
```

### 自定义图标和背景图

在项目根目录创建 `buildAssets/` 目录：

```
buildAssets/
├── appIcon.png          ← 应用图标（macOS .app bundle、Linux AppImage）
└── dmg-background.png  ← macOS DMG 背景图（优先于自动生成）
```

---

## macOS

**依赖：** `hdiutil`（系统自带），**必须在 macOS 上运行**。

打包流程：
1. 构建 `.app` bundle（`Contents/MacOS/`、`Info.plist`、图标、`resources.neu`）
2. 用 `hdiutil` 创建可读写 DMG，配置 Finder 窗口
3. 压缩为最终 `.dmg`

**常见问题：**

Q: `macOS binary not found`？  
A: 先运行 `npx neu build`，确认 `dist/<appName>/<appName>-mac_arm64` 存在。

Q: Finder 窗口配置失败？  
A: AppleScript 失败不影响 DMG 生成，只是窗口使用默认布局。

Q: 需要同时支持 Intel？  
A: 在 `neutralino.config.json` 中额外配置 `mac_x64` 构建目标。

---

## Windows

**依赖：** Inno Setup（自动安装）；在 macOS/Linux 上还需要 Wine。

| 当前系统 | 行为 |
|----------|------|
| Windows | 直接调用 ISCC.exe 编译 |
| macOS | 通过 Homebrew 自动安装 Wine，再运行 Inno Setup |
| Linux | 需手动安装 Wine |

首次运行会自动下载安装 Inno Setup 到 `dist/packages/.tools/iscc/`，后续复用。

Wine 自动安装失败时降级输出 `.zip` 便携版。

**手动安装 Wine（macOS）：**

```bash
brew install --cask wine-stable
```

**手动安装 Wine（Linux）：**

```bash
# Ubuntu/Debian
sudo apt install wine64
# Fedora
sudo dnf install wine
# Arch
sudo pacman -S wine
```

**Apple Silicon 需要 Rosetta 2：**

```bash
softwareupdate --install-rosetta --agree-to-license
```

**常见问题：**

Q: Inno Setup 下载失败？  
A: 手动下载放到 `dist/packages/.tools/innosetup.exe`，再运行打包。

Q: 不想安装 Wine？  
A: ZIP 便携版解压后可直接使用，无需安装程序。

---

## Linux

| 当前系统 | 行为 |
|----------|------|
| Linux | 自动下载 `appimagetool`，直接生成 `.AppImage` |
| macOS | 通过 Docker 构建；Docker 不可用时降级为 `.tar.gz` |
| Windows | 降级为 `.tar.gz` |

`appimagetool` 自动下载到 `dist/packages/.tools/appimagetool`，约 800KB。

**AppDir 结构：**

```
AppName.AppDir/
├── AppRun
├── AppName.desktop
├── AppName.png
└── usr/
    ├── bin/AppName
    └── share/AppName/
        ├── resources.neu
        └── extensions/
```

**手动将 tar.gz 转换为 AppImage（在 Linux 上）：**

```bash
tar xzf AppName-linux-x64.tar.gz
ARCH=x86_64 appimagetool AppName.AppDir AppName.AppImage
```

**运行 AppImage：**

```bash
chmod +x AppName.AppImage
./AppName.AppImage
```

**常见问题：**

Q: `appimagetool` 下载失败？  
A: 手动下载后放到 `dist/packages/.tools/appimagetool` 并赋予执行权限：
```bash
chmod +x dist/packages/.tools/appimagetool
```

---

## 自动安装工具汇总

| 工具 | macOS | Windows | Linux | 用途 |
|------|-------|---------|-------|------|
| Wine | 自动（brew） | 不需要 | 手动 | 运行 Windows 程序 |
| Inno Setup | 自动 | 自动 | 自动 | 生成 .exe 安装包 |
| ImageMagick | 自动（brew） | 手动 | 自动（apt） | 生成 DMG 背景图 |
| appimagetool | Docker | — | 自动下载 | 生成 AppImage |

---

## 许可证

MIT — 详见 [LICENSE](LICENSE)

## 致谢

- [Neutralino.js](https://neutralino.js.org/)
- [Inno Setup](https://jrsoftware.org/isdl.php)
- [Wine](https://www.winehq.org/)
- [ImageMagick](https://imagemagick.org/)
