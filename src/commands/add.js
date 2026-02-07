import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { SingleBar, Presets } from 'cli-progress';
import { dsPath, readConfig, writeConfig } from '../lib/config.js';
import { readJsonl, countLines } from '../lib/jsonl.js';
import { success, error, info, formatNumber } from '../lib/format.js';

export function registerAdd(program) {
  program
    .command('add')
    .description('Add/import a JSONL file into the dataset')
    .argument('<file>', 'Path to JSONL file to import')
    .option('--copy', 'Copy file into .dataset/data/ instead of referencing', false)
    .action(async (file, options) => {
      try {
        const filePath = path.resolve(file);
        if (!fs.existsSync(filePath)) {
          error(`File not found: ${file}`);
          process.exit(1);
        }

        if (!file.endsWith('.jsonl') && !file.endsWith('.jsonlines')) {
          error('File must be a .jsonl or .jsonlines file');
          process.exit(1);
        }

        info('Validating JSONL format...');

        const bar = new SingleBar({
          format: chalk.cyan('{bar}') + ' {percentage}% | {value}/{total} lines',
          barCompleteChar: '\u2588',
          barIncompleteChar: '\u2591',
        }, Presets.shades_classic);

        // Count total lines first
        const totalLines = await countLines(filePath);
        bar.start(totalLines, 0);

        // Validate by reading all records
        const records = await readJsonl(filePath);
        bar.update(totalLines);
        bar.stop();

        const config = readConfig();

        let targetPath = filePath;
        if (options.copy) {
          const dataDir = dsPath('data');
          targetPath = path.join(dataDir, path.basename(filePath));
          fs.copyFileSync(filePath, targetPath);
          info(`Copied to ${chalk.dim(targetPath)}`);
        }

        // Track this file
        const entry = {
          path: options.copy ? path.relative(dsPath(), targetPath) : filePath,
          name: path.basename(filePath, path.extname(filePath)),
          records: records.length,
          addedAt: new Date().toISOString(),
          size: fs.statSync(filePath).size,
        };

        // Don't add duplicates
        const existing = config.sources.findIndex(
          (s) => s.path === entry.path || s.name === entry.name
        );
        if (existing >= 0) {
          config.sources[existing] = entry;
          info('Updated existing source entry');
        } else {
          config.sources.push(entry);
        }

        if (!config.currentFiles.includes(filePath) && !options.copy) {
          config.currentFiles.push(filePath);
        } else if (options.copy && !config.currentFiles.includes(targetPath)) {
          config.currentFiles.push(targetPath);
        }

        writeConfig(config);

        console.log();
        success(`Added ${chalk.bold(path.basename(file))} (${formatNumber(records.length)} records)`);
      } catch (err) {
        error(err.message);
        process.exit(1);
      }
    });
}
