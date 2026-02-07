import fs from 'node:fs';
import readline from 'node:readline';

/**
 * Read a JSONL file and return an array of parsed objects.
 * Skips blank lines. Throws on malformed JSON with line info.
 */
export async function readJsonl(filePath) {
  const records = [];
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath),
    crlfDelay: Infinity,
  });

  let lineNum = 0;
  for await (const line of rl) {
    lineNum++;
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      records.push(JSON.parse(trimmed));
    } catch {
      throw new Error(`Invalid JSON at ${filePath}:${lineNum}: ${trimmed.slice(0, 80)}`);
    }
  }
  return records;
}

/**
 * Write an array of objects to a JSONL file.
 */
export function writeJsonl(filePath, records) {
  const lines = records.map((r) => JSON.stringify(r));
  fs.writeFileSync(filePath, lines.join('\n') + '\n');
}

/**
 * Stream-read a JSONL file, calling fn(record, lineNum) for each line.
 * Returns the total count.
 */
export async function streamJsonl(filePath, fn) {
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath),
    crlfDelay: Infinity,
  });

  let lineNum = 0;
  for await (const line of rl) {
    lineNum++;
    const trimmed = line.trim();
    if (!trimmed) continue;
    const record = JSON.parse(trimmed);
    await fn(record, lineNum);
  }
  return lineNum;
}

/**
 * Count lines in a JSONL file (fast, no parsing).
 */
export async function countLines(filePath) {
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath),
    crlfDelay: Infinity,
  });
  let count = 0;
  for await (const line of rl) {
    if (line.trim()) count++;
  }
  return count;
}
