#!/usr/bin/env node
import { run } from '../src/cli/index.js';

run().catch(e => {
  console.error(`[ERROR] ${e.message}`);
  process.exit(1);
});
