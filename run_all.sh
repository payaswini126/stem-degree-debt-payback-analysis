#!/usr/bin/env bash
# Rebuild everything from the raw College Scorecard file.
set -euo pipefail
cd "$(dirname "$0")"
python scripts/00_download.py
python scripts/01_clean.py
python scripts/02_run_sql.py
python scripts/03_analysis.py
python scripts/04_export_site.py
