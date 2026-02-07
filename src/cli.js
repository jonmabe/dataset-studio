#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { registerInit } from './commands/init.js';
import { registerAdd } from './commands/add.js';
import { registerStats } from './commands/stats.js';
import { registerValidate } from './commands/validate.js';
import { registerDedupe } from './commands/dedupe.js';
import { registerSplit } from './commands/split.js';
import { registerMerge } from './commands/merge.js';
import { registerVersion } from './commands/version.js';
import { registerList } from './commands/list.js';
import { registerExport } from './commands/export.js';
import { registerSample } from './commands/sample.js';

const program = new Command();

program
  .name('ds')
  .description(chalk.bold('Dataset Studio') + ' — Dataset curation and versioning for ML training')
  .version('1.0.0');

// Register all commands
registerInit(program);
registerAdd(program);
registerStats(program);
registerValidate(program);
registerDedupe(program);
registerSplit(program);
registerMerge(program);
registerVersion(program);
registerList(program);
registerExport(program);
registerSample(program);

program.parse();
