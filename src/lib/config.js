import fs from 'node:fs';
import path from 'node:path';

const DS_DIR = '.dataset';
const CONFIG_FILE = 'config.json';
const DATA_DIR = 'data';
const VERSIONS_DIR = 'versions';
const SPLITS_DIR = 'splits';

/**
 * Find the .dataset root by walking up from cwd.
 * Returns the project root (parent of .dataset) or null.
 */
export function findProjectRoot(startDir = process.cwd()) {
  let dir = path.resolve(startDir);
  while (true) {
    if (fs.existsSync(path.join(dir, DS_DIR))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * Resolve paths relative to the project's .dataset directory.
 */
export function dsPath(...segments) {
  const root = findProjectRoot();
  if (!root) {
    throw new Error('Not a dataset-studio project. Run `ds init` first.');
  }
  return path.join(root, DS_DIR, ...segments);
}

/**
 * Resolve paths relative to the project root.
 */
export function projectPath(...segments) {
  const root = findProjectRoot();
  if (!root) {
    throw new Error('Not a dataset-studio project. Run `ds init` first.');
  }
  return path.join(root, ...segments);
}

/**
 * Read the project config.
 */
export function readConfig() {
  const configPath = dsPath(CONFIG_FILE);
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

/**
 * Write the project config.
 */
export function writeConfig(config) {
  const configPath = dsPath(CONFIG_FILE);
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
}

/**
 * Initialize a new dataset project in the given directory.
 */
export function initProject(dir = process.cwd(), name) {
  const dsDir = path.join(dir, DS_DIR);
  if (fs.existsSync(dsDir)) {
    throw new Error('Dataset project already initialized in this directory.');
  }

  fs.mkdirSync(path.join(dsDir, DATA_DIR), { recursive: true });
  fs.mkdirSync(path.join(dsDir, VERSIONS_DIR), { recursive: true });
  fs.mkdirSync(path.join(dsDir, SPLITS_DIR), { recursive: true });

  const config = {
    name: name || path.basename(dir),
    version: '1.0.0',
    created: new Date().toISOString(),
    sources: [],
    currentFiles: [],
  };

  fs.writeFileSync(
    path.join(dsDir, CONFIG_FILE),
    JSON.stringify(config, null, 2) + '\n'
  );

  // Add .dataset to .gitignore if not already there
  const gitignorePath = path.join(dir, '.gitignore');
  const gitignoreEntry = '.dataset/';
  if (fs.existsSync(gitignorePath)) {
    const content = fs.readFileSync(gitignorePath, 'utf-8');
    if (!content.includes(gitignoreEntry)) {
      fs.appendFileSync(gitignorePath, '\n' + gitignoreEntry + '\n');
    }
  } else {
    fs.writeFileSync(gitignorePath, gitignoreEntry + '\n');
  }

  return config;
}

export { DS_DIR, DATA_DIR, VERSIONS_DIR, SPLITS_DIR };
