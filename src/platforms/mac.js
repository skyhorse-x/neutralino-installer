import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { getConfig } from '../config/index.js';
import { getPlatformConfig } from '../config/platform.js';

function calculateSizeMB(dirPath) {
  const result = execSync(`du -sk "${dirPath}"`, { encoding: 'utf-8' });
  const sizeKB = parseInt(result.split('\t')[0], 10);
  return Math.max(100, Math.ceil(sizeKB / 1024 * 1.3));
}

function makeDmgBackground(cfg, outputPath) {
  try {
    const projectBg = join(cfg.projectRoot, 'buildAssets', 'dmg-background.png');
    if (existsSync(projectBg)) {
      cpSync(projectBg, outputPath);
      return true;
    }

    const macConfig = getPlatformConfig('macos');
    const bgCfg = macConfig.dmg?.background || {};
    const titleCfg = bgCfg.title || {};
    const subtitleCfg = bgCfg.subtitle || {};
    const arrowCfg = bgCfg.arrow || {};

    const width = macConfig.dmg?.window?.width || 600;
    const height = macConfig.dmg?.window?.height || 450;
    const fontDir = '/System/Library/Fonts/Supplemental/';
    
    const titleText = titleCfg.text || cfg.appName;
    const titleSize = titleCfg.fontSize || 32;
    const titleFont = `${fontDir}${titleCfg.font || 'Arial Bold'}.ttf`;
    const titleColor = titleCfg.color || '#1a1a1a';
    const titleY = titleCfg.yOffset || 80;

    const subtitleText = subtitleCfg.text || 'Drag to Applications';
    const subtitleSize = subtitleCfg.fontSize || 14;
    const subtitleFont = `${fontDir}${subtitleCfg.font || 'Arial'}.ttf`;
    const subtitleColor = subtitleCfg.color || '#666666';
    const subtitleY = subtitleCfg.yOffset || 120;

    const arrowColor = arrowCfg.color || '#cccccc';
    const arrowWidth = arrowCfg.strokeWidth || 3;
    const arrowY = arrowCfg.startY || 220;
    const arrowStartX = arrowCfg.startX || 260;
    const arrowEndX = arrowCfg.endX || 320;
    
    try {
      const convertCmd = `magick -size ${width}x${height} xc:'${bgCfg.color || '#f8f8f8'}' \\
        -gravity North \\
        -pointsize ${titleSize} \\
        -font '${titleFont}' \\
        -fill '${titleColor}' \\
        -annotate +0+${titleY} '${titleText}' \\
        -pointsize ${subtitleSize} \\
        -font '${subtitleFont}' \\
        -fill '${subtitleColor}' \\
        -annotate +0+${subtitleY} '${subtitleText}' \\
        -fill 'none' \\
        -stroke '${arrowColor}' \\
        -strokewidth ${arrowWidth} \\
        -draw 'line ${arrowStartX},${arrowY} ${arrowEndX},${arrowY}' \\
        -draw 'polygon ${arrowEndX + 10},${arrowY - 5} ${arrowEndX + 20},${arrowY} ${arrowEndX + 10},${arrowY + 5}' \\
        "${outputPath}"`;
      
      execSync(convertCmd, { stdio: 'ignore' });
      
      if (existsSync(outputPath)) {
        return true;
      }
    } catch {}
    
    return false;
  } catch {
    return false;
  }
}

function buildAppleScript(cfg, volumePath) {
  const macConfig = getPlatformConfig('macos');
  const dmgCfg = macConfig.dmg || {};
  const iconsCfg = dmgCfg.icons || {};
  const finderCfg = dmgCfg.finder || {};

  const bgDir = join(volumePath, '.background');
  mkdirSync(bgDir, { recursive: true });

  const bgImg = join(bgDir, 'bg.png');
  const hasBg = makeDmgBackground(cfg, bgImg);

  try {
    execSync(`SetFile -a V "${volumePath}"`, { stdio: 'pipe' });
  } catch {}

  const bgLine = hasBg
    ? `set background picture of theViewOptions to file ".background:bg.png"`
    : ``;

  let appName = cfg.appName;
  
  const iconSize = iconsCfg.size || 120;
  const appPos = iconsCfg.appPosition || { x: 150, y: 220 };
  const appsPos = iconsCfg.applicationsPosition || { x: 450, y: 220 };
  
  const windowBounds = finderCfg.windowBounds || { x: 100, y: 100, width: 600, height: 450 };
  const toolbarVisible = finderCfg.toolbarVisible !== undefined ? finderCfg.toolbarVisible : false;
  const statusbarVisible = finderCfg.statusbarVisible !== undefined ? finderCfg.statusbarVisible : false;
  const showsItemInfo = finderCfg.showsItemInfo !== undefined ? finderCfg.showsItemInfo : false;
  
  const script = `tell application "Finder"
  tell disk "${appName}"
    open
    set current view of container window to icon view
    set toolbar visible of container window to ${toolbarVisible}
    set statusbar visible of container window to ${statusbarVisible}
    set the bounds of container window to {${windowBounds.x}, ${windowBounds.y}, ${windowBounds.x + windowBounds.width}, ${windowBounds.y + windowBounds.height}}
    set theViewOptions to the icon view options of container window
    set arrangement of theViewOptions to not arranged
    set icon size of theViewOptions to ${iconSize}
    set label position of theViewOptions to bottom
    set shows item info of theViewOptions to ${showsItemInfo}
    ${bgLine}
    delay 1
    set position of item "${appName}.app" of container window to {${appPos.x}, ${appPos.y}}
    set position of item "Applications" of container window to {${appsPos.x}, ${appsPos.y}}
    update without registering applications
    delay 3
    close
  end tell
end tell
`;

  return script;
}

