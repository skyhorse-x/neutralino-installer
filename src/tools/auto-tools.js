/**
 * 跨平台工具自动安装模块
 * 根据当前系统自动下载和安装所需的打包工具
 */

import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { platform } from 'node:os';

const isWindows = process.platform === 'win32';
const isMacOS = process.platform === 'darwin';
const isLinux = process.platform === 'linux';

/**
 * 检查命令是否存在
 */
function commandExists(cmd) {
  try {
    if (isWindows) {
      execSync(`where ${cmd}`, { stdio: 'pipe' });
    } else {
      execSync(`which ${cmd}`, { stdio: 'pipe' });
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * 下载文件（带重试和进度显示）
 */
function downloadFile(url, outputPath, description = '文件') {
  const maxRetries = 3;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      console.log(`  Downloading ${description}... (${i + 1}/${maxRetries})`);
      
      if (isWindows) {
        // Windows 使用 PowerShell 下载
        execSync(
          `powershell -Command "Invoke-WebRequest -Uri '${url}' -OutFile '${outputPath}'"`,
          { stdio: 'inherit', timeout: 300000 }
        );
      } else {
        // macOS/Linux 使用 curl
        execSync(
          `curl -# -L "${url}" -o "${outputPath}"`,
          { stdio: 'inherit', timeout: 300000 }
        );
      }
      
      if (existsSync(outputPath)) {
        const size = statSync(outputPath).size;
        if (size > 1000) {
          console.log(`  ✓ Downloaded: ${(size / 1024 / 1024).toFixed(2)} MB`);
          return true;
        }
      }
    } catch (e) {
      console.log(`  Retry ${i + 1}/${maxRetries} failed: ${e.message}`);
      if (i < maxRetries - 1) {
        console.log('  Retrying...');
      }
    }
  }
  
  return false;
}

/**
 * 安装 Wine（macOS/Linux）
 */
export function installWine() {
  console.log('🍷 Installing Wine for Windows compatibility...');
  
  if (isMacOS) {
    try {
      console.log('  Installing via Homebrew...');
      execSync('brew install --cask wine-stable', { stdio: 'inherit', timeout: 300000 });
      
      if (commandExists('wine')) {
        console.log('✓ Wine installed successfully');
        return true;
      }
    } catch (e) {
      console.log('  Failed to install Wine:', e.message);
    }
  }
  
  if (isLinux) {
    console.log('  Please install Wine manually:');
    console.log('  - Ubuntu/Debian: sudo apt install wine64');
    console.log('  - Fedora: sudo dnf install wine');
    console.log('  - Arch: sudo pacman -S wine');
    return false;
  }
  
  return false;
}

/**
 * 安装 Inno Setup（跨平台）
 */
export function installInnoSetup(outputDir) {
  console.log('📦 Installing Inno Setup...');
  
  const toolsDir = join(outputDir, '.tools');
  mkdirSync(toolsDir, { recursive: true });
  
  const innoExe = join(toolsDir, 'innosetup.exe');
  const innoInstallDir = join(toolsDir, 'iscc');
  const isccExe = join(innoInstallDir, 'ISCC.exe');
  
  // 如果已经安装，直接返回
  if (existsSync(isccExe)) {
    console.log('✓ Inno Setup already installed');
    return isccExe;
  }
  
  // 下载 Inno Setup
  const downloadUrls = [
    'https://github.com/jrsoftware/issrc/raw/main/Files/is-00006201.exe',
    'https://files.jrsoftware.org/is/6/innosetup-6.2.0.exe',
  ];
  
  let downloaded = false;
  for (const url of downloadUrls) {
    if (downloadFile(url, innoExe, 'Inno Setup')) {
      downloaded = true;
      break;
    }
  }
  
  if (!downloaded) {
    console.log('✗ Failed to download Inno Setup');
    return null;
  }
  
  // 安装 Inno Setup
  console.log('  Installing Inno Setup...');
  try {
    if (isWindows) {
      // Windows 直接安装
      execSync(
        `"${innoExe}" /VERYSILENT /SUPPRESSMSGBOXES /DIR="${innoInstallDir}"`,
        { stdio: 'inherit', timeout: 120000 }
      );
    } else {
      // macOS/Linux 使用 Wine
      if (!commandExists('wine')) {
        console.log('  Initializing Wine environment...');
        try {
          execSync('wine wineboot --init', { stdio: 'ignore', timeout: 60000 });
        } catch (e) {
          // Wine 可能已经在后台初始化
        }
        
        if (!commandExists('wine')) {
          console.log('✗ Wine is required. Please install manually.');
          console.log('  macOS: brew install --cask wine-stable');
          console.log('  Ubuntu: sudo apt install wine64');
          return null;
        }
      }
      
      // 使用 Wine 安装
      console.log('  Running installer with Wine (this may take a few minutes)...');
      execSync(
        `wine "${innoExe}" /VERYSILENT /SUPPRESSMSGBOXES /DIR="${innoInstallDir}"`,
        { stdio: 'pipe', timeout: 300000 }
      );
    }
    
    if (existsSync(isccExe)) {
      console.log('✓ Inno Setup installed successfully');
      return isccExe;
    }
  } catch (e) {
    console.log('  Installation output:', e.message.substring(0, 200));
    console.log('  Note: Wine installation can be slow on first run.');
    console.log('  You can manually run: wine dist/packages/.tools/innosetup.exe');
  }
  
  return null;
}

/**
 * 安装 ImageMagick（用于生成背景图）
 */
export function installImageMagick() {
  if (commandExists('magick') || commandExists('convert')) {
    return true;
  }
  
  console.log('🖼️  Installing ImageMagick...');
  
  try {
    if (isMacOS) {
      execSync('brew install imagemagick', { stdio: 'inherit', timeout: 120000 });
    } else if (isWindows) {
      console.log('  Please install ImageMagick from: https://imagemagick.org/script/download.php');
      return false;
    } else if (isLinux) {
      execSync('sudo apt install imagemagick', { stdio: 'inherit', timeout: 120000 });
    }
    
    return commandExists('magick') || commandExists('convert');
  } catch (e) {
    console.log('✗ Failed to install ImageMagick:', e.message);
    return false;
  }
}

/**
 * 检查并安装所有必需工具
 */
export function ensureToolsInstalled(outputDir) {
  const tools = {
    wine: false,
    innoSetup: false,
    imageMagick: false,
  };
  
  console.log('🔧 Checking required tools...');
  
  // 检查 Wine（macOS/Linux 需要）
  if (!isWindows) {
    tools.wine = commandExists('wine');
    if (!tools.wine) {
      console.log('✗ Wine not found');
    } else {
      console.log('✓ Wine found');
    }
  } else {
    tools.wine = true; // Windows 不需要 Wine
  }
  
  // 检查 Inno Setup
  const isccPath = join(outputDir, '.tools', 'iscc', 'ISCC.exe');
  tools.innoSetup = existsSync(isccPath) || (isWindows && commandExists('ISCC'));
  if (!tools.innoSetup) {
    console.log('✗ Inno Setup not found');
  } else {
    console.log('✓ Inno Setup found');
  }
  
  // 检查 ImageMagick
  tools.imageMagick = commandExists('magick') || commandExists('convert');
  if (!tools.imageMagick) {
    console.log('✗ ImageMagick not found');
  } else {
    console.log('✓ ImageMagick found');
  }
  
  // 安装缺失的工具
  const missingTools = [];
  
  if (!tools.imageMagick) {
    missingTools.push('imageMagick');
  }
  
  if (!tools.innoSetup && !isWindows) {
    missingTools.push('innoSetup');
  }
  
  if (!tools.wine && !isWindows) {
    missingTools.push('wine');
  }
  
  if (missingTools.length > 0) {
    console.log(`\n📥 Installing missing tools: ${missingTools.join(', ')}`);
    
    if (missingTools.includes('imageMagick')) {
      installImageMagick();
    }
    
    if (missingTools.includes('wine')) {
      installWine();
    }
    
    if (missingTools.includes('innoSetup')) {
      installInnoSetup(outputDir);
    }
  }
  
  // 重新检查
  tools.wine = !isWindows ? commandExists('wine') : true;
  tools.innoSetup = existsSync(join(outputDir, '.tools', 'iscc', 'ISCC.exe')) || (isWindows && commandExists('ISCC'));
  tools.imageMagick = commandExists('magick') || commandExists('convert');
  
  console.log('\n✅ Tool check complete:');
  console.log(`  Wine: ${tools.wine ? '✓' : '✗'}`);
  console.log(`  Inno Setup: ${tools.innoSetup ? '✓' : '✗'}`);
  console.log(`  ImageMagick: ${tools.imageMagick ? '✓' : '✗'}`);
  
  return tools;
}

export default {
  installWine,
  installInnoSetup,
  installImageMagick,
  ensureToolsInstalled,
  commandExists,
  downloadFile,
};
