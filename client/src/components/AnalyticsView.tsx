import { useState, useEffect } from 'react';
import { 
  BarChart3, TrendingUp, Flame, Loader2, Bot, Clock, 
  CheckSquare, Award, Check, FolderKanban 
} from 'lucide-react';
import * as api from '../api';
import type { Task, Project } from '../types';
import { formatMinutes } from '../utils';

interface Props {
  tasks: Task[];
  projects: Project[];
}

export function AnalyticsView({ tasks, projects }: Props) {
  const [timeStats, setTimeStats] = useState<{ total_time_logged: number; time_today: number; time_this_week: number; avg_time_per_task: number } | null>(null);
  
  useEffect(() => {
    api.getTimeStats(7).then(setTimeStats).catch(() => {});
  }, []);
  
  // Calculate time metrics from tasks
  const totalTimeLogged = tasks.reduce((sum, t) => sum + (t.time_spent_minutes || 0), 0);
  const tasksWithTime = tasks.filter(t => t.time_spent_minutes && t.time_spent_minutes > 0).length;
  const tasksWithEstimates = tasks.filter(t => t.estimated_minutes).length;
  const overEstimated = tasks.filter(t => t.estimated_minutes && t.time_spent_minutes && t.time_spent_minutes < t.estimated_minutes).length;
  const underEstimated = tasks.filter(t => t.estimated_minutes && t.time_spent_minutes && t.time_spent_minutes > t.estimated_minutes).length;
  
  // Calculate metrics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
  const todoTasks = tasks.filter(t => t.status === 'todo').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  // Priority breakdown
  const urgentTasks = tasks.filter(t => t.priority === 'urgent').length;
  const highTasks = tasks.filter(t => t.priority === 'high').length;
  const mediumTasks = tasks.filter(t => t.priority === 'medium').length;
  const lowTasks = tasks.filter(t => t.priority === 'low').length;
  
  // Tasks by source
  const zenithTasks = tasks.filter(t => t.source === 'zenith').length;
  const userTasks = tasks.filter(t => t.source !== 'zenith').length;
  
  // Calculate weekly productivity (last 7 days)
  const now = new Date();
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now);
    date.setDate(date.getDate() - (6 - i));
    return {
      day: weekDays[date.getDay()],
      date: date.toISOString().split('T')[0],
      completed: 0,
      created: 0
    };
  });
  
  tasks.forEach(task => {
    const createdDate = task.created_at.split(' ')[0];
    const updatedDate = task.updated_at?.split(' ')[0];
    
    const createdDay = last7Days.find(d => d.date === createdDate);
    if (createdDay) createdDay.created++;
    
    if (task.status === 'done' && updatedDate) {
      const completedDay = last7Days.find(d => d.date === updatedDate);
      if (completedDay) completedDay.completed++;
    }
  });
  
  const maxActivity = Math.max(...last7Days.map(d => Math.max(d.completed, d.created)), 1);
  
  // Recent activity (last 5 completed tasks)
  const recentCompleted = tasks
    .filter(t => t.status === 'done')
    .sort((a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime())
    .slice(0, 5);
  
  // Project progress
  const projectStats = projects.map(project => {
    const projectTasks = tasks.filter(t => t.project_id === project.id);
    const done = projectTasks.filter(t => t.status === 'done').length;
    const total = projectTasks.length;
    return {
      ...project,
      done,
      total,
      progress: total > 0 ? Math.round((done / total) * 100) : 0
    };
  }).filter(p => p.total > 0);
  
  // Calculate streak (consecutive days with completed tasks)
  const calculateStreak = () => {
    const completedDates = new Set(
      tasks
        .filter(t => t.status === 'done' && t.updated_at)
        .map(t => t.updated_at!.split(' ')[0])
    );
    
    let streak = 0;
    const today = new Date();
    
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      if (completedDates.has(dateStr)) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }
    
    return streak;
  };
  
  const streak = calculateStreak();

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h2 className="text-2xl font-bold mb-1">Analytics</h2>
        <p className="text-zinc-500">Track your productivity and progress</p>
      </div>
      
      {/* Overview Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-zinc-400 text-sm">Completion Rate</span>
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-emerald-400">{completionRate}%</div>
          <div className="text-xs text-zinc-500 mt-1">{completedTasks} of {totalTasks} tasks</div>
        </div>
        
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-zinc-400 text-sm">Current Streak</span>
            <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
              <Flame className="w-5 h-5 text-orange-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-orange-400">{streak}</div>
          <div className="text-xs text-zinc-500 mt-1">{streak === 1 ? 'day' : 'days'} of activity</div>
        </div>
        
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-zinc-400 text-sm">Active Tasks</span>
            <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div className="text-3xl font-bold">{inProgressTasks + todoTasks}</div>
          <div className="text-xs text-zinc-500 mt-1">{inProgressTasks} in progress, {todoTasks} todo</div>
        </div>
        
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-zinc-400 text-sm">Zenith Tasks</span>
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
              <Bot className="w-5 h-5 text-purple-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-purple-400">{zenithTasks}</div>
          <div className="text-xs text-zinc-500 mt-1">vs {userTasks} created by you</div>
        </div>
      </div>

      {/* Time Tracking Summary */}
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-400" />
          Time Tracking
        </h3>
        <div className="grid grid-cols-5 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-emerald-400">{formatMinutes(totalTimeLogged)}</div>
            <div className="text-xs text-zinc-500">Total Logged</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{formatMinutes(timeStats?.time_today || 0)}</div>
            <div className="text-xs text-zinc-500">Today</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{formatMinutes(timeStats?.time_this_week || 0)}</div>
            <div className="text-xs text-zinc-500">This Week</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{tasksWithTime}</div>
            <div className="text-xs text-zinc-500">Tasks Tracked</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-400">{underEstimated}</div>
            <div className="text-xs text-zinc-500">Over Estimate</div>
          </div>
        </div>
        {tasksWithEstimates > 0 && (
          <div className="mt-4 pt-4 border-t border-[#2e2e2e] text-sm text-zinc-500 text-center">
            {tasksWithEstimates} tasks with estimates • {overEstimated} under budget • {underEstimated} over budget
          </div>
        )}
      </div>
      
      <div className="grid grid-cols-2 gap-6">
        {/* Weekly Activity Chart */}
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            Weekly Activity
          </h3>
          <div className="flex items-end gap-2 h-32">
            {last7Days.map((day, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex gap-0.5 items-end h-24">
                  <div 
                    className="flex-1 bg-emerald-500/60 rounded-t transition-all"
                    style={{ height: `${(day.completed / maxActivity) * 100}%`, minHeight: day.completed > 0 ? '4px' : '0' }}
                    title={`${day.completed} completed`}
                  />
                  <div 
                    className="flex-1 bg-indigo-500/60 rounded-t transition-all"
                    style={{ height: `${(day.created / maxActivity) * 100}%`, minHeight: day.created > 0 ? '4px' : '0' }}
                    title={`${day.created} created`}
                  />
                </div>
                <span className="text-xs text-zinc-500">{day.day}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-4 mt-3 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-emerald-500/60" />
              <span className="text-zinc-400">Completed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-indigo-500/60" />
              <span className="text-zinc-400">Created</span>
            </div>
          </div>
        </div>
        
        {/* Task Distribution */}
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-indigo-400" />
            Task Distribution
          </h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-zinc-400">To Do</span>
                <span>{todoTasks}</span>
              </div>
              <div className="h-2 bg-[#252525] rounded-full overflow-hidden">
                <div className="h-full bg-zinc-500 rounded-full transition-all" style={{ width: `${totalTasks > 0 ? (todoTasks / totalTasks) * 100 : 0}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-zinc-400">In Progress</span>
                <span>{inProgressTasks}</span>
              </div>
              <div className="h-2 bg-[#252525] rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${totalTasks > 0 ? (inProgressTasks / totalTasks) * 100 : 0}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-zinc-400">Completed</span>
                <span>{completedTasks}</span>
              </div>
              <div className="h-2 bg-[#252525] rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0}%` }} />
              </div>
            </div>
          </div>
          
          <div className="mt-6">
            <h4 className="text-sm text-zinc-400 mb-3">By Priority</h4>
            <div className="flex gap-2">
              {[
                { label: 'Urgent', count: urgentTasks, color: 'bg-red-500' },
                { label: 'High', count: highTasks, color: 'bg-orange-500' },
                { label: 'Medium', count: mediumTasks, color: 'bg-yellow-500' },
                { label: 'Low', count: lowTasks, color: 'bg-green-500' }
              ].map(p => (
                <div key={p.label} className="flex-1 text-center">
                  <div className={`w-full h-8 ${p.color}/20 rounded-lg flex items-center justify-center text-sm font-medium`}>
                    {p.count}
                  </div>
                  <span className="text-xs text-zinc-500 mt-1">{p.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-6">
        {/* Recent Completions */}
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-400" />
            Recent Completions
          </h3>
          {recentCompleted.length === 0 ? (
            <p className="text-zinc-500 text-sm">No completed tasks yet</p>
          ) : (
            <div className="space-y-3">
              {recentCompleted.map(task => (
                <div key={task.id} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                    <Check className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{task.title}</p>
                    <p className="text-xs text-zinc-500">
                      {task.updated_at ? new Date(task.updated_at.replace(' ', 'T')).toLocaleDateString() : 'Recently'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* Project Progress */}
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-indigo-400" />
            Project Progress
          </h3>
          {projectStats.length === 0 ? (
            <p className="text-zinc-500 text-sm">No projects with tasks yet</p>
          ) : (
            <div className="space-y-4">
              {projectStats.map(project => (
                <div key={project.id}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded" style={{ backgroundColor: project.color }} />
                      <span className="text-sm">{project.name}</span>
                    </div>
                    <span className="text-xs text-zinc-500">{project.done}/{project.total}</span>
                  </div>
                  <div className="h-2 bg-[#252525] rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all" 
                      style={{ width: `${project.progress}%`, backgroundColor: project.color }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
