import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { dsPath } from '../lib/config.js';
import { success, error, info, formatNumber, formatBytes } from '../lib/format.js';

export function registerExport(program) {
  program
    .command('export')
    .description('Export a tagged version to a directory')
    .argument('<version>', 'Version tag to export')
    .option('-o, --output <dir>', 'Output directory', '.')
    .action(async (version, options) => {
      try {
        const versionDir = dsPath('versions', version);

        if (!fs.existsSync(versionDir)) {
          error(`Version "${version}" not found. Run \`ds list\` to see available versions.`);
          process.exit(1);
        }

        const metaPath = path.join(versionDir, '_metadata.json');
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));

        const outputDir = path.resolve(options.output);
        fs.mkdirSync(outputDir, { recursive: true });

        let totalCopied = 0;

        for (const file of meta.files) {
          const srcPath = path.join(versionDir, file.name);
          const destPath = path.join(outputDir, file.name);

          if (!fs.existsSync(srcPath)) {
            error(`Missing file in version: ${file.name}`);
            continue;
          }

          fs.copyFileSync(srcPath, destPath);
          totalCopied++;
          info(`Exported ${chalk.bold(file.name)} (${formatNumber(file.records)} records)`);
        }

        console.log();
        success(
          `Exported version ${chalk.bold.cyan(version)} → ${chalk.dim(outputDir)} ` +
          `(${totalCopied} files, ${formatNumber(meta.totalRecords)} records, ${formatBytes(meta.totalSize)})`
        );
      } catch (err) {
        error(err.message);
        process.exit(1);
      }
    });
}
