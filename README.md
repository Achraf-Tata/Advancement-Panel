# Gym Management System - Refactoring Advancement Panel

Interactive task tracker for collaborating on the Gym Management System refactoring project.

## Structure

- `index.html` - Application shell
- `css/styles.css` - Lively palette theme, layout, cards, and guidance panels
- `js/data/sections-core.js` - Architecture, SOLID Principles, and Pragmatic Principles
- `js/data/sections-patterns.js` - 20 GoF Design Patterns (5 Creational, 7 Structural, 8 Behavioral)
- `js/data/sections-engineering.js` - Metrics, Security, Testing, REST API, Docker, CI/CD, and UML
- `js/state/store.js` - State management, filters, timestamped merging, localStorage persistence, and JSON/Markdown import-export
- `js/sync/github-sync.js` - Live GitHub Repository & Gist sync via the GitHub REST API
- `js/ui/renderer.js` - DOM rendering and toast notifications
- `js/app.js` - Event wiring and startup

## Features

- Task statuses: `Missing`, `Working On It`, and `Done`
- Live GitHub Sync (Repository file or Secret/Public Gist) with automatic push on edits, 20-second polling, and per-task timestamp merging
- Optional auto-assignment of your name when marking a task `Working On It`
- Expandable implementation guidance (`What to do`, `How to implement it`, `Files Involved`) and per-task notes
- Assignee tracking and multi-dimensional filtering (status, priority, section, assignee, full-text search)
- Automatic persistence in browser `localStorage`
- JSON export/import backup and Markdown report export

## Syncing Between Team Members

### Live Sync via GitHub (Recommended)
1. Click **GitHub Sync** in the sidebar (or the status pill in the top bar).
2. Choose **GitHub Repository** (defaults to `Achraf-Tata/Advancement-Panel`, branch `main`, `refactoring-advancement.json`) or **GitHub Gist** (you can click **Create Gist** and share the Gist ID).
3. Enter your name (optional, to auto-assign yourself when clicking `Working On It`) and a GitHub Personal Access Token (`Contents: Read & write` for Repo, or `gist` scope for Gist). Your token is stored only in your browser's `localStorage`.
4. Click **Save & Sync**. Changes will auto-push and partner updates will auto-pull every 20 seconds (or on demand via **Sync Now**).

### Manual JSON Fallback
1. Click `Export JSON` to download `refactoring-advancement.json`.
2. Commit and push `refactoring-advancement.json` to the repository.
3. Your partner pulls the latest file and clicks `Import JSON` in the sidebar.
