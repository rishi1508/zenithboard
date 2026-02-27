export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  task_count?: number;
  completed_count?: number;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  project_id: string | null;
  project_name?: string;
  project_color?: string;
  due_date: string | null;
  tags: string | null;
  notes: string | null;
  source: 'user' | 'zenith';
  assignee: 'rishi' | 'zenith';
  estimated_minutes: number | null;
  time_spent_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export interface TimeLog {
  id: string;
  task_id: string;
  minutes: number;
  notes: string | null;
  logged_at: string;
}

export interface TimeStats {
  total_time_logged: number;
  time_today: number;
  time_this_week: number;
  tasks_with_time: number;
  avg_time_per_task: number;
  overestimated: number;
  underestimated: number;
  daily_breakdown: { date: string; total: number }[];
}

export interface Idea {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'captured' | 'exploring' | 'planned' | 'archived';
  priority: 'low' | 'medium' | 'high';
  tags: string | null;
  notes: string | null;
  source: 'user' | 'zenith';
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface Stats {
  total_tasks: number;
  todo: number;
  in_progress: number;
  done: number;
  urgent: number;
  overdue: number;
  projects: number;
  ideas: number;
  zenith_tasks: number;
}

// Fitness
export interface Workout {
  id: string;
  date: string;
  type: 'strength' | 'cardio' | 'rest' | 'active_recovery';
  duration_minutes: number | null;
  notes: string | null;
  energy_level: number | null;
  exercises?: Exercise[];
  created_at: string;
}

export interface Exercise {
  id: string;
  workout_id: string;
  name: string;
  sets: number | null;
  reps: string | null;
  weight_kg: number | null;
  notes: string | null;
  order_index: number;
}

export interface WorkoutStats {
  total_workouts: number;
  strength_days: number;
  rest_days: number;
  avg_duration: number;
  avg_energy: number;
  streak: number;
}

// Habits
export interface Habit {
  id: string;
  name: string;
  description: string | null;
  frequency: 'daily' | 'weekly' | 'custom';
  target_days: string | null;
  color: string;
  icon: string;
  active: number;
  completed?: boolean;
  completed_today?: number;
  created_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  date: string;
  completed: number;
  notes: string | null;
  habit_name?: string;
  color?: string;
  icon?: string;
}

// Goals
export interface Goal {
  id: string;
  title: string;
  description: string | null;
  category: 'career' | 'fitness' | 'financial' | 'personal' | 'learning';
  target_date: string | null;
  progress: number;
  status: 'active' | 'completed' | 'paused' | 'abandoned';
  color: string;
  milestones?: Milestone[];
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  goal_id: string;
  title: string;
  completed: number;
  completed_at: string | null;
  order_index: number;
}

// Financial
export interface FinancialEntry {
  id: string;
  type: 'investment' | 'expense' | 'income' | 'saving';
  category: string | null;
  amount: number;
  description: string | null;
  date: string;
  recurring: number;
  created_at: string;
}

export interface FinancialGoal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  category: string;
  created_at: string;
}

export interface FinancialSummary {
  total_investments: number;
  total_savings: number;
  monthly_expenses: number;
  monthly_income: number;
  goals: FinancialGoal[];
}

// Recurring Tasks
export interface RecurringTask {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  project_id: string | null;
  project_name?: string;
  project_color?: string;
  tags: string | null;
  estimated_minutes: number | null;
  assignee: 'rishi' | 'zenith';
  recurrence_type: 'daily' | 'weekly' | 'monthly';
  recurrence_days: string | null;
  recurrence_time: string;
  active: number;
  last_generated: string | null;
  created_at: string;
  updated_at: string;
}

// Briefing
export interface DailyBriefing {
  date: string;
  day: string;
  tasks: {
    urgent: Task[];
    today: Task[];
    in_progress: Task[];
  };
  habits: Habit[];
  goals: Goal[];
  workout: Workout | null;
  streak: number;
  stats: {
    tasks_completed_this_week: number;
    habits_completed_today: number;
    total_habits: number;
  };
}
