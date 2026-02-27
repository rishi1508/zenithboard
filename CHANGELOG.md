# Changelog

All notable changes to ZenithBoard are documented here.

## [Unreleased]

### Added - Voice Capture for Ideas 🎤
- **Voice Input** — Click the microphone icon in the Idea modal to speak your idea
- **Real-time Transcription** — Uses browser's Web Speech API (Chrome/Edge)
- **Visual Feedback** — Pulsing indicator while listening, interim transcript preview
- **Auto-fill** — Captured text automatically fills the title field
- Works without any external API keys or services

### Added - Weekly Summary View
- **Weekly Summary** — Full productivity review for the current week
- **Key Metrics** — Completed tasks, time tracked, tasks created, completion rate
- **Week-over-Week** — Percentage comparison vs last week
- **Daily Activity Chart** — Visual bar chart showing completions Mon-Sun
- **Priority Breakdown** — Distribution of completed tasks by priority
- **Upcoming Deadlines** — Tasks due later this week
- **Overdue Alert** — Highlights tasks that became overdue this week
- **Accomplishments List** — Shows completed tasks with time spent
- **Dynamic Insights** — Smart tips based on your productivity patterns
- Access via sidebar or keyboard shortcut `7`

### Added - Due Date Filters & Bulk Actions
- **Due Date Quick Filters** — Filter tasks by: Today, This Week, Overdue, No Date
- **Bulk Task Selection** — Checkbox on each task card for multi-select
- **Bulk Action Bar** — Appears when tasks selected with:
  - Selected count display
  - Clear selection / Select All buttons
  - Mark Complete (batch complete selected tasks)
  - Delete (batch delete with confirmation)
- Visual feedback: selected tasks show indigo ring highlight

### Added - Recurring Tasks ⚡
- **Task Templates** — Create recurring task templates that auto-generate tasks
- **Recurrence Types** — Daily, weekly (specific days), or monthly (specific dates)
- **Smart Generation** — Only generates tasks that haven't been created for today
- **Pause/Resume** — Temporarily disable recurring tasks without deleting
- **Generate Now** — Manual trigger to create due tasks immediately
- **Full CRUD** — Create, edit, delete templates with all task options
- New "Recurring" section in sidebar navigation

### Added - Data Export
- **Export to CSV** — Download tasks, ideas, or all data
- Hover dropdown in sidebar with export options
- Exports include: title, description, status, priority, dates, tags, time tracking
- Proper CSV escaping for special characters
- Timestamped filenames for version tracking

### Planned
- GitLab integration (view issues/MRs, sync with tasks)

---

## [2.1.0] - 2026-01-31

### Added - Focus Mode
- **Pomodoro Timer** — Full-screen distraction-free focus mode
- 25/5 work/break cycles with visual progress ring
- Auto time logging when sessions complete
- Sound notifications (toggleable mute)
- Session counter showing completed pomodoros 🍅
- Skip break option for continuous flow
- Quick actions: Mark Complete, Exit Focus
- Access via 🎯 button on active tasks

### Added - Time Tracking
- **Estimated time** field on tasks
- **Time logging** with quick presets (15m, 30m, 1h, etc.)
- Time badge on task cards showing logged/estimated
- Orange indicator when over estimate
- Optional notes on time entries
- Analytics section with:
  - Total time logged
  - Today's time / This week's time
  - Tasks tracked count
  - Estimate accuracy stats

### Added - Analytics Dashboard
- **Overview cards**: Completion rate, streak, active tasks, Zenith tasks
- **Weekly activity chart**: Bar chart of completed vs created tasks
- **Task distribution**: Status and priority breakdowns
- **Recent completions**: Last 5 completed tasks
- **Project progress**: Per-project completion with progress bars
- Access via sidebar or keyboard shortcut `6`

### Added - Tags & Filtering
- **Tag input component** for task modal
- Add tags via Enter, comma, or space
- **Tag filter chips** in TasksView
- Tags displayed as colored pills on task cards
- Search now includes tags

### Added - Task Reminders API
- `GET /api/reminders/tasks` endpoint returning:
  - Overdue tasks
  - Due today / Due tomorrow
  - High priority tasks without due dates
  - Summary with `needsAttention` flag

---

## [2.0.5] - 2026-01-31

### Added - Keyboard Shortcuts
- `⌘/Ctrl + K` — Focus search
- `⌘/Ctrl + T` — New task modal
- `⌘/Ctrl + I` — New idea modal
- `1-6` — Navigate views (Dashboard/Tasks/Projects/Ideas/Chat/Analytics)
- `Escape` — Close any modal
- Shortcuts hint in sidebar footer

### Added - Toast Notifications
- Action feedback for task operations
- Auto-dismiss after 3 seconds
- Slide-in animation

### Added - Due Date Display
- Due date badge on task cards (Today, Tomorrow, In 3 days, etc.)
- Overdue tasks highlighted with red border/background
- Overdue count in TasksView header
- Dashboard alert banner for overdue tasks

### Improved - Search
- Now matches title, description, AND project name

### Added - Financial Goal Quick-Add
- Deposit button on savings goals
- Quick-add modal with preset amounts (₹1000, ₹5000, ₹10000)

---

## [2.0.4] - 2026-01-31

### Fixed - GoalsView Dynamic Tailwind Classes
- **Issue:** Dynamic classes like `bg-${color}-500/20` don't work (Tailwind purges them)
- **Fix:** Created `getCategoryColorClasses()` returning static class objects

### Fixed - HabitsView Delete Button
- **Issue:** Delete button used `group-hover:opacity-100` but parent lacked `group` class
- **Fix:** Added `group` class to parent habit item div

### Fixed - FitnessView Calendar Alignment
- **Issue:** 28-day grid didn't align to week days
- **Fix:** Rewrote `generateCalendar()` to:
  - Find Monday before start date
  - Generate 35 days (5 weeks)
  - Mark future dates differently
  - Proper Mon-Sun alignment

---

## [2.0.0] - 2026-01-30

### Added - Major Features
- **Ideas Manager** — Capture ideas by category (Product, Automation, Learning, etc.)
- **Chat with Zenith** — In-app chat, messages saved for async response
- **Auto-population API** — Zenith can create tasks/ideas via API
- **Bot icon** — Shows which items were created by Zenith

### Added - Additional Views
- **GoalsView** — Goals tracking with categories and progress
- **HabitsView** — Habit tracking with streaks
- **FitnessView** — Workout logging with calendar view
- **FinanceView** — Budget tracking, expenses, savings goals

### Technical
- Electron desktop app packaging
- SQLite database for persistence
- WebSocket-like chat polling system

---

## [1.0.0] - 2026-01-30

### Initial Release
- **Dashboard** — Overview stats, recent tasks
- **Tasks** — CRUD operations, priorities (urgent/high/medium/low), statuses (todo/in_progress/done)
- **Projects** — Organize tasks by project with colors
- **Modern UI** — Dark theme, Tailwind CSS, smooth animations

### Technical
- React + TypeScript + Vite frontend
- Express + SQLite backend
- Lucide React icons

---

*Built by Zenith ⚡ for Rishi*
