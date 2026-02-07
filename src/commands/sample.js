import fs from 'node:fs';
import chalk from 'chalk';
import { readConfig } from '../lib/config.js';
import { readJsonl } from '../lib/jsonl.js';
import { header, error, info, truncate } from '../lib/format.js';

export function registerSample(program) {
  program
    .command('sample')
    .description('Show random samples from the dataset')
    .argument('[n]', 'Number of samples to show', '5')
    .option('-f, --file <file>', 'Sample from a specific file')
    .option('--pretty', 'Pretty-print JSON output', false)
    .option('--fields <fields>', 'Only show specific fields (comma-separated)')
    .action(async (n, options) => {
      try {
        const count = parseInt(n, 10);
        if (isNaN(count) || count < 1) {
          error('Sample count must be a positive integer');
          process.exit(1);
        }

        let allRecords = [];

        if (options.file) {
          allRecords = await readJsonl(options.file);
        } else {
          const config = readConfig();
          for (const filePath of config.currentFiles) {
            if (fs.existsSync(filePath)) {
              const records = await readJsonl(filePath);
              allRecords.push(...records);
            }
          }
        }

        if (allRecords.length === 0) {
          info('No records to sample.');
          return;
        }

        // Random sample without replacement
        const sampleSize = Math.min(count, allRecords.length);
        const indices = new Set();
        while (indices.size < sampleSize) {
          indices.add(Math.floor(Math.random() * allRecords.length));
        }

        const samples = [...indices].map((i) => allRecords[i]);

        header(`Random Samples (${sampleSize} of ${allRecords.length})`);

        for (let i = 0; i < samples.length; i++) {
          let record = samples[i];

          // Filter fields if specified
          if (options.fields) {
            const fields = options.fields.split(',').map((f) => f.trim());
            const filtered = {};
            for (const f of fields) {
              if (f in record) {
                filtered[f] = record[f];
              }
            }
            record = filtered;
          }

          console.log(chalk.bold.cyan(`--- Sample ${i + 1} ---`));

          if (options.pretty) {
            console.log(JSON.stringify(record, null, 2));
          } else {
            // Compact display with field highlighting
            for (const [key, value] of Object.entries(record)) {
              const display = typeof value === 'string'
                ? truncate(value, 100)
                : JSON.stringify(value);
              console.log(`  ${chalk.bold.yellow(key)}: ${display}`);
            }
          }
          console.log();
        }
      } catch (err) {
        error(err.message);
        process.exit(1);
      }
    });
}
