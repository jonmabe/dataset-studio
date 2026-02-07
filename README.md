# Dataset Studio

**Dataset curation and versioning CLI for ML training data**

`ds` is a command-line tool for managing JSONL datasets used in machine learning training. It provides quality checks, deduplication, versioning, splits, and more — everything you need to curate production-ready training data.

## Features

- 📊 **Statistics** — Field distribution, length stats, type analysis
- ✅ **Validation** — Detect duplicates, schema issues, quality problems
- 🔄 **Deduplication** — Hash-based and semantic deduping
- ✂️ **Splits** — Create train/val/test splits with configurable ratios
- 🔀 **Merge** — Combine multiple datasets intelligently
- 🏷️ **Versioning** — Tag and track dataset versions
- 🎲 **Sampling** — Inspect random samples from your data
- 📦 **Export** — Export tagged versions for training

## Installation

```bash
npm install -g dataset-studio
```

Or use locally:

```bash
git clone https://github.com/jonmabe/dataset-studio
cd dataset-studio
npm install
npm link  # Or use: node src/cli.js
```

## Quick Start

```bash
# Initialize a dataset project
ds init --name my-dataset

# Add JSONL files
ds add data/conversations.jsonl

# View statistics
ds stats

# Validate quality
ds validate

# Remove duplicates
ds dedupe

# Create train/val/test splits (70/15/15)
ds split 0.7,0.15,0.15

# Tag a version
ds version v1.0

# List all versions
ds list

# Export a version
ds export v1.0 --output ./exported

# Sample random entries
ds sample 5
```

## Commands

### `ds init`
Initialize a new dataset project. Creates `.dataset/` directory for metadata.

**Options:**
- `-n, --name <name>` — Project name

### `ds add <file>`
Add a JSONL file to the dataset.

**Arguments:**
- `<file>` — Path to JSONL file

### `ds stats`
Show dataset statistics including size, field distribution, and value analysis.

### `ds validate`
Run quality checks to detect duplicates, schema inconsistencies, and data issues.

### `ds dedupe`
Remove duplicate entries from the dataset.

**Options:**
- `--semantic` — Use semantic similarity for deduplication (requires embeddings)
- `--threshold <n>` — Similarity threshold (0-1, default: 0.95)

### `ds split <ratio>`
Create train/validation/test splits.

**Arguments:**
- `<ratio>` — Split ratios (e.g., `0.7,0.15,0.15` for 70/15/15)

**Options:**
- `--shuffle` — Shuffle data before splitting (default: true)
- `--seed <n>` — Random seed for reproducibility

### `ds merge <files...>`
Merge multiple JSONL files into the dataset.

**Arguments:**
- `<files...>` — JSONL files to merge

**Options:**
- `--dedupe` — Remove duplicates after merging

### `ds version <tag>`
Tag the current dataset state as a version.

**Arguments:**
- `<tag>` — Version tag (e.g., v1.0, 2024-02-07)

### `ds list`
List all tagged dataset versions.

### `ds export <version>`
Export a tagged version.

**Arguments:**
- `<version>` — Version tag to export

**Options:**
- `-o, --output <dir>` — Output directory (default: `./export`)

### `ds sample <n>`
Show random samples from the dataset.

**Arguments:**
- `<n>` — Number of samples to show (default: 3)

## Dataset Structure

Dataset Studio stores metadata in the `.dataset/` directory:

```
.dataset/
├── config.json       # Project configuration
├── data/             # JSONL data files
├── versions/         # Tagged version snapshots
├── splits/           # Train/val/test splits
└── cache/            # Stats and validation cache
```

## Data Format

Dataset Studio works with JSONL (JSON Lines) files. Each line is a valid JSON object:

```jsonl
{"prompt": "What is AI?", "response": "Artificial Intelligence is..."}
{"prompt": "Explain ML", "response": "Machine Learning is..."}
```

## Use Cases

- **LLM Fine-tuning** — Curate conversation datasets for language models
- **Classification** — Manage labeled training data
- **Synthetic Data** — Track and version generated datasets
- **Data Quality** — Ensure training data meets quality standards
- **Experiment Tracking** — Version datasets alongside model checkpoints

## Quality Metrics

Dataset Studio computes:
- **Duplicates** — Exact and near-duplicate detection
- **Schema consistency** — Field presence and types
- **Value distributions** — Unique values, length stats
- **Missing fields** — Identify incomplete records
- **Outliers** — Detect unusual entries

## Version Control

Unlike Git (designed for code), Dataset Studio is optimized for JSONL datasets:
- Fast hashing for duplicate detection
- Efficient storage of large files
- Split management (train/val/test)
- Quality metrics tracking
- Lightweight versioning (no full Git overhead)

## Examples

### Curating a Conversation Dataset

```bash
# Start fresh
ds init --name chat-dataset

# Add raw data
ds add raw/conversations-v1.jsonl
ds add raw/conversations-v2.jsonl

# Check quality
ds validate

# Remove duplicates
ds dedupe

# Create splits
ds split 0.8,0.1,0.1

# Tag for training
ds version train-v1.0

# Export for model training
ds export train-v1.0 --output ./training-data
```

### Merging Multiple Sources

```bash
ds init --name combined
ds merge source1.jsonl source2.jsonl source3.jsonl --dedupe
ds stats
ds version merged-v1
```

## Development

```bash
# Install dependencies
npm install

# Run locally
node src/cli.js --help

# Run tests
npm test
```

## License

MIT

## Author

Built with ☕ for ML practitioners who care about data quality.
