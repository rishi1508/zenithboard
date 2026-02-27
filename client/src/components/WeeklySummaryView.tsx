import React, { useMemo } from 'react';
import type { Task } from '../types';
import { Calendar, CheckCircle2, Clock, TrendingUp, Award, Target, Flame, AlertTriangle } from 'lucide-react';
import { formatMinutes } from '../utils';

interface WeeklySummaryViewProps {
  tasks: Task[];
}

export const WeeklySummaryView: React.FC<WeeklySummaryViewProps> = ({ tasks }) => {
  const weekData = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay() + 1); // Monday
    startOfWeek.setHours(0, 0, 0, 0);
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    // Last week for comparison
    const lastWeekStart = new Date(startOfWeek);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);
    const lastWeekEnd = new Date(endOfWeek);
    lastWeekEnd.setDate(lastWeekEnd.getDate() - 7);

    // Filter tasks
    const completedThisWeek = tasks.filter(t => {
      if (t.status !== 'done') return false;
      const updated = new Date(t.updated_at);
      return updated >= startOfWeek && updated <= endOfWeek;
    });

    const completedLastWeek = tasks.filter(t => {
      if (t.status !== 'done') return false;
      const updated = new Date(t.updated_at);
      return updated >= lastWeekStart && updated <= lastWeekEnd;
    });

    const createdThisWeek = tasks.filter(t => {
      const created = new Date(t.created_at);
      return created >= startOfWeek && created <= endOfWeek;
    });

    const overdueThisWeek = tasks.filter(t => {
      if (t.status === 'done' || !t.due_date) return false;
      const due = new Date(t.due_date);
      return due < now && due >= startOfWeek;
    });

    const upcomingDeadlines = tasks.filter(t => {
      if (t.status === 'done' || !t.due_date) return false;
      const due = new Date(t.due_date);
      return due > now && due <= endOfWeek;
    }).sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());

    // Time stats
    const timeThisWeek = completedThisWeek.reduce((sum, t) => sum + (t.time_spent_minutes || 0), 0);
    const timeLastWeek = completedLastWeek.reduce((sum, t) => sum + (t.time_spent_minutes || 0), 0);

    // Priority breakdown
    const byPriority = {
      urgent: completedThisWeek.filter(t => t.priority === 'urgent').length,
      high: completedThisWeek.filter(t => t.priority === 'high').length,
      medium: completedThisWeek.filter(t => t.priority === 'medium').length,
      low: completedThisWeek.filter(t => t.priority === 'low').length,
    };

    // Day-by-day breakdown
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dailyStats = dayNames.map((name, i) => {
      const dayStart = new Date(startOfWeek);
      dayStart.setDate(startOfWeek.getDate() + i);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);
      
      const completed = completedThisWeek.filter(t => {
        const updated = new Date(t.updated_at);
        return updated >= dayStart && updated <= dayEnd;
      }).length;

      const isPast = dayStart < now;
      const isToday = dayStart.toDateString() === now.toDateString();

      return { name, completed, isPast, isToday };
    });

    // Calculate streak (consecutive days with completions)
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < 30; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() - i);
      const dayEnd = new Date(checkDate);
      dayEnd.setHours(23, 59, 59, 999);
      
      const hasCompletion = tasks.some(t => {
        if (t.status !== 'done') return false;
        const updated = new Date(t.updated_at);
        return updated >= checkDate && updated <= dayEnd;
      });
      
      if (hasCompletion) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    // Week-over-week change
    const completionChange = completedLastWeek.length > 0 
      ? Math.round(((completedThisWeek.length - completedLastWeek.length) / completedLastWeek.length) * 100)
      : completedThisWeek.length > 0 ? 100 : 0;

    return {
      startOfWeek,
      endOfWeek,
      completedThisWeek,
      completedLastWeek,
      createdThisWeek,
      overdueThisWeek,
      upcomingDeadlines,
      timeThisWeek,
      timeLastWeek,
      byPriority,
      dailyStats,
      streak,
      completionChange,
    };
  }, [tasks]);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  const formatDayDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Calendar className="w-7 h-7 text-indigo-400" />
            Weekly Summary
          </h1>
          <p className="text-zinc-400 mt-1">
            {formatDate(weekData.startOfWeek)} — {formatDate(weekData.endOfWeek)}
          </p>
        </div>
        {weekData.streak > 0 && (
          <div className="flex items-center gap-2 bg-orange-500/20 text-orange-400 px-4 py-2 rounded-lg">
            <Flame className="w-5 h-5" />
            <span className="font-semibold">{weekData.streak} day streak!</span>
          </div>
        )}
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-800/50 rounded-xl p-4 border border-zinc-700/50">
          <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
            <CheckCircle2 className="w-4 h-4" />
            Completed
          </div>
          <div className="text-3xl font-bold text-white">{weekData.completedThisWeek.length}</div>
          <div className={`text-sm mt-1 ${weekData.completionChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {weekData.completionChange >= 0 ? '↑' : '↓'} {Math.abs(weekData.completionChange)}% vs last week
          </div>
        </div>

        <div className="bg-zinc-800/50 rounded-xl p-4 border border-zinc-700/50">
          <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
            <Clock className="w-4 h-4" />
            Time Tracked
          </div>
          <div className="text-3xl font-bold text-white">
            {formatMinutes(weekData.timeThisWeek) || '0m'}
          </div>
          <div className="text-sm text-zinc-500 mt-1">
            {weekData.timeLastWeek > 0 ? `${formatMinutes(weekData.timeLastWeek)} last week` : 'Start tracking!'}
          </div>
        </div>

        <div className="bg-zinc-800/50 rounded-xl p-4 border border-zinc-700/50">
          <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
            <TrendingUp className="w-4 h-4" />
            Created
          </div>
          <div className="text-3xl font-bold text-white">{weekData.createdThisWeek.length}</div>
          <div className="text-sm text-zinc-500 mt-1">
            new tasks this week
          </div>
        </div>

        <div className="bg-zinc-800/50 rounded-xl p-4 border border-zinc-700/50">
          <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
            <Target className="w-4 h-4" />
            Completion Rate
          </div>
          <div className="text-3xl font-bold text-white">
            {weekData.createdThisWeek.length > 0 
              ? Math.round((weekData.completedThisWeek.length / weekData.createdThisWeek.length) * 100) 
              : 0}%
          </div>
          <div className="text-sm text-zinc-500 mt-1">
            of tasks created
          </div>
        </div>
      </div>

      {/* Daily Activity Chart */}
      <div className="bg-zinc-800/50 rounded-xl p-6 border border-zinc-700/50">
        <h2 className="text-lg font-semibold text-white mb-4">Daily Activity</h2>
        <div className="flex items-end justify-between gap-2 h-32">
          {weekData.dailyStats.map((day, i) => {
            const maxCompleted = Math.max(...weekData.dailyStats.map(d => d.completed), 1);
            const height = (day.completed / maxCompleted) * 100;
            
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full flex flex-col items-center justify-end h-24">
                  {day.completed > 0 && (
                    <span className="text-xs text-zinc-400 mb-1">{day.completed}</span>
                  )}
                  <div 
                    className={`w-full rounded-t transition-all ${
                      day.isToday 
                        ? 'bg-indigo-500' 
                        : day.isPast 
                          ? 'bg-emerald-500/70' 
                          : 'bg-zinc-700'
                    }`}
                    style={{ height: `${Math.max(height, day.completed > 0 ? 10 : 4)}%` }}
                  />
                </div>
                <span className={`text-xs ${day.isToday ? 'text-indigo-400 font-semibold' : 'text-zinc-500'}`}>
                  {day.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Priority Breakdown */}
        <div className="bg-zinc-800/50 rounded-xl p-6 border border-zinc-700/50">
          <h2 className="text-lg font-semibold text-white mb-4">Completed by Priority</h2>
          <div className="space-y-3">
            {[
              { label: 'Urgent', count: weekData.byPriority.urgent, color: 'bg-red-500' },
              { label: 'High', count: weekData.byPriority.high, color: 'bg-orange-500' },
              { label: 'Medium', count: weekData.byPriority.medium, color: 'bg-yellow-500' },
              { label: 'Low', count: weekData.byPriority.low, color: 'bg-zinc-500' },
            ].map(({ label, count, color }) => {
              const total = weekData.completedThisWeek.length || 1;
              const pct = Math.round((count / total) * 100);
              return (
                <div key={label} className="flex items-center gap-3">
                  <span className="text-sm text-zinc-400 w-16">{label}</span>
                  <div className="flex-1 h-3 bg-zinc-700 rounded-full overflow-hidden">
                    <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-sm text-zinc-300 w-8 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="bg-zinc-800/50 rounded-xl p-6 border border-zinc-700/50">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-indigo-400" />
            Upcoming This Week
          </h2>
          {weekData.upcomingDeadlines.length === 0 ? (
            <p className="text-zinc-500 text-sm">No upcoming deadlines this week 🎉</p>
          ) : (
            <div className="space-y-2">
              {weekData.upcomingDeadlines.slice(0, 5).map(task => (
                <div key={task.id} className="flex items-center justify-between py-2 border-b border-zinc-700/50 last:border-0">
                  <span className="text-sm text-zinc-300 truncate flex-1 mr-2">{task.title}</span>
                  <span className="text-xs text-zinc-500">{formatDayDate(task.due_date!)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Overdue Alert */}
      {weekData.overdueThisWeek.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <div className="flex items-center gap-2 text-red-400 mb-3">
            <AlertTriangle className="w-5 h-5" />
            <span className="font-semibold">{weekData.overdueThisWeek.length} tasks became overdue this week</span>
          </div>
          <div className="space-y-1">
            {weekData.overdueThisWeek.slice(0, 3).map(task => (
              <div key={task.id} className="text-sm text-red-300/80">• {task.title}</div>
            ))}
            {weekData.overdueThisWeek.length > 3 && (
              <div className="text-sm text-red-400/60">...and {weekData.overdueThisWeek.length - 3} more</div>
            )}
          </div>
        </div>
      )}

      {/* Accomplishments */}
      {weekData.completedThisWeek.length > 0 && (
        <div className="bg-zinc-800/50 rounded-xl p-6 border border-zinc-700/50">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-400" />
            This Week's Accomplishments
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {weekData.completedThisWeek.slice(0, 10).map(task => (
              <div key={task.id} className="flex items-center gap-2 py-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span className="text-sm text-zinc-300 truncate">{task.title}</span>
                {(task.time_spent_minutes ?? 0) > 0 && (
                  <span className="text-xs text-zinc-500 ml-auto">{formatMinutes(task.time_spent_minutes)}</span>
                )}
              </div>
            ))}
          </div>
          {weekData.completedThisWeek.length > 10 && (
            <p className="text-sm text-zinc-500 mt-3">
              ...and {weekData.completedThisWeek.length - 10} more tasks!
            </p>
          )}
        </div>
      )}

      {/* Insights */}
      <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-xl p-6 border border-indigo-500/20">
        <h2 className="text-lg font-semibold text-white mb-3">💡 Weekly Insights</h2>
        <div className="space-y-2 text-sm text-zinc-300">
          {weekData.completedThisWeek.length > weekData.completedLastWeek.length && (
            <p>• Great progress! You completed {weekData.completedThisWeek.length - weekData.completedLastWeek.length} more tasks than last week.</p>
          )}
          {weekData.byPriority.urgent + weekData.byPriority.high > weekData.byPriority.medium + weekData.byPriority.low && (
            <p>• You're tackling the important stuff — {weekData.byPriority.urgent + weekData.byPriority.high} high-priority tasks completed!</p>
          )}
          {weekData.streak >= 3 && (
            <p>• Keep the momentum! You're on a {weekData.streak}-day streak. 🔥</p>
          )}
          {weekData.overdueThisWeek.length === 0 && weekData.completedThisWeek.length > 0 && (
            <p>• No overdue tasks this week — excellent time management!</p>
          )}
          {weekData.upcomingDeadlines.length > 0 && (
            <p>• {weekData.upcomingDeadlines.length} deadline{weekData.upcomingDeadlines.length !== 1 ? 's' : ''} coming up — stay focused!</p>
          )}
          {weekData.completedThisWeek.length === 0 && (
            <p>• No completions yet this week. Pick a small task to build momentum!</p>
          )}
        </div>
      </div>
    </div>
  );
};
