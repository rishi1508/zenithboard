import { AlertCircle, Loader2, Lightbulb, Bot, Zap, Cloud, Droplets, Wind, RefreshCw } from 'lucide-react';
import { useState, useEffect } from 'react';
import type { Task, Stats, Idea } from '../types';

// Weather data type
interface WeatherData {
  location: string;
  temp_c: number;
  feels_like_c: number;
  condition: string;
  humidity: number;
  wind_kph: number;
  wind_dir: string;
  uv: number;
  icon: string;
  updated: string;
}

// Weather Widget Component
function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/weather?location=Jaipur');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setWeather(data);
    } catch (e) {
      setError('Weather unavailable');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather();
    // Refresh every 10 minutes
    const interval = setInterval(fetchWeather, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !weather) {
    return (
      <div className="bg-gradient-to-br from-sky-500/20 to-sky-500/5 border border-sky-500/20 rounded-xl p-5 flex items-center justify-center h-[140px]">
        <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
      </div>
    );
  }

  if (error && !weather) {
    return (
      <div className="bg-gradient-to-br from-zinc-500/20 to-zinc-500/5 border border-zinc-500/20 rounded-xl p-5 h-[140px]">
        <div className="flex items-center gap-2 text-zinc-400">
          <Cloud className="w-5 h-5" />
          <span className="text-sm">{error}</span>
        </div>
      </div>
    );
  }

  if (!weather) return null;

  // Determine if it's good gym weather
  const isGymWeather = weather.temp_c >= 10 && weather.temp_c <= 30 && weather.humidity < 85;

  return (
    <div className="bg-gradient-to-br from-sky-500/20 to-indigo-500/10 border border-sky-500/20 rounded-xl p-5 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 text-6xl opacity-20 -mr-2 -mt-2">
        {weather.icon}
      </div>
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{weather.icon}</span>
            <div>
              <div className="text-2xl font-bold">{weather.temp_c}°C</div>
              <div className="text-xs text-zinc-400">Feels like {weather.feels_like_c}°</div>
            </div>
          </div>
          <button 
            onClick={fetchWeather} 
            className="p-1.5 rounded hover:bg-white/10 transition-colors"
            title="Refresh weather"
          >
            <RefreshCw className={`w-4 h-4 text-zinc-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        
        <div className="text-sm text-zinc-300 mb-2">{weather.condition}</div>
        
        <div className="flex items-center gap-4 text-xs text-zinc-400">
          <div className="flex items-center gap-1">
            <Droplets className="w-3 h-3" />
            <span>{weather.humidity}%</span>
          </div>
          <div className="flex items-center gap-1">
            <Wind className="w-3 h-3" />
            <span>{weather.wind_kph} km/h {weather.wind_dir}</span>
          </div>
        </div>
        
        {isGymWeather && (
          <div className="mt-3 text-xs text-emerald-400 flex items-center gap-1">
            <span>💪</span> Good gym weather!
          </div>
        )}
      </div>
    </div>
  );
}

// Helper function to check if a date is overdue
function isOverdue(dueDate: string | null): boolean {
  if (!dueDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

// StatCard Component
function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colorClasses: Record<string, string> = {
    indigo: 'from-indigo-500/20 to-indigo-500/5 border-indigo-500/20',
    zinc: 'from-zinc-500/20 to-zinc-500/5 border-zinc-500/20',
    blue: 'from-blue-500/20 to-blue-500/5 border-blue-500/20',
    emerald: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/20',
    yellow: 'from-yellow-500/20 to-yellow-500/5 border-yellow-500/20',
  };
  return (
    <div className={`bg-gradient-to-br ${colorClasses[color]} border rounded-xl p-5`}>
      <div className="text-3xl font-bold mb-1">{value}</div>
      <div className="text-sm text-zinc-400">{label}</div>
    </div>
  );
}

// Task Item Component (compact for dashboard)
function TaskItem({ task, onStatusChange, compact }: { 
  task: Task; 
  onStatusChange: (id: string, status: Task['status']) => void; 
  compact?: boolean 
}) {
  const taskAssignee = (task as any).assignee;
  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg ${
      task.priority === 'urgent' ? 'bg-red-500/10 border border-red-500/20' : 'bg-[#252525]'
    }`}>
      <input
        type="checkbox"
        checked={task.status === 'done'}
        onChange={() => onStatusChange(task.id, task.status === 'done' ? 'todo' : 'done')}
        className="w-4 h-4 rounded"
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          {task.source === 'zenith' && <span title="Created by Zenith"><Bot className="w-3 h-3 text-indigo-400" /></span>}
          {taskAssignee === 'zenith' && <span title="Assigned to Zenith"><Zap className="w-3 h-3 text-yellow-400" /></span>}
          <span className={`text-sm ${task.status === 'done' ? 'line-through text-zinc-500' : ''} ${compact ? 'truncate' : ''}`}>
            {task.title}
          </span>
        </div>
      </div>
      {taskAssignee === 'zenith' && !compact && (
        <span className="text-xs px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">⚡ Zenith</span>
      )}
      {task.project_name && !compact && (
        <span className="text-xs px-2 py-0.5 rounded bg-[#2e2e2e] text-zinc-400">{task.project_name}</span>
      )}
    </div>
  );
}

