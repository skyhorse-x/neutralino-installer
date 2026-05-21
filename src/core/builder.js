import { execSync } from 'node:child_process';
import { rmSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { getConfig } from '../config/index.js';

export function build() {
  const cfg = getConfig();

  console.log('===== Building frontend =====');
  execSync('npm run build', { cwd: cfg.projectRoot, stdio: 'inherit' });

  console.log('===== Cleaning previous Neutralino build =====');
  rmSync(cfg.distDir, { recursive: true, force: true });

  const neuBin = resolve(cfg.projectRoot, 'node_modules', '.bin', 'neu');
  if (!existsSync(neuBin)) {
    console.log('[warn] @neutralinojs/neu not found locally, trying global...');
  }

  console.log('===== Building Neutralino bundle =====');
  execSync('npx neu build', { cwd: cfg.projectRoot, stdio: 'inherit' });

  const { outputDir } = getConfig();
  mkdirSync(outputDir, { recursive: true });

  console.log(`[build] distDir=${cfg.distDir}`);
  console.log(`[build] outputDir=${outputDir}`);
}