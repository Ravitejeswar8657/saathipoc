# Saathi - POC

**AI-assisted constituency engagement system for an MP managing ~30,000 contacts with 20 hrs/week.**

This POC demonstrates the working algorithm + UI for a Guntur Lok Sabha constituency office.

---

## How to run

### Option 1: Open the file (simplest)
Just open `saathi.html` in any modern browser. That's it. No build, no server, no install.

### Option 2: Local server (slightly safer for fonts)
```bash
cd saathi/
python3 -m http.server 8000
# open http://localhost:8000/saathi.html
```

### Option 3: Deploy to share
Drag `saathi.html` to https://app.netlify.com/drop — gets you a shareable URL in 30 seconds.

---

## What's in the box

- **`saathi.html`** — the entire POC, single self-contained file (~325 KB). React + Tailwind via CDN, data embedded.
- **`generate_data.py`** — synthetic data generator (100 Guntur contacts, 507 interactions, 120 grievances, etc.)
- **`scoring_engine.py`** — the brain: PPS computation, issue clustering, emerging leader detection, coverage analysis.
- **`data.json`** — raw generated data
- **`dashboard.json`** — pre-computed scored payload that the UI consumes
- **`build.py`** — bundler that combines the shell HTML + data + React app into `saathi.html`
- **`app_shell.html`** + **`app.jsx`** — the un-bundled source for the UI

To regenerate everything:
```bash
python3 generate_data.py    # creates data.json
python3 scoring_engine.py   # creates dashboard.json
python3 build.py            # creates saathi.html
```

---

## Navigation

The dashboard has 7 sections in the left sidebar:

1. **Today's Brief** — the daily 10 contacts to engage, with one-line context per contact
2. **Contacts** — full list of 100 (production target: 30k), filterable and sortable
3. **Issue Radar** — clustered grievances by topic × mandal, ranked by heat (velocity)
4. **Emerging Leaders** — bottom-up signal detection, finds tomorrow's allies
5. **Coverage Map** — mandal-by-mandal relationship freshness across all 7 assembly segments
6. **Time Budget** — the MP's 20 hours/week visualized, with optimizer suggestions
7. **Algorithm** — full methodology, formulas, weights, design principles, scaling plan

Plus:
- **Preview MP View** button (bottom of sidebar) — opens the read-only mobile mockup the MP sees
- Click any contact anywhere to open a slide-in detail panel with full context + live AI brief

---

## The "live AI" feature

In any contact's detail panel, click **"Generate live with Claude ✨"** to call the Claude API directly
and generate a fresh briefing. If the API isn't reachable (CORS, no key, etc.), it falls back to
the pre-generated template briefing automatically.

---

## Demo path (5 min)

1. Open dashboard → land on Today's Brief
2. Point at the top contact's score components and drivers → click → side panel opens
3. Highlight "Why now" briefing → click "Generate live" → AI briefing replaces the template
4. Show reciprocity ledger, grievances, interaction history in the panel
5. Sidebar → Issue Radar → call out Sattenapalli pension delays as a "rising" cluster
6. Sidebar → Emerging Leaders → show Venkatesh Babu with signal evidence
7. Sidebar → Coverage Map → point at critical mandals (red cells)
8. Sidebar → Time Budget → show 11.5/20 used, free slots, optimizer suggestions
9. Bottom of sidebar → Preview MP View → show the mobile briefing
10. Sidebar → Algorithm → for the methodology deep-dive
