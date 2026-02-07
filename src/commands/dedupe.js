import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { SingleBar, Presets } from 'cli-progress';
import { readConfig, writeConfig } from '../lib/config.js';
import { readJsonl, writeJsonl } from '../lib/jsonl.js';
import { hashRecord, contentFingerprint } from '../lib/hash.js';
import { success, error, info, warn, formatNumber } from '../lib/format.js';

export function registerDedupe(program) {
  program
    .command('dedupe')
    .description('Remove duplicate records from the dataset')
    .option('-f, --file <file>', 'Deduplicate a specific file')
    .option('-o, --output <file>', 'Output file (default: overwrites input)')
    .option('--mode <mode>', 'Dedup mode: exact, content, fields', 'exact')
    .option('--fields <fields>', 'Comma-separated fields for field-based dedup')
    .option('--dry-run', 'Show what would be removed without modifying files', false)
    .action(async (options) => {
      try {
        const config = readConfig();
        const files = options.file ? [path.resolve(options.file)] : config.currentFiles;

        if (files.length === 0) {
          info('No files to deduplicate.');
          return;
        }

        let totalBefore = 0;
        let totalAfter = 0;

        for (const filePath of files) {
          if (!fs.existsSync(filePath)) {
            warn(`File not found: ${filePath}`);
            continue;
          }

          const records = await readJsonl(filePath);
          totalBefore += records.length;

          const bar = new SingleBar({
            format: chalk.cyan('{bar}') + ` {percentage}% | ${path.basename(filePath)}`,
            barCompleteChar: '\u2588',
            barIncompleteChar: '\u2591',
          }, Presets.shades_classic);

          bar.start(records.length, 0);

          const seen = new Set();
          const unique = [];

          for (let i = 0; i < records.length; i++) {
            let key;

            switch (options.mode) {
              case 'content':
                key = contentFingerprint(records[i]);
                break;
              case 'fields': {
                if (!options.fields) {
                  bar.stop();
                  error('--fields is required for fields mode');
                  process.exit(1);
                }
                const fields = options.fields.split(',').map((f) => f.trim());
                const subset = {};
                for (const f of fields) {
                  subset[f] = records[i][f];
                }
                key = hashRecord(subset);
                break;
              }
              case 'exact':
              default:
                key = hashRecord(records[i]);
                break;
            }

            if (!seen.has(key)) {
              seen.add(key);
              unique.push(records[i]);
            }

            bar.update(i + 1);
          }

          bar.stop();

          totalAfter += unique.length;
          const removed = records.length - unique.length;

          if (removed === 0) {
            success(`${path.basename(filePath)}: No duplicates found`);
            continue;
          }

          if (options.dryRun) {
            info(`${path.basename(filePath)}: Would remove ${chalk.bold(formatNumber(removed))} duplicates`);
          } else {
            const outputPath = options.output
              ? path.resolve(options.output)
              : filePath;

            writeJsonl(outputPath, unique);
            success(
              `${path.basename(filePath)}: Removed ${chalk.bold(formatNumber(removed))} duplicates ` +
              `(${formatNumber(records.length)} → ${formatNumber(unique.length)})`
            );

            // Update config
            const source = config.sources.find((s) => s.path === filePath);
            if (source) {
              source.records = unique.length;
              writeConfig(config);
            }
          }
        }

        console.log();
        info(
          `Total: ${formatNumber(totalBefore)} → ${formatNumber(totalAfter)} ` +
          `(${formatNumber(totalBefore - totalAfter)} removed)`
        );
      } catch (err) {
        error(err.message);
        process.exit(1);
      }
    });
}
