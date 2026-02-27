# ZenithBoard API Documentation

Base URL: `http://localhost:3001`

---

## Health Check

### GET /api/health
Returns server status and component health.

---

## Projects

### GET /api/projects
List all projects.

**Response:** `Project[]`

### POST /api/projects
Create a project.

**Body:**
```json
{ "name": "string", "description": "string?", "color": "string?" }
```

### PUT /api/projects/:id
Update a project.

### DELETE /api/projects/:id
Delete a project.

---

## Tasks

### GET /api/tasks
List all tasks with optional filters.

**Query params:**
- `status` — Filter by status (todo, in_progress, done)
- `priority` — Filter by priority (low, medium, high, urgent)
- `project_id` — Filter by project

**Response:** `Task[]`

### GET /api/tasks/:id
Get a single task.

### POST /api/tasks
Create a task.

**Body:**
```json
{
  "title": "string",
  "description": "string?",
  "status": "todo|in_progress|done",
  "priority": "low|medium|high|urgent",
  "project_id": "string?",
  "due_date": "ISO8601?",
  "tags": "string?",
  "estimated_minutes": "number?",
  "source": "user|zenith"
}
```

### PUT /api/tasks/:id
Update a task.

### PATCH /api/tasks/:id/status
Quick status update.

**Body:** `{ "status": "todo|in_progress|done" }`

### DELETE /api/tasks/:id
Delete a task.

---

## Time Tracking

### POST /api/tasks/:id/time
Log time to a task.

**Body:**
```json
{ "minutes": 30, "notes": "string?" }
```

### GET /api/tasks/:id/time
Get time logs for a task.

### PATCH /api/tasks/:id/estimate
Set estimated time.

**Body:** `{ "minutes": 120 }`

### GET /api/time/stats
Get time tracking statistics.

**Query params:** `days` — Number of days to include (default: 7)

**Response:**
```json
{
  "totalMinutes": 360,
  "todayMinutes": 45,
  "weekMinutes": 180,
  "tasksTracked": 12,
  "overEstimate": 3,
  "avgAccuracy": 85
}
```

---

## Reminders

### GET /api/reminders/tasks
Get tasks needing attention.

**Response:**
```json
{
  "overdue": "Task[]",
  "dueToday": "Task[]",
  "dueTomorrow": "Task[]",
  "highPriorityNoDue": "Task[]",
  "summary": {
    "overdueCount": 2,
    "dueTodayCount": 3,
    "dueTomorrowCount": 1,
    "highPriorityCount": 2,
    "needsAttention": true
  }
}
```

---

## Ideas

### GET /api/ideas
List all ideas.

### GET /api/ideas/categories
Get unique categories.

### POST /api/ideas
Create an idea.

**Body:**
```json
{
  "title": "string",
  "description": "string?",
  "category": "general|product|automation|learning|...",
  "priority": "low|medium|high",
  "tags": "string?",
  "source": "user|zenith"
}
```

### PUT /api/ideas/:id
Update an idea.

### DELETE /api/ideas/:id
Delete an idea.

---

## Chat (Zenith Integration)

### GET /api/chat/history
Get chat history.

**Query params:** `limit` — Number of messages (default: 50)

### GET /api/chat/pending
Get pending user messages awaiting response.

### POST /api/chat
Send a message and get response from Zenith.

**Body:** `{ "message": "string" }`

### POST /api/chat/stream
Send a message with streaming response.

### POST /api/chat/respond
Zenith posts a response (internal use).

**Body:** `{ "message": "string" }`

### DELETE /api/chat/history
Clear all chat history.

---

## Zenith API (For Automation)

### POST /api/zenith/task
Create a task as Zenith.

**Body:**
```json
{
  "title": "string",
  "description": "string?",
  "priority": "low|medium|high|urgent",
  "project_id": "string?",
  "due_date": "ISO8601?"
}
```

### POST /api/zenith/idea
Create an idea as Zenith.

