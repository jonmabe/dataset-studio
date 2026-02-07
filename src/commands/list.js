import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { dsPath } from '../lib/config.js';
import { header, createTable, formatNumber, formatBytes, info } from '../lib/format.js';

export function registerList(program) {
  program
    .command('list')
    .description('List all dataset versions')
    .action(async () => {
      try {
        const versionsDir = dsPath('versions');

        if (!fs.existsSync(versionsDir)) {
          info('No versions found. Use `ds version <tag>` to create one.');
          return;
        }

        const entries = fs.readdirSync(versionsDir, { withFileTypes: true })
          .filter((e) => e.isDirectory());

        if (entries.length === 0) {
          info('No versions found. Use `ds version <tag>` to create one.');
          return;
        }

        header('Dataset Versions');

        const rows = [];

        for (const entry of entries) {
          const metaPath = path.join(versionsDir, entry.name, '_metadata.json');
          if (!fs.existsSync(metaPath)) continue;

          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
          const date = new Date(meta.createdAt);
          const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();

          rows.push([
            chalk.bold.cyan(meta.tag),
            formatNumber(meta.totalRecords),
            formatBytes(meta.totalSize),
            meta.files.length.toString(),
            chalk.dim(dateStr),
            meta.message ? chalk.dim(meta.message) : chalk.dim('-'),
          ]);
        }

        // Sort by date descending
        rows.sort((a, b) => b[4].localeCompare(a[4]));

        console.log(createTable(
          ['Tag', 'Records', 'Size', 'Files', 'Created', 'Message'],
          rows
        ));

        info(`${rows.length} version(s) found`);
      } catch (err) {
        console.error(chalk.red('Error:'), err.message);
        process.exit(1);
      }
    });
}
