import { existsSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getConfig } from '../config/index.js';
import { build } from '../core/builder.js';
import { buildMac } from '../platforms/mac.js';
import { buildWin } from '../platforms/win.js';
import { buildLinux } from '../platforms/linux.js';
import { ensureToolsInstalled } from '../tools/auto-tools.js';

const pkg = JSON.parse(
  readFileSync(new URL('../../package.json', import.meta.url), 'utf-8')
);

function printHelp() {
  console.log(`
${pkg.name} v${pkg.version}
${'='.repeat(pkg.name.length + pkg.version.length + 2)}
Usage:
  neu-installer          Build & package all platforms
  neu-installer clean    Remove output directory
  neu-installer --help
  neu-installer --version
`);
}

export async function run(args = process.argv.slice(2)) {
  const cmd = args[0];

  if (cmd === '--help' || cmd === '-h' || cmd === 'help') {
    printHelp();
    process.exit(0);
  }

  if (cmd === '--version' || cmd === '-v') {
    console.log(pkg.version);
    process.exit(0);
  }

  if (cmd === 'clean') {
    const { outputDir } = getConfig();
    rmSync(outputDir, { recursive: true, force: true });
    console.log(`Cleaned: ${outputDir}`);
    process.exit(0);
  }

  const cfg = getConfig();
  console.log(`========== ${cfg.appName} Packager ==========\n`);

  console.log('Checking and installing required tools...\n');
  ensureToolsInstalled(cfg.outputDir);
  console.log('');

  build();

  console.log(`\n[1/3] macOS → ${cfg.appName}.dmg`);
  buildMac();

  console.log(`\n[2/3] Windows → ${cfg.appName} Setup.exe`);
  buildWin();

  console.log(`\n[3/3] Linux → ${cfg.appName}.AppImage`);
  buildLinux();

  console.log(`\n========== DONE ==========`);
  console.log(`Output: ${cfg.outputDir}`);

  const dmg = join(cfg.outputDir, `${cfg.appName}.dmg`);
  if (existsSync(dmg)) console.log(`  OK  ${cfg.appName}.dmg`);

  const exe = join(cfg.outputDir, `${cfg.appName} Setup.exe`);
  const zip = join(cfg.outputDir, `${cfg.appName} Setup.zip`);
  if (existsSync(exe)) console.log(`  OK  ${cfg.appName} Setup.exe`);
  else if (existsSync(zip)) console.log(`  OK  ${cfg.appName} Setup.zip`);

  const img = join(cfg.outputDir, `${cfg.appName}.AppImage`);
  const tar = join(cfg.outputDir, `${cfg.appName}-linux-x64.tar.gz`);
  if (existsSync(img)) console.log(`  OK  ${cfg.appName}.AppImage`);
  else if (existsSync(tar)) console.log(`  OK  ${cfg.appName}-linux-x64.tar.gz`);
}