interface DashboardViewProps {
  stats: Stats | null;
  tasks: Task[];
  ideas: Idea[];
  onStatusChange: (id: string, status: Task['status']) => void;
}

// Get time-aware greeting
function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Working late';
}

// Get day context
function getDayContext(): string {
  const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${day}, ${date}`;
}

export function DashboardView({ stats, tasks, ideas, onStatusChange }: DashboardViewProps) {
  const urgentTasks = tasks.filter(t => t.priority === 'urgent' && t.status !== 'done');
  const overdueTasks = tasks.filter(t => t.status !== 'done' && isOverdue(t.due_date));
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress');
  const todaysTasks = tasks.filter(t => t.status !== 'done' && t.due_date && new Date(t.due_date).toDateString() === new Date().toDateString());
  const recentIdeas = ideas.slice(0, 3);
  
  const greeting = getGreeting();
  const dayContext = getDayContext();

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h2 className="text-2xl font-bold mb-1">{greeting}, Rishi ⚡</h2>
        <p className="text-zinc-500">{dayContext} • {todaysTasks.length > 0 ? `${todaysTasks.length} task${todaysTasks.length > 1 ? 's' : ''} due today` : "Here's your overview"}</p>
      </div>

      {/* Stats Cards + Weather */}
      <div className="grid grid-cols-6 gap-4">
        <StatCard label="Total Tasks" value={stats?.total_tasks || 0} color="indigo" />
        <StatCard label="To Do" value={stats?.todo || 0} color="zinc" />
        <StatCard label="In Progress" value={stats?.in_progress || 0} color="blue" />
        <StatCard label="Completed" value={stats?.done || 0} color="emerald" />
        <StatCard label="Ideas" value={stats?.ideas || 0} color="yellow" />
        <WeatherWidget />
      </div>

      {/* Overdue Alert */}
      {overdueTasks.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-red-400" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-red-400">
              {overdueTasks.length} Overdue Task{overdueTasks.length > 1 ? 's' : ''}
            </h3>
            <p className="text-sm text-zinc-400">
              {overdueTasks.map(t => t.title).slice(0, 2).join(', ')}
              {overdueTasks.length > 2 ? ` and ${overdueTasks.length - 2} more` : ''}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* Urgent Tasks */}
        <div className="bg-[#1a1a1a] rounded-xl border border-[#2e2e2e] p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <h3 className="font-semibold">Urgent Tasks</h3>
          </div>
          {urgentTasks.length === 0 ? (
            <p className="text-zinc-500 text-sm">No urgent tasks. Nice! 🎉</p>
          ) : (
            <div className="space-y-2">
              {urgentTasks.slice(0, 4).map(task => (
                <TaskItem key={task.id} task={task} onStatusChange={onStatusChange} compact />
              ))}
            </div>
          )}
        </div>

        {/* In Progress Tasks */}
        <div className="bg-[#1a1a1a] rounded-xl border border-[#2e2e2e] p-5">
          <div className="flex items-center gap-2 mb-4">
            <Loader2 className="w-5 h-5 text-blue-400" />
            <h3 className="font-semibold">In Progress</h3>
          </div>
          {inProgressTasks.length === 0 ? (
            <p className="text-zinc-500 text-sm">No tasks in progress</p>
          ) : (
            <div className="space-y-2">
              {inProgressTasks.slice(0, 4).map(task => (
                <TaskItem key={task.id} task={task} onStatusChange={onStatusChange} compact />
              ))}
            </div>
          )}
        </div>

        {/* Recent Ideas */}
        <div className="bg-[#1a1a1a] rounded-xl border border-[#2e2e2e] p-5">
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb className="w-5 h-5 text-yellow-400" />
            <h3 className="font-semibold">Recent Ideas</h3>
          </div>
          {recentIdeas.length === 0 ? (
            <p className="text-zinc-500 text-sm">No ideas yet. Start capturing!</p>
          ) : (
            <div className="space-y-2">
              {recentIdeas.map(idea => (
                <div key={idea.id} className="p-3 bg-[#252525] rounded-lg">
                  <div className="flex items-center gap-2">
                    {idea.source === 'zenith' && <Bot className="w-3 h-3 text-indigo-400" />}
                    <span className="text-sm font-medium">{idea.title}</span>
                  </div>
                  <span className="text-xs text-zinc-500">{idea.category}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