export function buildMac() {
  const cfg = getConfig();
  const bundlePath = join(cfg.outputDir, `${cfg.appName}.app`);
  const macosDir = join(bundlePath, 'Contents', 'MacOS');
  const resourcesDir = join(bundlePath, 'Contents', 'Resources');
  const dmgDir = join(cfg.outputDir, `${cfg.appName}-dmg-tmp`);
  const dmgRwPath = join(cfg.outputDir, `${cfg.appName}-rw.dmg`);
  const dmgPath = join(cfg.outputDir, `${cfg.appName}.dmg`);

  console.log('===== Creating macOS .app bundle =====');

  rmSync(bundlePath, { recursive: true, force: true });
  mkdirSync(macosDir, { recursive: true });
  mkdirSync(resourcesDir, { recursive: true });

  const srcBin = join(cfg.distDir, cfg.macBinary);
  if (!existsSync(srcBin)) {
    throw new Error(`macOS binary not found: ${srcBin}\nRun 'neu build' first.`);
  }
  cpSync(srcBin, join(macosDir, cfg.appName));

  const resNeu = join(cfg.distDir, 'resources.neu');
  if (!existsSync(resNeu)) {
    throw new Error(`resources.neu not found: ${resNeu}`);
  }
  cpSync(resNeu, join(resourcesDir, 'resources.neu'));

  if (existsSync(join(cfg.projectRoot, 'buildAssets', 'appIcon.png'))) {
    cpSync(join(cfg.projectRoot, 'buildAssets', 'appIcon.png'), join(resourcesDir, 'AppIcon.png'));
  }

  const extDir = join(cfg.distDir, 'extensions');
  if (existsSync(extDir)) {
    cpSync(extDir, join(bundlePath, 'Contents', 'extensions'), { recursive: true });
  }

  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>${cfg.appName}</string>
  <key>CFBundleIdentifier</key>
  <string>${cfg.appId}</string>
  <key>CFBundleName</key>
  <string>${cfg.appName}</string>
  <key>CFBundleDisplayName</key>
  <string>${cfg.appName}</string>
  <key>CFBundleVersion</key>
  <string>${cfg.version}</string>
  <key>CFBundleShortVersionString</key>
  <string>${cfg.version}</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>LSMinimumSystemVersion</key>
  <string>10.13.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
</dict>
</plist>`;

  writeFileSync(join(bundlePath, 'Contents', 'Info.plist'), plist, 'utf-8');

  console.log('===== Creating DMG installer =====');
  rmSync(dmgDir, { recursive: true, force: true });
  rmSync(dmgRwPath, { force: true });
  rmSync(dmgPath, { force: true });
  mkdirSync(dmgDir, { recursive: true });

  cpSync(bundlePath, join(dmgDir, `${cfg.appName}.app`), { recursive: true });
  execSync(`ln -s /Applications "${join(dmgDir, 'Applications')}"`, { stdio: 'inherit' });

  const sizeMB = calculateSizeMB(dmgDir);
  execSync(
    `hdiutil create -volname "${cfg.appName}" -srcfolder "${dmgDir}" -ov -format UDRW -size ${sizeMB}m "${dmgRwPath}"`,
    { stdio: 'inherit' }
  );
  rmSync(dmgDir, { recursive: true, force: true });

  let mountPoint = '';
  try {
    try {
      execSync(`hdiutil detach "/Volumes/${cfg.appName}" -force 2>&1`, { stdio: 'ignore' });
    } catch {}
    
    execSync(
      `hdiutil attach "${dmgRwPath}" -mountpoint "/Volumes/${cfg.appName}" 2>&1`,
      { stdio: 'ignore' }
    );
    mountPoint = `/Volumes/${cfg.appName}`;

    console.log('  Configuring Finder window...');
    const scriptPath = join(cfg.outputDir, '.dmg-settings.applescript');
    const script = buildAppleScript(cfg, mountPoint);
    writeFileSync(scriptPath, script, 'utf-8');
    try {
      execSync(`osascript "${scriptPath}" 2>&1`, { stdio: 'ignore', timeout: 60000 });
    } catch (e) {
      console.log('  AppleScript error:', e.message);
    }
    rmSync(scriptPath, { force: true });
    console.log('  done');

    execSync(`hdiutil detach "${mountPoint}" -force 2>&1`, { stdio: 'inherit' });
  } catch (e) {
    if (mountPoint) {
      try { execSync(`hdiutil detach "${mountPoint}" -force 2>&1`, { stdio: 'ignore' }); } catch {}
    }
    console.log('  done');
  }

  console.log('  Compressing to final DMG...');
  try {
    execSync(
      `hdiutil convert "${dmgRwPath}" -ov -format UDZO -imagekey zlib-level=9 -o "${dmgPath}"`,
      { stdio: 'inherit' }
    );
  } catch (e) {
    throw new Error(
      'Failed to create .dmg. hdiutil may not be available on this system.\n' +
      'macOS .dmg creation requires macOS with hdiutil.'
    );
  }

  rmSync(dmgRwPath, { force: true });

  const dmgSize = statSync(dmgPath).size / 1024 / 1024;
  console.log(`  ✅ ${cfg.appName}.dmg  (${dmgSize.toFixed(1)}MB)`);
  console.log(`     ${dmgPath}`);
  console.log('');
  console.log('  Install: Open .dmg → drag app to Applications → launch from Launchpad');
}