### GET /api/zenith/assigned
Get tasks assigned to Zenith.

### GET /api/zenith/stats
Get Zenith's contribution stats.

### PATCH /api/zenith/task/:id/status
Update status of Zenith-created task.

---

## Stats

### GET /api/stats
Get dashboard statistics.

**Response:**
```json
{
  "totalTasks": 24,
  "completedTasks": 15,
  "activeTasks": 9,
  "totalProjects": 5,
  "upcomingDue": 3,
  "totalIdeas": 12
}
```

### GET /api/briefing
Get daily briefing for Zenith.

---

## Workouts (Fitness)

### GET /api/workouts
List workouts.

**Query params:** `limit`, `offset`

### GET /api/workouts/:id
Get workout with exercises.

### POST /api/workouts
Create a workout.

**Body:**
```json
{
  "date": "YYYY-MM-DD",
  "type": "strength|cardio|rest|active_recovery",
  "duration_minutes": 60,
  "notes": "string?",
  "energy_level": 1-5,
  "exercises": [
    { "name": "Squat", "sets": 3, "reps": "8-10", "weight_kg": 60 }
  ]
}
```

### PUT /api/workouts/:id
Update a workout.

### DELETE /api/workouts/:id
Delete a workout.

### GET /api/workouts/stats/summary
Get workout statistics.

---

## Habits

### GET /api/habits
List all habits.

### POST /api/habits
Create a habit.

### PUT /api/habits/:id
Update a habit.

### DELETE /api/habits/:id
Delete a habit.

### GET /api/habits/logs
Get habit logs.

**Query params:** `start_date`, `end_date`

### POST /api/habits/:id/log
Log habit completion.

**Body:** `{ "date": "YYYY-MM-DD", "completed": true, "notes": "string?" }`

### GET /api/habits/today
Get today's habit status.

---

## Goals

### GET /api/goals
List goals with milestones.

**Query params:** `category`, `status`

### POST /api/goals
Create a goal.

**Body:**
```json
{
  "title": "string",
  "description": "string?",
  "category": "career|fitness|financial|personal|learning",
  "target_date": "YYYY-MM-DD?",
  "milestones": [{ "title": "string" }]
}
```

### PUT /api/goals/:id
Update a goal.

### DELETE /api/goals/:id
Delete a goal.

### PATCH /api/milestones/:id/toggle
Toggle milestone completion.

---

## Financial

### GET /api/financial/entries
List financial entries.

**Query params:** `type`, `category`, `start_date`, `end_date`

### POST /api/financial/entries
Create an entry.

**Body:**
```json
{
  "type": "investment|expense|income|saving",
  "category": "string",
  "amount": 1000,
  "description": "string?",
  "date": "YYYY-MM-DD"
}
```

### DELETE /api/financial/entries/:id
Delete an entry.

### GET /api/financial/goals
List financial goals.

### POST /api/financial/goals
Create a financial goal.

### PUT /api/financial/goals/:id
Update a financial goal (also used for deposits).

### DELETE /api/financial/goals/:id
Delete a financial goal.

### GET /api/financial/summary
Get financial summary.

---

## Data Types

### Task
```typescript
{
  id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  project_id?: string;
  due_date?: string;
  tags?: string;
  source: 'user' | 'zenith';
  estimated_minutes?: number;
  time_spent_minutes: number;
  created_at: string;
  updated_at: string;
}
```

### Project
```typescript
{
  id: string;
  name: string;
  description?: string;
  color: string;
  created_at: string;
  updated_at: string;
}
```

### Idea
```typescript
{
  id: string;
  title: string;
  description?: string;
  category: string;
  status: 'captured' | 'exploring' | 'planned' | 'archived';
  priority: 'low' | 'medium' | 'high';
  tags?: string;
  source: 'user' | 'zenith';
  created_at: string;
  updated_at: string;
}
```

---

*Server runs on port 3001 by default (3003 when started via start.sh)*
