import chalk from 'chalk';
import { initProject } from '../lib/config.js';
import { success } from '../lib/format.js';

export function registerInit(program) {
  program
    .command('init')
    .description('Initialize a new dataset project')
    .option('-n, --name <name>', 'Project name')
    .action((options) => {
      try {
        const config = initProject(process.cwd(), options.name);
        console.log();
        console.log(chalk.bold('  Dataset Studio initialized!'));
        console.log();
        success(`Project: ${chalk.cyan(config.name)}`);
        success(`Directory: ${chalk.dim('.dataset/')}`);
        console.log();
        console.log(chalk.dim('  Next steps:'));
        console.log(chalk.dim('    ds add <file.jsonl>   Add a dataset file'));
        console.log(chalk.dim('    ds stats              View dataset statistics'));
        console.log(chalk.dim('    ds validate           Validate dataset quality'));
        console.log();
      } catch (err) {
        console.error(chalk.red('Error:'), err.message);
        process.exit(1);
      }
    });
}
