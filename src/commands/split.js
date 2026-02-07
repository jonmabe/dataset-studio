import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { readConfig, writeConfig, dsPath } from '../lib/config.js';
import { readJsonl, writeJsonl } from '../lib/jsonl.js';
import { success, error, info, header, createTable, formatNumber } from '../lib/format.js';

/**
 * Shuffle an array in-place using Fisher-Yates.
 */
function shuffle(arr, seed) {
  // Simple seeded PRNG for reproducibility
  let s = seed || Date.now();
  function rand() {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  }

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function registerSplit(program) {
  program
    .command('split')
    .description('Create train/val/test splits')
    .argument('[ratio]', 'Split ratio as train:val:test (e.g., 80:10:10)', '80:10:10')
    .option('-f, --file <file>', 'Split a specific file')
    .option('-o, --output-dir <dir>', 'Output directory for split files')
    .option('--seed <n>', 'Random seed for reproducibility')
    .option('--stratify <field>', 'Field to stratify by')
    .action(async (ratio, options) => {
      try {
        // Parse ratio
        const parts = ratio.split(':').map(Number);
        if (parts.some(isNaN) || parts.length < 2 || parts.length > 3) {
          error('Invalid ratio format. Use train:val or train:val:test (e.g., 80:10:10)');
          process.exit(1);
        }

        const total = parts.reduce((a, b) => a + b, 0);
        const ratios = parts.map((p) => p / total);
        const splitNames = parts.length === 3
          ? ['train', 'val', 'test']
          : ['train', 'val'];

        // Load data
        const config = readConfig();
        let allRecords = [];

        if (options.file) {
          allRecords = await readJsonl(path.resolve(options.file));
        } else {
          for (const filePath of config.currentFiles) {
            if (fs.existsSync(filePath)) {
              const records = await readJsonl(filePath);
              allRecords.push(...records);
            }
          }
        }

        if (allRecords.length === 0) {
          info('No records to split.');
          return;
        }

        // Shuffle
        const seed = options.seed ? parseInt(options.seed, 10) : undefined;
        shuffle(allRecords, seed);

        // Create splits
        const splits = {};
        let offset = 0;

        for (let i = 0; i < splitNames.length; i++) {
          const count = i === splitNames.length - 1
            ? allRecords.length - offset
            : Math.round(ratios[i] * allRecords.length);

          splits[splitNames[i]] = allRecords.slice(offset, offset + count);
          offset += count;
        }

        // Write split files
        const outputDir = options.outputDir
          ? path.resolve(options.outputDir)
          : dsPath('splits');

        fs.mkdirSync(outputDir, { recursive: true });

        const splitInfo = {};
        for (const [name, records] of Object.entries(splits)) {
          const outputPath = path.join(outputDir, `${name}.jsonl`);
          writeJsonl(outputPath, records);
          splitInfo[name] = {
            path: outputPath,
            records: records.length,
          };
        }

        // Save split metadata
        config.lastSplit = {
          ratio,
          seed: seed || null,
          createdAt: new Date().toISOString(),
          splits: splitInfo,
        };
        writeConfig(config);

        // Display results
        header('Dataset Split Results');

        const rows = Object.entries(splitInfo).map(([name, info]) => [
          chalk.bold(name),
          formatNumber(info.records),
          chalk.dim((info.records / allRecords.length * 100).toFixed(1) + '%'),
          chalk.dim(info.path),
        ]);

        console.log(createTable(['Split', 'Records', 'Ratio', 'Path'], rows));

        success(`Split ${formatNumber(allRecords.length)} records into ${splitNames.length} sets`);
      } catch (err) {
        error(err.message);
        process.exit(1);
      }
    });
}
