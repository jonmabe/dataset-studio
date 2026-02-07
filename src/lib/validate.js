import { hashRecord, contentFingerprint } from './hash.js';

/**
 * Validate a dataset and return a report of issues.
 */
export function validateDataset(records) {
  const issues = [];
  const hashes = new Map();
  const fingerprints = new Map();

  // Infer schema from first record
  const schemaFields = records.length > 0 ? Object.keys(records[0]) : [];
  const schemaTypes = {};
  if (records.length > 0) {
    for (const [key, value] of Object.entries(records[0])) {
      schemaTypes[key] = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
    }
  }

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const idx = i + 1;

    // Check for exact duplicates
    const hash = hashRecord(record);
    if (hashes.has(hash)) {
      issues.push({
        type: 'duplicate',
        severity: 'error',
        line: idx,
        message: `Exact duplicate of record ${hashes.get(hash)}`,
      });
    } else {
      hashes.set(hash, idx);
    }

    // Check for near-duplicates via content fingerprint
    const fp = contentFingerprint(record);
    if (fingerprints.has(fp) && !hashes.has(hash)) {
      issues.push({
        type: 'near-duplicate',
        severity: 'warning',
        line: idx,
        message: `Near-duplicate of record ${fingerprints.get(fp)} (same content after normalization)`,
      });
    } else if (!fingerprints.has(fp)) {
      fingerprints.set(fp, idx);
    }

    // Schema consistency: check for missing fields
    for (const field of schemaFields) {
      if (!(field in record)) {
        issues.push({
          type: 'missing-field',
          severity: 'warning',
          line: idx,
          message: `Missing field "${field}"`,
        });
      }
    }

    // Check for extra fields not in schema
    for (const field of Object.keys(record)) {
      if (!schemaFields.includes(field)) {
        issues.push({
          type: 'extra-field',
          severity: 'info',
          line: idx,
          message: `Extra field "${field}" not in base schema`,
        });
      }
    }

    // Type consistency
    for (const [key, value] of Object.entries(record)) {
      if (schemaTypes[key]) {
        const currentType = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
        if (currentType !== schemaTypes[key] && currentType !== 'null') {
          issues.push({
            type: 'type-mismatch',
            severity: 'warning',
            line: idx,
            message: `Field "${key}" is "${currentType}", expected "${schemaTypes[key]}"`,
          });
        }
      }
    }

    // Quality checks
    for (const [key, value] of Object.entries(record)) {
      if (typeof value === 'string') {
        if (value.trim() === '') {
          issues.push({
            type: 'empty-string',
            severity: 'warning',
            line: idx,
            message: `Field "${key}" is an empty string`,
          });
        }
        if (value.length > 100000) {
          issues.push({
            type: 'long-string',
            severity: 'info',
            line: idx,
            message: `Field "${key}" is very long (${value.length} chars)`,
          });
        }
      }
    }
  }

  // Summary
  const summary = {
    totalRecords: records.length,
    totalIssues: issues.length,
    errors: issues.filter((i) => i.severity === 'error').length,
    warnings: issues.filter((i) => i.severity === 'warning').length,
    info: issues.filter((i) => i.severity === 'info').length,
    duplicates: hashes.size < records.length ? records.length - hashes.size : 0,
  };

  return { issues, summary };
}
