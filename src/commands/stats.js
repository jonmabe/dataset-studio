import fs from 'node:fs';
import chalk from 'chalk';
import { readConfig, dsPath } from '../lib/config.js';
import { readJsonl } from '../lib/jsonl.js';
import { computeStats } from '../lib/stats.js';
import { createTable, header, formatNumber, formatBytes, error, info } from '../lib/format.js';

export function registerStats(program) {
  program
    .command('stats')
    .description('Show dataset statistics')
    .option('-f, --file <file>', 'Show stats for a specific file')
    .option('--no-cache', 'Skip stats cache')
    .action(async (options) => {
      try {
        const config = readConfig();
        let allRecords = [];

        if (options.file) {
          allRecords = await readJsonl(options.file);
        } else {
          if (config.currentFiles.length === 0 && config.sources.length === 0) {
            info('No files in dataset. Run `ds add <file>` to add data.');
            return;
          }

          const files = config.currentFiles.length > 0
            ? config.currentFiles
            : config.sources.map((s) => s.path);

          for (const filePath of files) {
            if (fs.existsSync(filePath)) {
              const records = await readJsonl(filePath);
              allRecords.push(...records);
            }
          }
        }

        if (allRecords.length === 0) {
          info('Dataset is empty.');
          return;
        }

        const stats = await computeStats(allRecords);

        // Overview table
        header('Dataset Overview');

        const totalSize = config.currentFiles.reduce((sum, f) => {
          return sum + (fs.existsSync(f) ? fs.statSync(f).size : 0);
        }, 0);

        const overviewRows = [
          [chalk.dim('Total records'), chalk.bold(formatNumber(stats.totalRecords))],
          [chalk.dim('Total fields'), chalk.bold(Object.keys(stats.fields).length.toString())],
          [chalk.dim('Files'), chalk.bold(config.currentFiles.length.toString())],
          [chalk.dim('Total size'), chalk.bold(formatBytes(totalSize))],
        ];

        console.log(createTable(['Metric', 'Value'], overviewRows));

        // Field details table
        header('Field Statistics');

        const fieldHeaders = ['Field', 'Type', 'Count', 'Missing', 'Unique', 'Min', 'Max', 'Mean', 'Median'];
        const fieldRows = [];

        for (const [name, field] of Object.entries(stats.fields)) {
          const primaryType = Object.entries(field.types)
            .sort((a, b) => b[1] - a[1])[0]?.[0] || 'unknown';

          fieldRows.push([
            chalk.bold(name),
            chalk.yellow(primaryType),
            formatNumber(field.count),
            field.missing > 0 ? chalk.red(field.missing.toString()) : chalk.green('0'),
            formatNumber(field.uniqueCount),
            field.min !== undefined ? field.min.toString() : chalk.dim('-'),
            field.max !== undefined ? field.max.toString() : chalk.dim('-'),
            field.mean !== undefined ? field.mean.toString() : chalk.dim('-'),
            field.median !== undefined ? field.median.toString() : chalk.dim('-'),
          ]);
        }

        console.log(createTable(fieldHeaders, fieldRows));

        // Quality indicators
        header('Quality Metrics');

        const qualityRows = [];
        for (const [name, field] of Object.entries(stats.fields)) {
          const completeness = ((field.count - field.missing) / stats.totalRecords * 100).toFixed(1);
          const emptyRate = field.emptyCount
            ? (field.emptyCount / field.count * 100).toFixed(1)
            : '0.0';

          const compColor = completeness >= 95 ? chalk.green : completeness >= 80 ? chalk.yellow : chalk.red;
          const emptyColor = parseFloat(emptyRate) <= 5 ? chalk.green : parseFloat(emptyRate) <= 20 ? chalk.yellow : chalk.red;

          qualityRows.push([
            chalk.bold(name),
            compColor(completeness + '%'),
            emptyColor(emptyRate + '%'),
            field.nullCount > 0 ? chalk.yellow(field.nullCount.toString()) : chalk.green('0'),
          ]);
        }

        console.log(createTable(['Field', 'Completeness', 'Empty Rate', 'Nulls'], qualityRows));

        // Cache stats
        if (options.cache !== false) {
          const cachePath = dsPath('stats-cache.json');
          fs.writeFileSync(cachePath, JSON.stringify(stats, null, 2));
        }
      } catch (err) {
        error(err.message);
        process.exit(1);
      }
    });
}
