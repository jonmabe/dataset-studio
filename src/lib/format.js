import chalk from 'chalk';
import Table from 'cli-table3';

/**
 * Create a styled table with the given headers and rows.
 */
export function createTable(headers, rows, options = {}) {
  const table = new Table({
    head: headers.map((h) => chalk.bold.cyan(h)),
    style: {
      head: [],
      border: ['gray'],
    },
    ...options,
  });

  for (const row of rows) {
    table.push(row);
  }

  return table.toString();
}

/**
 * Format a number with commas.
 */
export function formatNumber(n) {
  return n.toLocaleString();
}

/**
 * Format bytes to human-readable size.
 */
export function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(1) + ' ' + units[i];
}

/**
 * Severity-colored badge.
 */
export function severityBadge(severity) {
  switch (severity) {
    case 'error': return chalk.red.bold('ERROR');
    case 'warning': return chalk.yellow.bold('WARN');
    case 'info': return chalk.blue('INFO');
    default: return severity;
  }
}

/**
 * Print a success message.
 */
export function success(msg) {
  console.log(chalk.green('✓') + ' ' + msg);
}

/**
 * Print an error message.
 */
export function error(msg) {
  console.error(chalk.red('✗') + ' ' + msg);
}

/**
 * Print a warning message.
 */
export function warn(msg) {
  console.log(chalk.yellow('!') + ' ' + msg);
}

/**
 * Print an info message.
 */
export function info(msg) {
  console.log(chalk.blue('i') + ' ' + msg);
}

/**
 * Print a header/title.
 */
export function header(msg) {
  console.log();
  console.log(chalk.bold.underline(msg));
  console.log();
}

/**
 * Truncate a string to a max length.
 */
export function truncate(str, maxLen = 60) {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 3) + '...';
}
