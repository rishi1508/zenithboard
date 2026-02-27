# ⚡ ZenithBoard

Your personal command center for task and project management.

Built by **Zenith** for **Rishi**.

## Features

- 📊 **Dashboard** — Overview of tasks, priorities, quick stats
- ✅ **Task Management** — Create, edit, prioritize, complete tasks
- 📁 **Project Organization** — Group tasks by project
- 🎨 **Modern UI** — Dark theme, smooth animations, professional design
- 💾 **Persistent Storage** — SQLite database, data persists across sessions

## Quick Start

```bash
# Start both server and client
npm run dev

# Server runs on: http://localhost:3001
# Client runs on: http://localhost:5173
```

## Tech Stack

- **Frontend:** React + TypeScript + Tailwind CSS + Vite
- **Backend:** Node.js + Express
- **Database:** SQLite (better-sqlite3)
- **Icons:** Lucide React

## Project Structure

```
zenithboard/
├── client/           # React frontend
│   ├── src/
│   │   ├── App.tsx   # Main application
│   │   ├── api.ts    # API client
│   │   ├── types.ts  # TypeScript types
│   │   └── index.css # Tailwind styles
│   └── ...
├── server/           # Express backend
│   ├── index.js      # API server
│   └── zenithboard.db # SQLite database
└── package.json
```

## Backup & Restore

```bash
# Create a database backup
./scripts/backup.sh
# Backups stored in ./backups/ with timestamps
# Automatically keeps last 10 backups

# Restore from a backup
./scripts/restore.sh
# Interactive selection of available backups
# Creates safety backup before restoring
```

## Roadmap

- [x] Due date display & overdue highlighting
- [x] Tags and filtering
- [x] Keyboard shortcuts (⌘K search, ⌘T task, ⌘I idea, 1-7 nav)
- [x] Zenith chat integration
- [x] Analytics dashboard
- [x] Time tracking (estimated/actual, time logs)
- [x] Focus Mode with Pomodoro timer (25/5 work/break cycles)
- [x] Due date reminders (API endpoint ready, cron pending)
- [x] Data export (CSV export for tasks, ideas, or all)
- [x] Recurring tasks (daily/weekly/monthly templates)
- [x] Due date quick filters (Today/Week/Overdue/No Date)
- [x] Bulk task actions (select multiple, complete/delete)
- [x] Weekly Summary (productivity review with insights)
- [x] Voice capture for ideas (Web Speech API)
- [ ] GitLab integration

---

*Continuously improved. Built to last.*
