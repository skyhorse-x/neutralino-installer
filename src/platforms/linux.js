import { execSync } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { getPlatformConfig } from '../config/platform.js';
import { getConfig } from '../config/index.js';

function downloadAppImageTool(dest) {
  if (existsSync(dest)) return;
  const arch = process.arch === 'arm64' ? 'aarch64' : 'x86_64';
  const url = `https://github.com/AppImage/AppImageKit/releases/download/continuous/appimagetool-${arch}.AppImage`;
  console.log(`  Downloading appimagetool (${arch})...`);
  execSync(`curl -fsSL "${url}" -o "${dest}"`, { stdio: 'inherit' });
  chmodSync(dest, 0o755);
  console.log('  appimagetool downloaded');
}

export function buildLinux() {
  const cfg = getConfig();
  const linuxConfig = getPlatformConfig('linux');
  const appImageCfg = linuxConfig.appImage || {};
  
  const appDirName = `${cfg.appName}.AppDir`;
  const appDirPath = join(cfg.outputDir, appDirName);
  const appImagePath = join(cfg.outputDir, `${cfg.appName}.AppImage`);
  const toolCache = join(cfg.outputDir, '.tools', 'appimagetool');

  console.log('===== Creating Linux package =====');

  rmSync(appDirPath, { recursive: true, force: true });
  rmSync(appImagePath, { force: true });

  const usrBinDir = join(appDirPath, 'usr', 'bin');
  const usrShareDir = join(appDirPath, 'usr', 'share', cfg.appName);
  mkdirSync(usrBinDir, { recursive: true });
  mkdirSync(usrShareDir, { recursive: true });

  const srcBin = join(cfg.distDir, cfg.linuxBinary);
  if (!existsSync(srcBin)) {
    throw new Error(`Linux binary not found: ${srcBin}\nRun 'neu build' first.`);
  }
  cpSync(srcBin, join(usrBinDir, cfg.appName));
  chmodSync(join(usrBinDir, cfg.appName), 0o755);

  const resNeu = join(cfg.distDir, 'resources.neu');
  if (existsSync(resNeu)) {
    cpSync(resNeu, join(usrShareDir, 'resources.neu'));
  }

  const extDir = join(cfg.distDir, 'extensions');
  if (existsSync(extDir)) {
    cpSync(extDir, join(usrShareDir, 'extensions'), { recursive: true });
  }

  const appRunScript = `#!/bin/bash
SELF_DIR="$(dirname "$(readlink -f "$0")")"
export RESOURCE_PATH="\${SELF_DIR}/usr/share/${cfg.appName}"
exec "\${SELF_DIR}/usr/bin/${cfg.appName}"
`;
  writeFileSync(join(appDirPath, 'AppRun'), appRunScript, 'utf-8');
  chmodSync(join(appDirPath, 'AppRun'), 0o755);

  const appTitle = appImageCfg.title || cfg.appName;
  const appCategory = appImageCfg.category || 'Utility';
  const appDescription = appImageCfg.description || '';

  const desktopContent = `[Desktop Entry]
Name=${appTitle}
Exec=${cfg.appName}
Icon=${cfg.appName}
Type=Application
Terminal=false
Categories=${appCategory};
${appDescription ? `Comment=${appDescription}` : ''}
`;
  writeFileSync(join(appDirPath, `${cfg.appName}.desktop`), desktopContent, 'utf-8');

  const iconSrc = join(cfg.projectRoot, 'buildAssets', 'appIcon.png');
  if (existsSync(iconSrc)) {
    cpSync(iconSrc, join(appDirPath, `${cfg.appName}.png`));
    cpSync(iconSrc, join(appDirPath, '.DirIcon'));
  }

  let built = false;

  if (process.platform === 'linux') {
    mkdirSync(join(cfg.outputDir, '.tools'), { recursive: true });
    downloadAppImageTool(toolCache);
    execSync(`ARCH=x86_64 "${toolCache}" "${appDirPath}" "${appImagePath}"`, {
      cwd: cfg.outputDir,
      stdio: 'inherit',
    });
    built = true;
  } else if (process.platform === 'darwin') {
    try {
      execSync('which docker 2>/dev/null', { stdio: 'pipe' });
      console.log('  Building AppImage via Docker...');
      execSync(
        `docker run --rm -v "${cfg.outputDir}:/workspace" -w /workspace ` +
        `--entrypoint /bin/sh ubuntu:22.04 -c ` +
        `'apt-get update -qq && apt-get install -y -qq appimagekit >/dev/null 2>&1 && ` +
        `ARCH=x86_64 appimagetool "${appDirName}" "${cfg.appName}.AppImage"'`,
        { stdio: 'inherit', timeout: 180000 }
      );
      built = true;
    } catch {
      console.log('  Docker not available, skipping AppImage build.');
    }
  }

  if (built && existsSync(appImagePath)) {
    const sizeMB = statSync(appImagePath).size / 1024 / 1024;
    console.log(`  ✅ ${cfg.appName}.AppImage  (${sizeMB.toFixed(1)}MB)`);
    console.log(`     ${appImagePath}`);
    return;
  }

  const tarPath = join(cfg.outputDir, `${cfg.appName}-linux-x64.tar.gz`);
  console.log('  Creating portable tar.gz as fallback...');
  execSync(`tar czf "${tarPath}" -C "${cfg.outputDir}" "${appDirName}"`, {
    stdio: 'inherit',
  });

  const sizeMB = statSync(tarPath).size / 1024 / 1024;
  console.log(`  ✅ ${cfg.appName}-linux-x64.tar.gz  (${sizeMB.toFixed(1)}MB)`);
  console.log(`     ${tarPath}`);
  console.log('');
  console.log('  ── To convert to AppImage on Linux ──');
  console.log('  1. Extract: tar xzf NeuVue-linux-x64.tar.gz');
  console.log('  2. Install: sudo apt install appimagetool');
  console.log('  3. Build:   ARCH=x86_64 appimagetool NeuVue.AppDir NeuVue.AppImage');
}