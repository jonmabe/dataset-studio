import crypto from 'node:crypto';
import stringify from 'fast-json-stable-stringify';

/**
 * Compute a stable SHA-256 hash for a JSON record.
 * Uses deterministic key ordering via fast-json-stable-stringify.
 */
export function hashRecord(record) {
  const normalized = stringify(record);
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

/**
 * Compute a hash for a specific set of fields.
 */
export function hashFields(record, fields) {
  const subset = {};
  for (const f of fields) {
    if (record[f] !== undefined) {
      subset[f] = record[f];
    }
  }
  return hashRecord(subset);
}

/**
 * Compute a content-based fingerprint for fuzzy matching.
 * Concatenates all string values, lowercases, strips punctuation,
 * then hashes the result.
 */
export function contentFingerprint(record) {
  const parts = [];
  for (const value of Object.values(record)) {
    if (typeof value === 'string') {
      parts.push(value.toLowerCase().replace(/[^\w\s]/g, '').trim());
    }
  }
  const content = parts.join(' ');
  return crypto.createHash('sha256').update(content).digest('hex');
}
