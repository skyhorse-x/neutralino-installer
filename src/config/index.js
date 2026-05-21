import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const PROJECT_ROOT = process.cwd();
let _config = null;

export function resetConfig() {
  _config = null;
}

export function getConfig() {
  if (_config) return _config;

  const neuConfigPath = resolve(PROJECT_ROOT, 'neutralino.config.json');
  const pkgPath = resolve(PROJECT_ROOT, 'package.json');

  if (!existsSync(neuConfigPath)) {
    throw new Error(
      `neutralino.config.json not found in ${PROJECT_ROOT}\n` +
      'Run neu-builder from the root of a Neutralinojs project.'
    );
  }

  const neuConfig = JSON.parse(readFileSync(neuConfigPath, 'utf-8'));
  const pkg = existsSync(pkgPath)
    ? JSON.parse(readFileSync(pkgPath, 'utf-8'))
    : {};

  const appName = neuConfig.cli?.binaryName || neuConfig.applicationName || 'NeuVue';
  const version = neuConfig.version || pkg.version || '1.0.0';

  _config = {
    appName,
    version,
    appId: neuConfig.applicationId || 'com.example.app',
    description: neuConfig.description || '',
    author: neuConfig.author || '',
    copyright: neuConfig.copyright || '',
    projectRoot: PROJECT_ROOT,
    distDir: resolve(PROJECT_ROOT, 'dist', appName),
    outputDir: resolve(PROJECT_ROOT, 'dist', 'packages'),
    macBinary: `${appName}-mac_arm64`,
    winBinary: `${appName}-win_x64.exe`,
    linuxBinary: `${appName}-linux_x64`,
  };

  return _config;
}