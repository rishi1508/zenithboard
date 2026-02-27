import axios from 'axios';
import type { 
  Project, Task, Stats, Idea, ChatMessage,
  Workout, WorkoutStats, Habit, HabitLog, Goal, 
  FinancialEntry, FinancialGoal, FinancialSummary, DailyBriefing,
  TimeLog, TimeStats, RecurringTask
} from './types';

const api = axios.create({
  baseURL: '/api',
});

// Projects
export const getProjects = () => api.get<Project[]>('/projects').then(r => r.data);
export const createProject = (data: Partial<Project>) => api.post<Project>('/projects', data).then(r => r.data);
export const updateProject = (id: string, data: Partial<Project>) => api.put<Project>(`/projects/${id}`, data).then(r => r.data);
export const deleteProject = (id: string) => api.delete(`/projects/${id}`);

// Tasks
export const getTasks = (params?: { status?: string; project_id?: string; priority?: string; source?: string }) => 
  api.get<Task[]>('/tasks', { params }).then(r => r.data);
export const getTask = (id: string) => api.get<Task>(`/tasks/${id}`).then(r => r.data);
export const createTask = (data: Partial<Task>) => api.post<Task>('/tasks', data).then(r => r.data);
export const updateTask = (id: string, data: Partial<Task>) => api.put<Task>(`/tasks/${id}`, data).then(r => r.data);
export const updateTaskStatus = (id: string, status: string) => api.patch<Task>(`/tasks/${id}/status`, { status }).then(r => r.data);
export const deleteTask = (id: string) => api.delete(`/tasks/${id}`);

// Ideas
export const getIdeas = (params?: { category?: string; status?: string }) => 
  api.get<Idea[]>('/ideas', { params }).then(r => r.data);
export const getIdeaCategories = () => api.get<string[]>('/ideas/categories').then(r => r.data);
export const createIdea = (data: Partial<Idea>) => api.post<Idea>('/ideas', data).then(r => r.data);
export const updateIdea = (id: string, data: Partial<Idea>) => api.put<Idea>(`/ideas/${id}`, data).then(r => r.data);
export const deleteIdea = (id: string) => api.delete(`/ideas/${id}`);

// Chat
export const getChatHistory = (limit?: number) => api.get<ChatMessage[]>('/chat/history', { params: { limit } }).then(r => r.data);
export const sendChat = (message: string) => api.post<{ reply: string; id: string; error?: boolean }>('/chat', { message }).then(r => r.data);
export const clearChatHistory = () => api.delete('/chat/history');

// Streaming chat - returns an async generator
export async function* sendChatStream(message: string): AsyncGenerator<{ content?: string; done?: boolean; id?: string; error?: boolean }> {
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message })
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('No reader available');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          yield data;
        } catch (e) {
          // Skip unparseable
        }
      }
    }
  }
}

// Stats
export const getStats = () => api.get<Stats>('/stats').then(r => r.data);

// Workouts (Fitness)
export const getWorkouts = (params?: { start_date?: string; end_date?: string; limit?: number }) =>
  api.get<Workout[]>('/workouts', { params }).then(r => r.data);
export const getWorkout = (id: string) => api.get<Workout>(`/workouts/${id}`).then(r => r.data);
export const createWorkout = (data: Partial<Workout> & { exercises?: Partial<import('./types').Exercise>[] }) =>
  api.post<Workout>('/workouts', data).then(r => r.data);
export const updateWorkout = (id: string, data: Partial<Workout>) =>
  api.put<Workout>(`/workouts/${id}`, data).then(r => r.data);
export const deleteWorkout = (id: string) => api.delete(`/workouts/${id}`);
export const getWorkoutStats = (days?: number) =>
  api.get<WorkoutStats>('/workouts/stats/summary', { params: { days } }).then(r => r.data);

// Habits
export const getHabits = () => api.get<Habit[]>('/habits').then(r => r.data);
export const createHabit = (data: Partial<Habit>) => api.post<Habit>('/habits', data).then(r => r.data);
export const updateHabit = (id: string, data: Partial<Habit>) => api.put<Habit>(`/habits/${id}`, data).then(r => r.data);
export const deleteHabit = (id: string) => api.delete(`/habits/${id}`);
export const getHabitLogs = (params?: { date?: string; start_date?: string; end_date?: string }) =>
  api.get<HabitLog[]>('/habits/logs', { params }).then(r => r.data);
