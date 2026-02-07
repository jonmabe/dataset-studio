import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { SingleBar, Presets } from 'cli-progress';
import { readConfig, writeConfig } from '../lib/config.js';
import { readJsonl, writeJsonl } from '../lib/jsonl.js';
import { success, error, info, header, createTable, formatNumber } from '../lib/format.js';

export function registerMerge(program) {
  program
    .command('merge')
    .description('Merge multiple JSONL files into one')
    .argument('<files...>', 'JSONL files to merge')
    .option('-o, --output <file>', 'Output file path', 'merged.jsonl')
    .option('--dedupe', 'Remove duplicates after merging', false)
    .action(async (files, options) => {
      try {
        const resolvedFiles = files.map((f) => path.resolve(f));

        // Validate all files exist
        for (const f of resolvedFiles) {
          if (!fs.existsSync(f)) {
            error(`File not found: ${f}`);
            process.exit(1);
          }
        }

        const bar = new SingleBar({
          format: chalk.cyan('{bar}') + ' {percentage}% | {value}/{total} files',
          barCompleteChar: '\u2588',
          barIncompleteChar: '\u2591',
        }, Presets.shades_classic);

        header('Merging Files');

        bar.start(resolvedFiles.length, 0);

        let allRecords = [];
        const fileInfo = [];

        for (let i = 0; i < resolvedFiles.length; i++) {
          const records = await readJsonl(resolvedFiles[i]);
          fileInfo.push({
            file: path.basename(resolvedFiles[i]),
            records: records.length,
          });
          allRecords.push(...records);
          bar.update(i + 1);
        }

        bar.stop();

        // Optional dedup
        let deduped = 0;
        if (options.dedupe) {
          const { hashRecord } = await import('../lib/hash.js');
          const seen = new Set();
          const unique = [];
          for (const record of allRecords) {
            const hash = hashRecord(record);
            if (!seen.has(hash)) {
              seen.add(hash);
              unique.push(record);
            }
          }
          deduped = allRecords.length - unique.length;
          allRecords = unique;
        }

        // Write output
        const outputPath = path.resolve(options.output);
        writeJsonl(outputPath, allRecords);

        // Show summary
        const rows = fileInfo.map((f) => [
          chalk.dim(f.file),
          formatNumber(f.records),
        ]);

        console.log(createTable(['File', 'Records'], rows));

        success(`Merged ${formatNumber(allRecords.length)} records into ${chalk.bold(options.output)}`);

        if (deduped > 0) {
          info(`Removed ${formatNumber(deduped)} duplicates during merge`);
        }
      } catch (err) {
        error(err.message);
        process.exit(1);
      }
    });
}
