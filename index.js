export { getConfig, resetConfig } from './src/config/index.js';
export { build } from './src/core/builder.js';
export { buildMac } from './src/platforms/mac.js';
export { buildWin } from './src/platforms/win.js';
export { buildLinux } from './src/platforms/linux.js';
export { getPlatformConfig, mergeConfig, platformConfig } from './src/config/platform.js';
export {
  ensureToolsInstalled,
  installWine,
  installInnoSetup,
  installImageMagick,
} from './src/tools/auto-tools.js';