export const logHabit = (id: string, data: { date?: string; completed: boolean; notes?: string }) =>
  api.post(`/habits/${id}/log`, data).then(r => r.data);
export const getTodayHabits = () => api.get<Habit[]>('/habits/today').then(r => r.data);

// Goals
export const getGoals = (params?: { category?: string; status?: string }) =>
  api.get<Goal[]>('/goals', { params }).then(r => r.data);
export const createGoal = (data: { title: string; description?: string | null; category?: string; target_date?: string | null; color?: string; milestones?: string[] }) =>
  api.post<Goal>('/goals', data).then(r => r.data);
export const updateGoal = (id: string, data: Partial<Goal>) =>
  api.put<Goal>(`/goals/${id}`, data).then(r => r.data);
export const deleteGoal = (id: string) => api.delete(`/goals/${id}`);
export const toggleMilestone = (id: string) =>
  api.patch<{ success: boolean; progress: number }>(`/milestones/${id}/toggle`).then(r => r.data);

// Financial
export const getFinancialEntries = (params?: { type?: string; category?: string; start_date?: string; end_date?: string; limit?: number }) =>
  api.get<FinancialEntry[]>('/financial/entries', { params }).then(r => r.data);
export const createFinancialEntry = (data: Partial<FinancialEntry>) =>
  api.post<FinancialEntry>('/financial/entries', data).then(r => r.data);
export const deleteFinancialEntry = (id: string) => api.delete(`/financial/entries/${id}`);
export const getFinancialGoals = () => api.get<FinancialGoal[]>('/financial/goals').then(r => r.data);
export const createFinancialGoal = (data: Partial<FinancialGoal>) =>
  api.post<FinancialGoal>('/financial/goals', data).then(r => r.data);
export const updateFinancialGoal = (id: string, data: Partial<FinancialGoal>) =>
  api.put<FinancialGoal>(`/financial/goals/${id}`, data).then(r => r.data);
export const deleteFinancialGoal = (id: string) => api.delete(`/financial/goals/${id}`);
export const getFinancialSummary = () => api.get<FinancialSummary>('/financial/summary').then(r => r.data);

// Daily Briefing
export const getDailyBriefing = () => api.get<DailyBriefing>('/briefing').then(r => r.data);

// Time Tracking
export const logTime = (taskId: string, data: { minutes: number; notes?: string }) =>
  api.post<{ success: boolean; task: Task; log: TimeLog }>(`/tasks/${taskId}/time`, data).then(r => r.data);
export const getTaskTime = (taskId: string) =>
  api.get<{ logs: TimeLog[]; total: number; estimated: number | null }>(`/tasks/${taskId}/time`).then(r => r.data);
export const updateEstimate = (taskId: string, minutes: number | null) =>
  api.patch<Task>(`/tasks/${taskId}/estimate`, { minutes }).then(r => r.data);
export const getTimeStats = (days?: number) =>
  api.get<TimeStats>('/time/stats', { params: { days } }).then(r => r.data);

// Recurring Tasks
export const getRecurringTasks = () => api.get<RecurringTask[]>('/recurring-tasks').then(r => r.data);
export const getRecurringTask = (id: string) => api.get<RecurringTask>(`/recurring-tasks/${id}`).then(r => r.data);
export const createRecurringTask = (data: Partial<RecurringTask>) => 
  api.post<RecurringTask>('/recurring-tasks', data).then(r => r.data);
export const updateRecurringTask = (id: string, data: Partial<RecurringTask>) => 
  api.put<RecurringTask>(`/recurring-tasks/${id}`, data).then(r => r.data);
export const deleteRecurringTask = (id: string) => api.delete(`/recurring-tasks/${id}`);
export const generateRecurringTasks = () => 
  api.post<{ generated_count: number; tasks: Task[] }>('/recurring-tasks/generate').then(r => r.data);
