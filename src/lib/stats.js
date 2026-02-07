import { readJsonl } from './jsonl.js';

/**
 * Compute comprehensive stats for a dataset.
 */
export async function computeStats(records) {
  if (records.length === 0) {
    return { totalRecords: 0, fields: {} };
  }

  const fieldStats = {};

  for (const record of records) {
    for (const [key, value] of Object.entries(record)) {
      if (!fieldStats[key]) {
        fieldStats[key] = {
          count: 0,
          missing: 0,
          types: {},
          lengths: [],
          uniqueValues: new Set(),
          nullCount: 0,
          emptyCount: 0,
        };
      }
      const fs = fieldStats[key];
      fs.count++;

      const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
      fs.types[type] = (fs.types[type] || 0) + 1;

      if (value === null || value === undefined) {
        fs.nullCount++;
      } else if (value === '' || (Array.isArray(value) && value.length === 0)) {
        fs.emptyCount++;
      }

      if (typeof value === 'string') {
        fs.lengths.push(value.length);
        if (fs.uniqueValues.size < 1000) {
          fs.uniqueValues.add(value);
        }
      } else if (typeof value === 'number') {
        fs.lengths.push(value);
        if (fs.uniqueValues.size < 1000) {
          fs.uniqueValues.add(value);
        }
      }
    }
  }

  // Check for missing fields across all records
  const allFields = Object.keys(fieldStats);
  for (const record of records) {
    for (const field of allFields) {
      if (!(field in record)) {
        fieldStats[field].missing++;
      }
    }
  }

  // Compute summary statistics
  const result = {
    totalRecords: records.length,
    fields: {},
  };

  for (const [key, fs] of Object.entries(fieldStats)) {
    const field = {
      count: fs.count,
      missing: fs.missing,
      types: fs.types,
      nullCount: fs.nullCount,
      emptyCount: fs.emptyCount,
      uniqueCount: fs.uniqueValues.size,
    };

    if (fs.lengths.length > 0) {
      const sorted = fs.lengths.slice().sort((a, b) => a - b);
      field.min = sorted[0];
      field.max = sorted[sorted.length - 1];
      field.mean = +(sorted.reduce((s, v) => s + v, 0) / sorted.length).toFixed(2);
      field.median = sorted.length % 2 === 0
        ? +((sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2).toFixed(2)
        : sorted[Math.floor(sorted.length / 2)];
      field.p5 = sorted[Math.floor(sorted.length * 0.05)];
      field.p95 = sorted[Math.floor(sorted.length * 0.95)];
    }

    result.fields[key] = field;
  }

  return result;
}

/**
 * Compute stats from a file path.
 */
export async function computeStatsFromFile(filePath) {
  const records = await readJsonl(filePath);
  return computeStats(records);
}
