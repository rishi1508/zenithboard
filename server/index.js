const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const http = require('http');

// Prevent crashes from unhandled errors
process.on('uncaughtException', (err) => {
  console.error('[Server] Uncaught Exception:', err);
  // Don't exit - try to keep running
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Server] Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit - try to keep running
});

const app = express();
const PORT = process.env.PORT || 3001;
const OPENCLAW_PORT = 18789;
const OPENCLAW_TOKEN = process.env.OPENCLAW_TOKEN || '1215b69448e54afcab7c625f6f9748bd31f03ee45adc2370';

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.path.startsWith('/api/chat')) {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// Database setup
const dbPath = path.join(__dirname, 'zenithboard.db');
const db = new Database(dbPath);

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#6366f1',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo' CHECK(status IN ('todo', 'in_progress', 'done')),
    priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    due_date DATETIME,
    tags TEXT,
    notes TEXT,
    source TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ideas (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'general',
    status TEXT DEFAULT 'captured' CHECK(status IN ('captured', 'exploring', 'planned', 'archived')),
    priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high')),
    tags TEXT,
    notes TEXT,
    source TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS chat_history (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Fitness Tracking
  CREATE TABLE IF NOT EXISTS workouts (
    id TEXT PRIMARY KEY,
    date DATE NOT NULL,
    type TEXT DEFAULT 'strength' CHECK(type IN ('strength', 'cardio', 'rest', 'active_recovery')),
    duration_minutes INTEGER,
    notes TEXT,
    energy_level INTEGER CHECK(energy_level BETWEEN 1 AND 5),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id TEXT PRIMARY KEY,
    workout_id TEXT REFERENCES workouts(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    sets INTEGER,
    reps TEXT,
    weight_kg REAL,
    notes TEXT,
    order_index INTEGER DEFAULT 0
  );

  -- Habits Tracking
  CREATE TABLE IF NOT EXISTS habits (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    frequency TEXT DEFAULT 'daily' CHECK(frequency IN ('daily', 'weekly', 'custom')),
    target_days TEXT, -- JSON array of days for weekly habits
    color TEXT DEFAULT '#6366f1',
    icon TEXT DEFAULT '✓',
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS habit_logs (
    id TEXT PRIMARY KEY,
    habit_id TEXT REFERENCES habits(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    completed INTEGER DEFAULT 0,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(habit_id, date)
  );

  -- Goals Tracking
  CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'personal' CHECK(category IN ('career', 'fitness', 'financial', 'personal', 'learning')),
    target_date DATE,
    progress INTEGER DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'completed', 'paused', 'abandoned')),
    color TEXT DEFAULT '#6366f1',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS milestones (
    id TEXT PRIMARY KEY,
    goal_id TEXT REFERENCES goals(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    completed_at DATETIME,
    order_index INTEGER DEFAULT 0
  );

  -- Financial Tracking
  CREATE TABLE IF NOT EXISTS financial_entries (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK(type IN ('investment', 'expense', 'income', 'saving')),
    category TEXT,
    amount REAL NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    recurring INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS financial_goals (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    target_amount REAL NOT NULL,
    current_amount REAL DEFAULT 0,
    deadline DATE,
    category TEXT DEFAULT 'savings',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Add source column if it doesn't exist (migration)
try { db.exec("ALTER TABLE tasks ADD COLUMN source TEXT DEFAULT 'user'"); } catch(e) {}

// Add time tracking columns (migration)
try { db.exec("ALTER TABLE tasks ADD COLUMN estimated_minutes INTEGER"); } catch(e) {}
try { db.exec("ALTER TABLE tasks ADD COLUMN time_spent_minutes INTEGER DEFAULT 0"); } catch(e) {}

// Add assignee column for task assignment (migration)
try { db.exec("ALTER TABLE tasks ADD COLUMN assignee TEXT DEFAULT 'rishi' CHECK(assignee IN ('rishi', 'zenith'))"); } catch(e) {}

// Create time_logs table for detailed time tracking
db.exec(`
  CREATE TABLE IF NOT EXISTS time_logs (
    id TEXT PRIMARY KEY,
    task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
    minutes INTEGER NOT NULL,
    notes TEXT,
    logged_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Create recurring_tasks table for task templates
db.exec(`
  CREATE TABLE IF NOT EXISTS recurring_tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    tags TEXT,
    estimated_minutes INTEGER,
    assignee TEXT DEFAULT 'rishi',
    recurrence_type TEXT NOT NULL CHECK(recurrence_type IN ('daily', 'weekly', 'monthly')),
    recurrence_days TEXT,
    recurrence_time TEXT DEFAULT '09:00',
    active INTEGER DEFAULT 1,
    last_generated DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Insert default project if none exists
const projectCount = db.prepare('SELECT COUNT(*) as count FROM projects').get();
if (projectCount.count === 0) {
  db.prepare('INSERT INTO projects (id, name, description, color) VALUES (?, ?, ?, ?)')
    .run(uuidv4(), 'General', 'Default project for uncategorized tasks', '#6366f1');
}

// Insert default idea categories
const defaultCategories = ['Product Ideas', 'Automation', 'Learning', 'Side Projects', 'Work Improvements'];

app.use(cors());
app.use(express.json());

// Serve static files in production
app.use(express.static(path.join(__dirname, '../client/dist')));

// ============ PROJECTS ============
app.get('/api/projects', (req, res) => {
  const projects = db.prepare(`
    SELECT p.*, 
      (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count,
      (SELECT COUNT(*) FROM tasks WHERE project_id = p.id AND status = 'done') as completed_count
    FROM projects p ORDER BY created_at DESC
  `).all();
  res.json(projects);
});

app.post('/api/projects', (req, res) => {
  const { name, description, color } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO projects (id, name, description, color) VALUES (?, ?, ?, ?)')
    .run(id, name, description || '', color || '#6366f1');
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  res.json(project);
});

app.put('/api/projects/:id', (req, res) => {
  const { name, description, color } = req.body;
  db.prepare('UPDATE projects SET name = ?, description = ?, color = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(name, description, color, req.params.id);
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  res.json(project);
});

app.delete('/api/projects/:id', (req, res) => {
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ============ TASKS ============
app.get('/api/tasks', (req, res) => {
  const { status, project_id, priority, source, assignee } = req.query;
  let query = 'SELECT t.*, p.name as project_name, p.color as project_color FROM tasks t LEFT JOIN projects p ON t.project_id = p.id WHERE 1=1';
  const params = [];
  
  if (status) { query += ' AND t.status = ?'; params.push(status); }
  if (project_id) { query += ' AND t.project_id = ?'; params.push(project_id); }
  if (priority) { query += ' AND t.priority = ?'; params.push(priority); }
  if (source) { query += ' AND t.source = ?'; params.push(source); }
  if (assignee) { query += ' AND t.assignee = ?'; params.push(assignee); }
  
  query += " ORDER BY CASE t.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, t.created_at DESC";
  
  const tasks = db.prepare(query).all(...params);
  res.json(tasks);
});

app.get('/api/tasks/:id', (req, res) => {
  const task = db.prepare(`
    SELECT t.*, p.name as project_name, p.color as project_color 
    FROM tasks t LEFT JOIN projects p ON t.project_id = p.id WHERE t.id = ?
  `).get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

app.post('/api/tasks', (req, res) => {
  const { title, description, status, priority, project_id, due_date, tags, notes, source, estimated_minutes, assignee } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO tasks (id, title, description, status, priority, project_id, due_date, tags, notes, source, estimated_minutes, assignee) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, title, description || '', status || 'todo', priority || 'medium', project_id || null, due_date || null, tags || null, notes || null, source || 'user', estimated_minutes || null, assignee || 'rishi');
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  res.json(task);
});

app.put('/api/tasks/:id', (req, res) => {
  const { title, description, status, priority, project_id, due_date, tags, notes, estimated_minutes, assignee } = req.body;
  db.prepare('UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?, project_id = ?, due_date = ?, tags = ?, notes = ?, estimated_minutes = ?, assignee = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(title, description, status, priority, project_id, due_date, tags, notes, estimated_minutes || null, assignee || 'rishi', req.params.id);
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.json(task);
});

app.patch('/api/tasks/:id/status', (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  db.prepare('DELETE FROM time_logs WHERE task_id = ?').run(req.params.id);
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Helper: Get local date string (YYYY-MM-DD) - avoids UTC timezone issues
function getLocalDateString(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// ============ TASK REMINDERS ============
app.get('/api/reminders/tasks', (req, res) => {
  const now = new Date();
  const today = getLocalDateString(now);
  const tomorrowDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrow = getLocalDateString(tomorrowDate);
  
  // Get overdue tasks (due date < today, not done)
  const overdue = db.prepare(`
    SELECT t.*, p.name as project_name FROM tasks t 
    LEFT JOIN projects p ON t.project_id = p.id 
    WHERE t.status != 'done' AND t.due_date IS NOT NULL AND date(t.due_date) < date(?)
    ORDER BY t.due_date ASC
  `).all(today);
  
  // Get tasks due today (not done)
  const dueToday = db.prepare(`
    SELECT t.*, p.name as project_name FROM tasks t 
    LEFT JOIN projects p ON t.project_id = p.id 
    WHERE t.status != 'done' AND date(t.due_date) = date(?)
    ORDER BY t.priority DESC
  `).all(today);
  
  // Get tasks due tomorrow (not done)
  const dueTomorrow = db.prepare(`
    SELECT t.*, p.name as project_name FROM tasks t 
    LEFT JOIN projects p ON t.project_id = p.id 
    WHERE t.status != 'done' AND date(t.due_date) = date(?)
    ORDER BY t.priority DESC
  `).all(tomorrow);
  
  // Get high priority tasks without due dates (reminder to set one)
  const highPriorityNoDue = db.prepare(`
    SELECT t.*, p.name as project_name FROM tasks t 
    LEFT JOIN projects p ON t.project_id = p.id 
    WHERE t.status != 'done' AND t.due_date IS NULL AND t.priority IN ('urgent', 'high')
    ORDER BY t.priority DESC, t.created_at DESC
    LIMIT 5
  `).all();
  
  res.json({
    overdue,
    dueToday,
    dueTomorrow,
    highPriorityNoDue,
    summary: {
      overdueCount: overdue.length,
      dueTodayCount: dueToday.length,
      dueTomorrowCount: dueTomorrow.length,
      highPriorityNoDueCount: highPriorityNoDue.length,
      needsAttention: overdue.length + dueToday.length > 0
    }
  });
});

// ============ TIME TRACKING ============
// Log time to a task
app.post('/api/tasks/:id/time', (req, res) => {
  const { minutes, notes } = req.body;
  if (!minutes || minutes <= 0) {
    return res.status(400).json({ error: 'Minutes must be positive' });
  }
  
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  
  // Add time log entry
  const logId = uuidv4();
  db.prepare('INSERT INTO time_logs (id, task_id, minutes, notes) VALUES (?, ?, ?, ?)')
    .run(logId, req.params.id, minutes, notes || null);
  
  // Update total time on task
  const newTotal = (task.time_spent_minutes || 0) + minutes;
  db.prepare('UPDATE tasks SET time_spent_minutes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(newTotal, req.params.id);
  
  const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.json({ 
    success: true, 
    task: updatedTask,
    log: { id: logId, minutes, notes, logged_at: new Date().toISOString() }
  });
});

// Get time logs for a task
app.get('/api/tasks/:id/time', (req, res) => {
  const logs = db.prepare('SELECT * FROM time_logs WHERE task_id = ? ORDER BY logged_at DESC').all(req.params.id);
  const task = db.prepare('SELECT time_spent_minutes, estimated_minutes FROM tasks WHERE id = ?').get(req.params.id);
  res.json({ logs, total: task?.time_spent_minutes || 0, estimated: task?.estimated_minutes || null });
});

// Update estimated time for a task  
app.patch('/api/tasks/:id/estimate', (req, res) => {
  const { minutes } = req.body;
  db.prepare('UPDATE tasks SET estimated_minutes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(minutes || null, req.params.id);
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.json(task);
});

// Time tracking stats
app.get('/api/time/stats', (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  
  const stats = {
    total_time_logged: db.prepare('SELECT COALESCE(SUM(minutes), 0) as total FROM time_logs WHERE logged_at >= ?').get(startDate).total,
    time_today: db.prepare("SELECT COALESCE(SUM(minutes), 0) as total FROM time_logs WHERE date(logged_at) = date('now')").get().total,
    time_this_week: db.prepare("SELECT COALESCE(SUM(minutes), 0) as total FROM time_logs WHERE logged_at >= date('now', '-7 days')").get().total,
    tasks_with_time: db.prepare('SELECT COUNT(*) as count FROM tasks WHERE time_spent_minutes > 0').get().count,
    avg_time_per_task: db.prepare('SELECT AVG(time_spent_minutes) as avg FROM tasks WHERE time_spent_minutes > 0 AND status = ?').get('done').avg || 0,
    overestimated: db.prepare('SELECT COUNT(*) as count FROM tasks WHERE estimated_minutes IS NOT NULL AND time_spent_minutes > estimated_minutes').get().count,
    underestimated: db.prepare('SELECT COUNT(*) as count FROM tasks WHERE estimated_minutes IS NOT NULL AND time_spent_minutes < estimated_minutes AND time_spent_minutes > 0').get().count,
    daily_breakdown: db.prepare(`
      SELECT date(logged_at) as date, SUM(minutes) as total 
      FROM time_logs 
      WHERE logged_at >= date('now', '-7 days')
      GROUP BY date(logged_at) 
      ORDER BY date
    `).all()
  };
  
  res.json(stats);
});

// ============ RECURRING TASKS ============
app.get('/api/recurring-tasks', (req, res) => {
  const tasks = db.prepare(`
    SELECT rt.*, p.name as project_name, p.color as project_color 
    FROM recurring_tasks rt 
    LEFT JOIN projects p ON rt.project_id = p.id 
    ORDER BY rt.created_at DESC
  `).all();
  res.json(tasks);
});

app.get('/api/recurring-tasks/:id', (req, res) => {
  const task = db.prepare(`
    SELECT rt.*, p.name as project_name, p.color as project_color 
    FROM recurring_tasks rt 
    LEFT JOIN projects p ON rt.project_id = p.id 
    WHERE rt.id = ?
  `).get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Recurring task not found' });
  res.json(task);
});

app.post('/api/recurring-tasks', (req, res) => {
  const { title, description, priority, project_id, tags, estimated_minutes, assignee, recurrence_type, recurrence_days, recurrence_time } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO recurring_tasks (id, title, description, priority, project_id, tags, estimated_minutes, assignee, recurrence_type, recurrence_days, recurrence_time) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, title, description || '', priority || 'medium', project_id || null, tags || null, estimated_minutes || null, assignee || 'rishi', recurrence_type, recurrence_days || null, recurrence_time || '09:00');
  const task = db.prepare('SELECT * FROM recurring_tasks WHERE id = ?').get(id);
  res.json(task);
});

app.put('/api/recurring-tasks/:id', (req, res) => {
  const { title, description, priority, project_id, tags, estimated_minutes, assignee, recurrence_type, recurrence_days, recurrence_time, active } = req.body;
  db.prepare(`
    UPDATE recurring_tasks SET title = ?, description = ?, priority = ?, project_id = ?, tags = ?, 
    estimated_minutes = ?, assignee = ?, recurrence_type = ?, recurrence_days = ?, recurrence_time = ?, 
    active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(title, description, priority, project_id, tags, estimated_minutes || null, assignee || 'rishi', recurrence_type, recurrence_days, recurrence_time || '09:00', active !== undefined ? active : 1, req.params.id);
  const task = db.prepare('SELECT * FROM recurring_tasks WHERE id = ?').get(req.params.id);
  res.json(task);
});

app.delete('/api/recurring-tasks/:id', (req, res) => {
  db.prepare('DELETE FROM recurring_tasks WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Generate tasks from recurring templates
app.post('/api/recurring-tasks/generate', (req, res) => {
  const now = new Date();
  const today = getLocalDateString(now);
  const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, etc.
  const dayOfMonth = now.getDate();
  
  const activeTemplates = db.prepare(`
    SELECT * FROM recurring_tasks WHERE active = 1 AND (last_generated IS NULL OR last_generated < ?)
  `).all(today);
  
  const generated = [];
  
  for (const template of activeTemplates) {
    let shouldGenerate = false;
    
    if (template.recurrence_type === 'daily') {
      shouldGenerate = true;
    } else if (template.recurrence_type === 'weekly' && template.recurrence_days) {
      const days = template.recurrence_days.split(',').map(d => parseInt(d.trim()));
      shouldGenerate = days.includes(dayOfWeek);
    } else if (template.recurrence_type === 'monthly' && template.recurrence_days) {
      const days = template.recurrence_days.split(',').map(d => parseInt(d.trim()));
      shouldGenerate = days.includes(dayOfMonth);
    }
    
    if (shouldGenerate) {
      const taskId = uuidv4();
      db.prepare(`
        INSERT INTO tasks (id, title, description, status, priority, project_id, due_date, tags, source, estimated_minutes, assignee)
        VALUES (?, ?, ?, 'todo', ?, ?, ?, ?, 'recurring', ?, ?)
      `).run(taskId, template.title, template.description, template.priority, template.project_id, today, template.tags, template.estimated_minutes, template.assignee);
      
      db.prepare('UPDATE recurring_tasks SET last_generated = ? WHERE id = ?').run(today, template.id);
      
      const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
      generated.push(task);
    }
  }
  
  res.json({ generated_count: generated.length, tasks: generated });
});

// ============ IDEAS ============
app.get('/api/ideas', (req, res) => {
  const { category, status } = req.query;
  let query = 'SELECT * FROM ideas WHERE 1=1';
  const params = [];
  
  if (category) { query += ' AND category = ?'; params.push(category); }
  if (status) { query += ' AND status = ?'; params.push(status); }
  
  query += " ORDER BY CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, created_at DESC";
  
  const ideas = db.prepare(query).all(...params);
  res.json(ideas);
});

app.get('/api/ideas/categories', (req, res) => {
  const categories = db.prepare("SELECT DISTINCT category FROM ideas ORDER BY category").all();
  const list = categories.map(c => c.category);
  res.json([...new Set([...defaultCategories, ...list])]);
});

app.post('/api/ideas', (req, res) => {
  const { title, description, category, status, priority, tags, notes, source } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO ideas (id, title, description, category, status, priority, tags, notes, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, title, description || '', category || 'general', status || 'captured', priority || 'medium', tags || null, notes || null, source || 'user');
  const idea = db.prepare('SELECT * FROM ideas WHERE id = ?').get(id);
  res.json(idea);
});

app.put('/api/ideas/:id', (req, res) => {
  const { title, description, category, status, priority, tags, notes } = req.body;
  db.prepare('UPDATE ideas SET title = ?, description = ?, category = ?, status = ?, priority = ?, tags = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(title, description, category, status, priority, tags, notes, req.params.id);
  const idea = db.prepare('SELECT * FROM ideas WHERE id = ?').get(req.params.id);
  res.json(idea);
});

app.delete('/api/ideas/:id', (req, res) => {
  db.prepare('DELETE FROM ideas WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ============ CHAT WITH ZENITH ============
const ZENITH_SYSTEM_PROMPT = `You are Zenith ⚡, an AI assistant helping Rishi through ZenithBoard.

IMPORTANT: This is a direct chat interface in ZenithBoard (Rishi's task management app). Respond naturally and helpfully, like ChatGPT or Claude in their web interfaces.

You can:
- Answer questions and have conversations
- Help with tasks, ideas, and productivity
- Discuss work, projects, and tech topics
- Be witty and personable

Keep responses concise but complete. Don't mention other channels (Telegram, webchat) - this IS the chat interface.`;

app.get('/api/chat/history', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const messages = db.prepare('SELECT * FROM chat_history ORDER BY created_at DESC LIMIT ?').all(limit);
  res.json(messages.reverse());
});

app.delete('/api/chat/history', (req, res) => {
  db.prepare('DELETE FROM chat_history').run();
  res.json({ success: true });
});

app.get('/api/chat/pending', (req, res) => {
  // Get unread user messages (messages without a following assistant response)
  const pending = db.prepare(`
    SELECT * FROM chat_history 
    WHERE role = 'user' 
    AND id NOT IN (
      SELECT ch1.id FROM chat_history ch1
      INNER JOIN chat_history ch2 ON ch2.created_at > ch1.created_at AND ch2.role = 'assistant'
      WHERE ch1.role = 'user'
    )
    ORDER BY created_at ASC
  `).all();
  res.json(pending);
});

// Helper: fetch with timeout and retries
async function fetchWithRetry(url, options, { timeout = 120000, retries = 2 } = {}) {
  let lastError;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error;
      console.error(`[Chat] Attempt ${attempt + 1}/${retries + 1} failed:`, error.message);
      
      if (attempt < retries) {
        // Wait before retry (exponential backoff)
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  
  throw lastError;
}

app.post('/api/chat', async (req, res) => {
  const startTime = Date.now();
  const { message } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: 'Message required' });
  }

  console.log(`[Chat] Received message: "${message.substring(0, 50)}..."`);

  // Save user message first (always succeeds)
  const userMsgId = uuidv4();
  try {
    db.prepare('INSERT INTO chat_history (id, role, content) VALUES (?, ?, ?)').run(userMsgId, 'user', message);
    console.log(`[Chat] User message saved: ${userMsgId}`);
  } catch (dbError) {
    console.error('[Chat] Failed to save user message:', dbError);
    return res.status(500).json({ error: 'Failed to save message' });
  }

  // Get recent chat history for context (last 20 messages)
  const recentHistory = db.prepare('SELECT role, content FROM chat_history ORDER BY created_at DESC LIMIT 20').all().reverse();
  
  // Build messages array with history
  const messages = [
    { role: 'system', content: ZENITH_SYSTEM_PROMPT }
  ];
  
  for (const msg of recentHistory) {
    messages.push({ role: msg.role, content: msg.content });
  }

  // Call OpenClaw with timeout and retries
  try {
    console.log(`[Chat] Calling OpenClaw API...`);
    
    const response = await fetchWithRetry(
      `http://127.0.0.1:${OPENCLAW_PORT}/v1/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENCLAW_TOKEN}`
        },
        body: JSON.stringify({
          model: 'openclaw:main',
          messages: messages,
          user: 'zenithboard-chat'
        })
      },
      { timeout: 120000, retries: 2 }  // 2 minute timeout, 2 retries
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[Chat] OpenClaw HTTP error ${response.status}:`, errorText);
      throw new Error(`OpenClaw returned ${response.status}`);
    }

    const data = await response.json();
    const assistantReply = data.choices?.[0]?.message?.content;
    
    if (!assistantReply) {
      console.error('[Chat] Empty response from OpenClaw:', JSON.stringify(data));
      throw new Error('Empty response from OpenClaw');
    }

    // Save assistant message
    const assistantMsgId = uuidv4();
    db.prepare('INSERT INTO chat_history (id, role, content) VALUES (?, ?, ?)').run(assistantMsgId, 'assistant', assistantReply);
    
    const elapsed = Date.now() - startTime;
    console.log(`[Chat] Success in ${elapsed}ms, response length: ${assistantReply.length}`);
    
    res.json({ reply: assistantReply, id: assistantMsgId });
    
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`[Chat] Failed after ${elapsed}ms:`, error.message);
    
    // Provide specific error messages
    let fallbackReply;
    if (error.name === 'AbortError' || error.message.includes('abort')) {
      fallbackReply = "⏱️ Request timed out. I might be processing something complex. Your message is saved — I'll respond when I can, or try again!";
    } else if (error.message.includes('ECONNREFUSED')) {
      fallbackReply = "🔌 Can't reach my brain right now (OpenClaw not responding). Your message is saved — try again in a moment!";
    } else {
      fallbackReply = `⚠️ Connection issue: ${error.message}. Your message is saved — try again!`;
    }
    
    const assistantMsgId = uuidv4();
    db.prepare('INSERT INTO chat_history (id, role, content) VALUES (?, ?, ?)').run(assistantMsgId, 'assistant', fallbackReply);
    res.json({ reply: fallbackReply, id: assistantMsgId, error: true });
  }
});

// ============ STREAMING CHAT ============
app.post('/api/chat/stream', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message required' });

  // Save user message first
  const userMsgId = uuidv4();
  db.prepare('INSERT INTO chat_history (id, role, content) VALUES (?, ?, ?)').run(userMsgId, 'user', message);

  // Get recent chat history for context (last 20 messages)
  const recentHistory = db.prepare('SELECT role, content FROM chat_history ORDER BY created_at DESC LIMIT 20').all().reverse();
  
  // Build messages array with history
  const messages = [
    { role: 'system', content: ZENITH_SYSTEM_PROMPT }
  ];
  
  for (const msg of recentHistory) {
    messages.push({ role: msg.role, content: msg.content });
  }

  // Set up SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const assistantMsgId = uuidv4();
  let fullContent = '';

  try {
    const response = await fetch(`http://127.0.0.1:${OPENCLAW_PORT}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENCLAW_TOKEN}`
      },
      body: JSON.stringify({
        model: 'openclaw:main',
        messages: messages,
        stream: true,
        user: 'zenithboard-chat'
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenClaw error response:', errorText);
      throw new Error(`OpenClaw responded with ${response.status}`);
    }

    // Stream the response
    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            continue;
          }
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || '';
            if (content) {
              fullContent += content;
              res.write(`data: ${JSON.stringify({ content, id: assistantMsgId })}\n\n`);
            }
          } catch (e) {
            // Skip unparseable chunks
          }
        }
      }
    }

    // Save complete message to database
    db.prepare('INSERT INTO chat_history (id, role, content) VALUES (?, ?, ?)').run(assistantMsgId, 'assistant', fullContent || 'Empty response');
    res.write(`data: ${JSON.stringify({ done: true, id: assistantMsgId, fullContent })}\n\n`);
    res.end();

  } catch (error) {
    console.error('Stream error:', error.message);
    const fallbackReply = "Having trouble connecting right now. Your message is saved — try again in a moment! ⚡";
    db.prepare('INSERT INTO chat_history (id, role, content) VALUES (?, ?, ?)').run(assistantMsgId, 'assistant', fallbackReply);
    res.write(`data: ${JSON.stringify({ content: fallbackReply, done: true, id: assistantMsgId, error: true })}\n\n`);
    res.end();
  }
});

// Endpoint for Zenith to respond to pending messages
app.post('/api/chat/respond', (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'Content required' });
  
  const msgId = uuidv4();
  db.prepare('INSERT INTO chat_history (id, role, content) VALUES (?, ?, ?)').run(msgId, 'assistant', content);
  res.json({ id: msgId, success: true });
});

// Clear chat history
app.delete('/api/chat/history', (req, res) => {
  db.prepare('DELETE FROM chat_history').run();
  res.json({ success: true, message: 'Chat history cleared' });
});

// ============ STATS ============
app.get('/api/stats', (req, res) => {
  const stats = {
    total_tasks: db.prepare("SELECT COUNT(*) as count FROM tasks").get().count,
    todo: db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'todo'").get().count,
    in_progress: db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'in_progress'").get().count,
    done: db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'done'").get().count,
    urgent: db.prepare("SELECT COUNT(*) as count FROM tasks WHERE priority = 'urgent' AND status != 'done'").get().count,
    overdue: db.prepare("SELECT COUNT(*) as count FROM tasks WHERE due_date < date('now') AND status != 'done'").get().count,
    projects: db.prepare("SELECT COUNT(*) as count FROM projects").get().count,
    ideas: db.prepare("SELECT COUNT(*) as count FROM ideas").get().count,
    zenith_tasks: db.prepare("SELECT COUNT(*) as count FROM tasks WHERE source = 'zenith'").get().count,
  };
  res.json(stats);
});

// ============ ZENITH API (for me to manage things) ============
app.post('/api/zenith/task', (req, res) => {
  const { title, description, status, priority, project_id, due_date, tags, notes } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO tasks (id, title, description, status, priority, project_id, due_date, tags, notes, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, title, description || '', status || 'todo', priority || 'medium', project_id || null, due_date || null, tags || null, notes || null, 'zenith');
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  res.json(task);
});

app.post('/api/zenith/idea', (req, res) => {
  const { title, description, category, status, priority, tags, notes } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO ideas (id, title, description, category, status, priority, tags, notes, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, title, description || '', category || 'general', status || 'captured', priority || 'medium', tags || null, notes || null, 'zenith');
  const idea = db.prepare('SELECT * FROM ideas WHERE id = ?').get(id);
  res.json(idea);
});

// Get tasks assigned to Zenith
app.get('/api/zenith/assigned', (req, res) => {
  const tasks = db.prepare(`
    SELECT t.*, p.name as project_name, p.color as project_color 
    FROM tasks t LEFT JOIN projects p ON t.project_id = p.id 
    WHERE t.assignee = 'zenith'
    ORDER BY CASE t.status WHEN 'todo' THEN 1 WHEN 'in_progress' THEN 2 ELSE 3 END,
             CASE t.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END
  `).all();
  res.json(tasks);
});

// Get Zenith's work summary/stats
app.get('/api/zenith/stats', (req, res) => {
  const assigned = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE assignee = 'zenith'").get().count;
  const assignedTodo = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE assignee = 'zenith' AND status = 'todo'").get().count;
  const assignedInProgress = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE assignee = 'zenith' AND status = 'in_progress'").get().count;
  const assignedDone = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE assignee = 'zenith' AND status = 'done'").get().count;
  const createdByZenith = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE source = 'zenith'").get().count;
  
  // Recent completed tasks by Zenith
  const recentCompleted = db.prepare(`
    SELECT title, updated_at FROM tasks 
    WHERE assignee = 'zenith' AND status = 'done' 
    ORDER BY updated_at DESC LIMIT 5
  `).all();
  
  res.json({
    assigned: { total: assigned, todo: assignedTodo, in_progress: assignedInProgress, done: assignedDone },
    created_by_zenith: createdByZenith,
    completion_rate: assigned > 0 ? Math.round((assignedDone / assigned) * 100) : 0,
    recent_completed: recentCompleted
  });
});

// Update task status (for Zenith to report progress)
app.patch('/api/zenith/task/:id/status', (req, res) => {
  const { status, notes } = req.body;
  if (notes) {
    db.prepare('UPDATE tasks SET status = ?, notes = COALESCE(notes, \'\') || ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(status, '\n[Zenith] ' + notes, req.params.id);
  } else {
    db.prepare('UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(status, req.params.id);
  }
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.json(task);
});

// ============ WORKOUTS (FITNESS) ============
app.get('/api/workouts', (req, res) => {
  const { start_date, end_date, limit } = req.query;
  let query = 'SELECT * FROM workouts WHERE 1=1';
  const params = [];
  
  if (start_date) { query += ' AND date >= ?'; params.push(start_date); }
  if (end_date) { query += ' AND date <= ?'; params.push(end_date); }
  query += ' ORDER BY date DESC';
  if (limit) { query += ' LIMIT ?'; params.push(parseInt(limit)); }
  
  const workouts = db.prepare(query).all(...params);
  res.json(workouts);
});

app.get('/api/workouts/:id', (req, res) => {
  const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(req.params.id);
  if (!workout) return res.status(404).json({ error: 'Workout not found' });
  const exercises = db.prepare('SELECT * FROM exercises WHERE workout_id = ? ORDER BY order_index').all(req.params.id);
  res.json({ ...workout, exercises });
});

app.post('/api/workouts', (req, res) => {
  const { date, type, duration_minutes, notes, energy_level, exercises } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO workouts (id, date, type, duration_minutes, notes, energy_level) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, date || new Date().toISOString().split('T')[0], type || 'strength', duration_minutes || null, notes || null, energy_level || null);
  
  // Add exercises if provided
  if (exercises && Array.isArray(exercises)) {
    const insertEx = db.prepare('INSERT INTO exercises (id, workout_id, name, sets, reps, weight_kg, notes, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    exercises.forEach((ex, i) => {
      insertEx.run(uuidv4(), id, ex.name, ex.sets || null, ex.reps || null, ex.weight_kg || null, ex.notes || null, i);
    });
  }
  
  const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
  res.json(workout);
});

app.put('/api/workouts/:id', (req, res) => {
  const { date, type, duration_minutes, notes, energy_level } = req.body;
  db.prepare('UPDATE workouts SET date = ?, type = ?, duration_minutes = ?, notes = ?, energy_level = ? WHERE id = ?')
    .run(date, type, duration_minutes, notes, energy_level, req.params.id);
  const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(req.params.id);
  res.json(workout);
});

app.delete('/api/workouts/:id', (req, res) => {
  db.prepare('DELETE FROM exercises WHERE workout_id = ?').run(req.params.id);
  db.prepare('DELETE FROM workouts WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Workout stats
app.get('/api/workouts/stats/summary', (req, res) => {
  const days = parseInt(req.query.days) || 30;
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  
  const stats = {
    total_workouts: db.prepare('SELECT COUNT(*) as count FROM workouts WHERE date >= ?').get(startDate).count,
    strength_days: db.prepare("SELECT COUNT(*) as count FROM workouts WHERE date >= ? AND type = 'strength'").get(startDate).count,
    rest_days: db.prepare("SELECT COUNT(*) as count FROM workouts WHERE date >= ? AND type = 'rest'").get(startDate).count,
    avg_duration: db.prepare('SELECT AVG(duration_minutes) as avg FROM workouts WHERE date >= ? AND duration_minutes IS NOT NULL').get(startDate).avg || 0,
    avg_energy: db.prepare('SELECT AVG(energy_level) as avg FROM workouts WHERE date >= ? AND energy_level IS NOT NULL').get(startDate).avg || 0,
    streak: 0  // Calculate streak
  };
  
  // Calculate current streak
  const recentWorkouts = db.prepare("SELECT date FROM workouts WHERE type IN ('strength', 'cardio') ORDER BY date DESC LIMIT 30").all();
  let streak = 0;
  const today = new Date().toISOString().split('T')[0];
  let checkDate = today;
  
  for (const w of recentWorkouts) {
    if (w.date === checkDate || w.date === getPreviousDay(checkDate)) {
      streak++;
      checkDate = getPreviousDay(w.date);
    } else {
      break;
    }
  }
  stats.streak = streak;
  
  res.json(stats);
});

function getPreviousDay(dateStr) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

// ============ HABITS ============
app.get('/api/habits', (req, res) => {
  const habits = db.prepare('SELECT * FROM habits WHERE active = 1 ORDER BY created_at').all();
  res.json(habits);
});

app.post('/api/habits', (req, res) => {
  const { name, description, frequency, target_days, color, icon } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO habits (id, name, description, frequency, target_days, color, icon) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, name, description || null, frequency || 'daily', target_days ? JSON.stringify(target_days) : null, color || '#6366f1', icon || '✓');
  const habit = db.prepare('SELECT * FROM habits WHERE id = ?').get(id);
  res.json(habit);
});

app.put('/api/habits/:id', (req, res) => {
  const { name, description, frequency, target_days, color, icon, active } = req.body;
  db.prepare('UPDATE habits SET name = ?, description = ?, frequency = ?, target_days = ?, color = ?, icon = ?, active = ? WHERE id = ?')
    .run(name, description, frequency, target_days ? JSON.stringify(target_days) : null, color, icon, active !== undefined ? active : 1, req.params.id);
  const habit = db.prepare('SELECT * FROM habits WHERE id = ?').get(req.params.id);
  res.json(habit);
});

app.delete('/api/habits/:id', (req, res) => {
  db.prepare('DELETE FROM habit_logs WHERE habit_id = ?').run(req.params.id);
  db.prepare('DELETE FROM habits WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Habit logs
app.get('/api/habits/logs', (req, res) => {
  const { date, start_date, end_date } = req.query;
  let query = 'SELECT hl.*, h.name as habit_name, h.color, h.icon FROM habit_logs hl JOIN habits h ON hl.habit_id = h.id WHERE 1=1';
  const params = [];
  
  if (date) { query += ' AND hl.date = ?'; params.push(date); }
  if (start_date) { query += ' AND hl.date >= ?'; params.push(start_date); }
  if (end_date) { query += ' AND hl.date <= ?'; params.push(end_date); }
  query += ' ORDER BY hl.date DESC, h.name';
  
  const logs = db.prepare(query).all(...params);
  res.json(logs);
});

app.post('/api/habits/:id/log', (req, res) => {
  const { date, completed, notes } = req.body;
  const logDate = date || new Date().toISOString().split('T')[0];
  const id = uuidv4();
  
  // Upsert: update if exists, insert if not
  const existing = db.prepare('SELECT id FROM habit_logs WHERE habit_id = ? AND date = ?').get(req.params.id, logDate);
  if (existing) {
    db.prepare('UPDATE habit_logs SET completed = ?, notes = ? WHERE id = ?').run(completed ? 1 : 0, notes || null, existing.id);
  } else {
    db.prepare('INSERT INTO habit_logs (id, habit_id, date, completed, notes) VALUES (?, ?, ?, ?, ?)')
      .run(id, req.params.id, logDate, completed ? 1 : 0, notes || null);
  }
  
  res.json({ success: true });
});

// Today's habits status
app.get('/api/habits/today', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const habits = db.prepare('SELECT * FROM habits WHERE active = 1').all();
  
  const result = habits.map(h => {
    const log = db.prepare('SELECT * FROM habit_logs WHERE habit_id = ? AND date = ?').get(h.id, today);
    return {
      ...h,
      completed: log ? log.completed === 1 : false,
      notes: log ? log.notes : null
    };
  });
  
  res.json(result);
});

// ============ GOALS ============
app.get('/api/goals', (req, res) => {
  const { category, status } = req.query;
  let query = 'SELECT * FROM goals WHERE 1=1';
  const params = [];
  
  if (category) { query += ' AND category = ?'; params.push(category); }
  if (status) { query += ' AND status = ?'; params.push(status); }
  query += ' ORDER BY created_at DESC';
  
  const goals = db.prepare(query).all(...params);
  
  // Get milestones for each goal
  const result = goals.map(g => {
    const milestones = db.prepare('SELECT * FROM milestones WHERE goal_id = ? ORDER BY order_index').all(g.id);
    return { ...g, milestones };
  });
  
  res.json(result);
});

app.post('/api/goals', (req, res) => {
  const { title, description, category, target_date, color, milestones } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO goals (id, title, description, category, target_date, color) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, title, description || null, category || 'personal', target_date || null, color || '#6366f1');
  
  // Add milestones if provided
  if (milestones && Array.isArray(milestones)) {
    const insertMs = db.prepare('INSERT INTO milestones (id, goal_id, title, order_index) VALUES (?, ?, ?, ?)');
    milestones.forEach((m, i) => {
      insertMs.run(uuidv4(), id, m.title || m, i);
    });
  }
  
  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(id);
  const goalMilestones = db.prepare('SELECT * FROM milestones WHERE goal_id = ? ORDER BY order_index').all(id);
  res.json({ ...goal, milestones: goalMilestones });
});

app.put('/api/goals/:id', (req, res) => {
  const { title, description, category, target_date, progress, status, color } = req.body;
  db.prepare('UPDATE goals SET title = ?, description = ?, category = ?, target_date = ?, progress = ?, status = ?, color = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(title, description, category, target_date, progress || 0, status || 'active', color, req.params.id);
  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
  res.json(goal);
});

app.delete('/api/goals/:id', (req, res) => {
  db.prepare('DELETE FROM milestones WHERE goal_id = ?').run(req.params.id);
  db.prepare('DELETE FROM goals WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Toggle milestone
app.patch('/api/milestones/:id/toggle', (req, res) => {
  const milestone = db.prepare('SELECT * FROM milestones WHERE id = ?').get(req.params.id);
  if (!milestone) return res.status(404).json({ error: 'Milestone not found' });
  
  const newCompleted = milestone.completed ? 0 : 1;
  db.prepare('UPDATE milestones SET completed = ?, completed_at = ? WHERE id = ?')
    .run(newCompleted, newCompleted ? new Date().toISOString() : null, req.params.id);
  
  // Update goal progress based on milestones
  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(milestone.goal_id);
  const allMilestones = db.prepare('SELECT * FROM milestones WHERE goal_id = ?').all(milestone.goal_id);
  const completedCount = allMilestones.filter(m => m.completed || m.id === req.params.id && newCompleted).length;
  const progress = Math.round((completedCount / allMilestones.length) * 100);
  
  db.prepare('UPDATE goals SET progress = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(progress, milestone.goal_id);
  
  res.json({ success: true, progress });
});

// ============ FINANCIAL ============
app.get('/api/financial/entries', (req, res) => {
  const { type, category, start_date, end_date, limit } = req.query;
  let query = 'SELECT * FROM financial_entries WHERE 1=1';
  const params = [];
  
  if (type) { query += ' AND type = ?'; params.push(type); }
  if (category) { query += ' AND category = ?'; params.push(category); }
  if (start_date) { query += ' AND date >= ?'; params.push(start_date); }
  if (end_date) { query += ' AND date <= ?'; params.push(end_date); }
  query += ' ORDER BY date DESC';
  if (limit) { query += ' LIMIT ?'; params.push(parseInt(limit)); }
  
  const entries = db.prepare(query).all(...params);
  res.json(entries);
});

app.post('/api/financial/entries', (req, res) => {
  const { type, category, amount, description, date, recurring } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO financial_entries (id, type, category, amount, description, date, recurring) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, type, category || null, amount, description || null, date || new Date().toISOString().split('T')[0], recurring ? 1 : 0);
  const entry = db.prepare('SELECT * FROM financial_entries WHERE id = ?').get(id);
  res.json(entry);
});

app.delete('/api/financial/entries/:id', (req, res) => {
  db.prepare('DELETE FROM financial_entries WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Financial goals
app.get('/api/financial/goals', (req, res) => {
  const goals = db.prepare('SELECT * FROM financial_goals ORDER BY created_at DESC').all();
  res.json(goals);
});

app.post('/api/financial/goals', (req, res) => {
  const { name, target_amount, current_amount, deadline, category } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO financial_goals (id, name, target_amount, current_amount, deadline, category) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, name, target_amount, current_amount || 0, deadline || null, category || 'savings');
  const goal = db.prepare('SELECT * FROM financial_goals WHERE id = ?').get(id);
  res.json(goal);
});

app.put('/api/financial/goals/:id', (req, res) => {
  const { name, target_amount, current_amount, deadline, category } = req.body;
  db.prepare('UPDATE financial_goals SET name = ?, target_amount = ?, current_amount = ?, deadline = ?, category = ? WHERE id = ?')
    .run(name, target_amount, current_amount, deadline, category, req.params.id);
  const goal = db.prepare('SELECT * FROM financial_goals WHERE id = ?').get(req.params.id);
  res.json(goal);
});

app.delete('/api/financial/goals/:id', (req, res) => {
  db.prepare('DELETE FROM financial_goals WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Financial summary
app.get('/api/financial/summary', (req, res) => {
  const thisMonth = new Date().toISOString().slice(0, 7);
  
  const summary = {
    total_investments: db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM financial_entries WHERE type = 'investment'").get().total,
    total_savings: db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM financial_entries WHERE type = 'saving'").get().total,
    monthly_expenses: db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM financial_entries WHERE type = 'expense' AND date LIKE ?").get(thisMonth + '%').total,
    monthly_income: db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM financial_entries WHERE type = 'income' AND date LIKE ?").get(thisMonth + '%').total,
    goals: db.prepare('SELECT * FROM financial_goals').all()
  };
  
  res.json(summary);
});

// ============ DAILY BRIEFING ============
app.get('/api/briefing', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const dayOfWeek = new Date().getDay(); // 0=Sun, 1=Mon, etc
  
  const briefing = {
    date: today,
    day: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeek],
    tasks: {
      urgent: db.prepare("SELECT * FROM tasks WHERE priority = 'urgent' AND status != 'done' ORDER BY created_at").all(),
      today: db.prepare("SELECT * FROM tasks WHERE due_date = ? AND status != 'done'").all(today),
      in_progress: db.prepare("SELECT * FROM tasks WHERE status = 'in_progress' ORDER BY priority").all()
    },
    habits: db.prepare(`
      SELECT h.*, 
        (SELECT completed FROM habit_logs WHERE habit_id = h.id AND date = ?) as completed_today
      FROM habits h WHERE h.active = 1
    `).all(today),
    goals: db.prepare("SELECT * FROM goals WHERE status = 'active' ORDER BY progress DESC LIMIT 5").all(),
    workout: db.prepare('SELECT * FROM workouts WHERE date = ?').get(today),
    streak: 0,
    stats: {
      tasks_completed_this_week: db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'done' AND updated_at >= date('now', '-7 days')").get().count,
      habits_completed_today: 0,
      total_habits: 0
    }
  };
  
  // Calculate habits stats
  briefing.stats.total_habits = briefing.habits.length;
  briefing.stats.habits_completed_today = briefing.habits.filter(h => h.completed_today).length;
  
  res.json(briefing);
});

// Weather endpoint (uses wttr.in - free, no API key needed)
app.get('/api/weather', async (req, res) => {
  const location = req.query.location || 'Jaipur';
  const cacheKey = `weather_${location}`;
  
  // Simple in-memory cache (5 minute TTL)
  if (!global.weatherCache) global.weatherCache = {};
  const cached = global.weatherCache[cacheKey];
  if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) {
    return res.json(cached.data);
  }
  
  try {
    // Fetch detailed weather data
    const response = await fetch(`https://wttr.in/${encodeURIComponent(location)}?format=j1`, {
      headers: { 'User-Agent': 'ZenithBoard/1.0' }
    });
    
    if (!response.ok) {
      throw new Error('Weather service unavailable');
    }
    
    const data = await response.json();
    const current = data.current_condition?.[0];
    const area = data.nearest_area?.[0];
    
    const weather = {
      location: area?.areaName?.[0]?.value || location,
      temp_c: parseInt(current?.temp_C || 0),
      feels_like_c: parseInt(current?.FeelsLikeC || 0),
      condition: current?.weatherDesc?.[0]?.value || 'Unknown',
      humidity: parseInt(current?.humidity || 0),
      wind_kph: parseInt(current?.windspeedKmph || 0),
      wind_dir: current?.winddir16Point || '',
      uv: parseInt(current?.uvIndex || 0),
      visibility_km: parseInt(current?.visibility || 0),
      icon: getWeatherEmoji(current?.weatherCode || ''),
      updated: new Date().toISOString()
    };
    
    // Cache the result
    global.weatherCache[cacheKey] = { data: weather, timestamp: Date.now() };
    
    res.json(weather);
  } catch (error) {
    console.error('[Weather] Error:', error.message);
    res.status(503).json({ error: 'Weather service unavailable' });
  }
});

// Map weather codes to emojis
function getWeatherEmoji(code) {
  const codeNum = parseInt(code);
  if (codeNum === 113) return '☀️'; // Sunny
  if (codeNum === 116) return '⛅'; // Partly cloudy
  if (codeNum === 119 || codeNum === 122) return '☁️'; // Cloudy/Overcast
  if (codeNum === 143 || codeNum === 248 || codeNum === 260) return '🌫️'; // Mist/Fog
  if ([176, 263, 266, 293, 296, 299, 302, 305, 308, 353, 356, 359].includes(codeNum)) return '🌧️'; // Rain
  if ([179, 182, 185, 281, 284, 311, 314, 317, 350, 362, 365, 374, 377].includes(codeNum)) return '🌨️'; // Sleet/Ice
  if ([200, 386, 389, 392, 395].includes(codeNum)) return '⛈️'; // Thunder
  if ([227, 230, 320, 323, 326, 329, 332, 335, 338, 368, 371].includes(codeNum)) return '❄️'; // Snow
  return '🌡️'; // Default
}

// Health check endpoint
app.get('/api/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: 'ok',
    openclaw: 'unknown'
  };
  
  // Check database
  try {
    db.prepare('SELECT 1').get();
  } catch (e) {
    health.database = 'error';
    health.status = 'degraded';
  }
  
  // Check OpenClaw (quick timeout)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(`http://127.0.0.1:${OPENCLAW_PORT}/`, { 
      signal: controller.signal 
    });
    clearTimeout(timeout);
    health.openclaw = response.ok ? 'ok' : 'error';
  } catch (e) {
    health.openclaw = 'unreachable';
    health.status = 'degraded';
  }
  
  res.json(health);
});

// Fallback to SPA
app.get('/{*any}', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Server] Express error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`⚡ ZenithBoard API running on http://0.0.0.0:${PORT}`);
  console.log(`[Server] Health check: http://0.0.0.0:${PORT}/api/health`);
});
