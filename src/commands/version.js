import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import chalk from 'chalk';
import { readConfig, writeConfig, dsPath } from '../lib/config.js';
import { readJsonl, writeJsonl } from '../lib/jsonl.js';
import { success, error, info, header, createTable, formatNumber, formatBytes } from '../lib/format.js';

function computeFileHash(filePath) {
  const content = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(content).digest('hex').slice(0, 12);
}

export function registerVersion(program) {
  program
    .command('version')
    .description('Tag the current dataset state with a version')
    .argument('<tag>', 'Version tag (e.g., v1.0, cleaned, final)')
    .option('-m, --message <msg>', 'Version description')
    .action(async (tag, options) => {
      try {
        const config = readConfig();

        if (config.currentFiles.length === 0) {
          info('No files in dataset to version.');
          return;
        }

        // Create version snapshot
        const versionsDir = dsPath('versions');
        const versionDir = path.join(versionsDir, tag);

        if (fs.existsSync(versionDir)) {
          error(`Version "${tag}" already exists. Choose a different tag.`);
          process.exit(1);
        }

        fs.mkdirSync(versionDir, { recursive: true });

        // Copy all current files into version directory
        const fileManifest = [];
        let totalRecords = 0;
        let totalSize = 0;

        for (const filePath of config.currentFiles) {
          if (!fs.existsSync(filePath)) continue;

          const basename = path.basename(filePath);
          const destPath = path.join(versionDir, basename);
          fs.copyFileSync(filePath, destPath);

          const records = await readJsonl(filePath);
          const size = fs.statSync(filePath).size;

          fileManifest.push({
            name: basename,
            records: records.length,
            size,
            hash: computeFileHash(filePath),
          });

          totalRecords += records.length;
          totalSize += size;
        }

        // Write version metadata
        const versionMeta = {
          tag,
          message: options.message || '',
          createdAt: new Date().toISOString(),
          totalRecords,
          totalSize,
          files: fileManifest,
        };

        fs.writeFileSync(
          path.join(versionDir, '_metadata.json'),
          JSON.stringify(versionMeta, null, 2) + '\n'
        );

        // Display
        header(`Version: ${tag}`);

        const rows = fileManifest.map((f) => [
          chalk.dim(f.name),
          formatNumber(f.records),
          formatBytes(f.size),
          chalk.dim(f.hash),
        ]);

        console.log(createTable(['File', 'Records', 'Size', 'Hash'], rows));

        success(`Tagged version ${chalk.bold.cyan(tag)} (${formatNumber(totalRecords)} records, ${formatBytes(totalSize)})`);
        if (options.message) {
          info(`Message: ${options.message}`);
        }
      } catch (err) {
        error(err.message);
        process.exit(1);
      }
    });
}
