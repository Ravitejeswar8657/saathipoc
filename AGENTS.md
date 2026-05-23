# Repository Guidelines

## Project Structure & Module Organization

This repository contains a compact Saathi proof of concept under `saathi/`.

- `saathi/app.jsx` contains the React UI source.
- `saathi/app_shell.html` is the HTML wrapper with data and app placeholders.
- `saathi/generate_data.py` creates synthetic constituency data in `data.json`.
- `saathi/scoring_engine.py` computes PPS scores, issue velocity, coverage, and `dashboard.json`.
- `saathi/build.py` bundles the shell, dashboard data, and React app into the deployable `saathi.html`.
- `saathi/saathi.html` is the self-contained browser demo.

No test directory exists yet; use `saathi/tests/` when adding one.

## Build, Test, and Development Commands

Run commands from `saathi/`.

```bash
python3 -m http.server 8000
```

Serves the static demo locally at `http://localhost:8000/saathi.html`.

```bash
python3 generate_data.py
python3 scoring_engine.py
python3 build.py
```

Regenerates `data.json`, recomputes `dashboard.json`, and rebuilds `saathi.html`.

You can also open `saathi/saathi.html` directly in a modern browser for quick review.

## Coding Style & Naming Conventions

Python code uses 4-space indentation, descriptive snake_case functions, and module-level constants such as `WEIGHTS` and `GEOGRAPHY`. Keep generated JSON keys stable because the React app reads them directly.

The React source is plain JSX loaded in the browser. Use functional components in PascalCase, helper functions in camelCase, and compact utility objects for labels, colors, and icons. Existing styling uses Tailwind classes from the shell; prefer extending those patterns instead of adding unrelated CSS conventions.

## Testing Guidelines

No automated test framework is configured yet. For scoring changes, add focused Python tests with `pytest` under `saathi/tests/`, using deterministic inputs rather than relying only on generated data. Name files `test_<module>.py`.

Until tests exist, verify by regenerating artifacts and opening `saathi.html`. Check that Today's Brief, Contacts, Issue Radar, Emerging Leaders, Coverage Map, and Time Budget render without console errors.

## Commit & Pull Request Guidelines

This checkout does not include Git history, so use concise conventional-style commits such as `feat: add coverage filters` or `fix: stabilize PPS scoring`.

Pull requests should include purpose, key files changed, regeneration steps run, and screenshots or recordings for UI changes. Call out intentional updates to generated files (`data.json`, `dashboard.json`, `saathi.html`).

## Security & Configuration Tips

Do not commit real contact data, phone numbers, API keys, or live political intelligence. Keep demo data synthetic. If integrating live AI calls, route secrets through a backend or environment configuration rather than embedding them in `app.jsx` or `saathi.html`.
