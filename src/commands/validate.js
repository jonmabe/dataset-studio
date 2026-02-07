import fs from 'node:fs';
import chalk from 'chalk';
import { readConfig } from '../lib/config.js';
import { readJsonl } from '../lib/jsonl.js';
import { validateDataset } from '../lib/validate.js';
import { createTable, header, severityBadge, success, error, info, formatNumber } from '../lib/format.js';

export function registerValidate(program) {
  program
    .command('validate')
    .description('Validate dataset for duplicates, schema issues, and quality problems')
    .option('-f, --file <file>', 'Validate a specific file')
    .option('--limit <n>', 'Max issues to display', '50')
    .action(async (options) => {
      try {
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
          info('No records to validate.');
          return;
        }

        info(`Validating ${formatNumber(allRecords.length)} records...`);
        console.log();

        const report = validateDataset(allRecords);

        // Summary
        header('Validation Summary');

        const summaryRows = [
          [chalk.dim('Total records'), formatNumber(report.summary.totalRecords)],
          [chalk.dim('Total issues'), report.summary.totalIssues > 0
            ? chalk.red.bold(formatNumber(report.summary.totalIssues))
            : chalk.green.bold('0')],
          [chalk.dim('Errors'), report.summary.errors > 0
            ? chalk.red(formatNumber(report.summary.errors))
            : chalk.green('0')],
          [chalk.dim('Warnings'), report.summary.warnings > 0
            ? chalk.yellow(formatNumber(report.summary.warnings))
            : chalk.green('0')],
          [chalk.dim('Info'), chalk.blue(formatNumber(report.summary.info))],
        ];

        console.log(createTable(['Metric', 'Value'], summaryRows));

        // Issues breakdown by type
        if (report.issues.length > 0) {
          header('Issues by Type');

          const typeCounts = {};
          for (const issue of report.issues) {
            typeCounts[issue.type] = (typeCounts[issue.type] || 0) + 1;
          }

          const typeRows = Object.entries(typeCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([type, count]) => [chalk.bold(type), formatNumber(count)]);

          console.log(createTable(['Issue Type', 'Count'], typeRows));

          // Detailed issues
          header('Issue Details');

          const limit = parseInt(options.limit, 10);
          const shown = report.issues.slice(0, limit);

          const issueRows = shown.map((issue) => [
            severityBadge(issue.severity),
            chalk.dim(`#${issue.line}`),
            issue.type,
            issue.message,
          ]);

          console.log(createTable(['Severity', 'Line', 'Type', 'Message'], issueRows));

          if (report.issues.length > limit) {
            info(`Showing ${limit} of ${formatNumber(report.issues.length)} issues. Use --limit to show more.`);
          }
        } else {
          console.log();
          success('No issues found! Dataset looks clean.');
        }
      } catch (err) {
        error(err.message);
        process.exit(1);
      }
    });
}
