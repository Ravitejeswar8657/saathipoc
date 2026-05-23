"""Combine shell HTML + dashboard JSON + React app into a single deployable file."""
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

with open(BASE_DIR / 'app_shell.html', encoding='utf-8') as f:
    shell = f.read()

with open(BASE_DIR / 'dashboard.json', encoding='utf-8') as f:
    data_json = f.read()

with open(BASE_DIR / 'app.jsx', encoding='utf-8') as f:
    app_code = f.read()

# Inject using replace, not f-string, to avoid escaping headaches.
final = shell.replace('__DATA_PLACEHOLDER__', data_json)
final = final.replace('__APP_PLACEHOLDER__', app_code)

with open(BASE_DIR / 'saathi.html', 'w', encoding='utf-8') as f:
    f.write(final)

print(f"OK Built saathi.html ({len(final):,} chars, {len(final)/1024:.1f} KB)")
