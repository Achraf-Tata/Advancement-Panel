# Gym Management System - Refactoring Advancement Panel

Interactive task tracker for collaborating on the Gym Management System refactoring project.

## Structure

- `index.html` - Application shell
- `css/styles.css` - Lively palette theme, layout, cards, and guidance panels
- `js/data/sections-core.js` - Architecture, SOLID Principles, and Pragmatic Principles
- `js/data/sections-patterns.js` - 20 GoF Design Patterns (5 Creational, 7 Structural, 8 Behavioral)
- `js/data/sections-engineering.js` - Metrics, Security, Testing, REST API, Docker, CI/CD, and UML
- `js/state/store.js` - State management, filters, localStorage persistence, and JSON/Markdown import-export
- `js/ui/renderer.js` - DOM rendering and toast notifications
- `js/app.js` - Event wiring and startup

## Features

- Task statuses: `Missing`, `Working On It`, and `Done`
- Expandable implementation guidance (`What to do`, `How to implement it`, `Files Involved`) and per-task notes
- Assignee tracking and multi-dimensional filtering (status, priority, section, assignee, full-text search)
- Automatic persistence in browser `localStorage`
- JSON export/import for syncing progress with your partner and Markdown report export

## Syncing Between Team Members

1. Click `Export JSON` to download `refactoring-advancement.json`.
2. Commit and push `refactoring-advancement.json` to the repository.
3. Your partner pulls the latest file and clicks `Import JSON` in the sidebar.
