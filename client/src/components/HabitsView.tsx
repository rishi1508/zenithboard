import { useState, useEffect } from 'react';
import { Target, Plus, Check, X, Trash2 } from 'lucide-react';
import * as api from '../api';
import type { Habit } from '../types';

export function HabitsView() {
  const [todayHabits, setTodayHabits] = useState<Habit[]>([]);
  const [showNewHabit, setShowNewHabit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadTodayHabits();
  }, []);

  useEffect(() => {
    loadTodayHabits();
  }, [selectedDate]);

  const loadData = async () => {
    setLoading(true);
    await loadTodayHabits();
    setLoading(false);
  };

  const loadTodayHabits = async () => {
    try {
      // Get habits with today's completion status
      const habitsData = await api.getHabits();
      const logs = await api.getHabitLogs({ date: selectedDate });
      
      const habitsWithStatus = habitsData.map(h => ({
        ...h,
        completed: logs.some(l => l.habit_id === h.id && l.completed === 1)
      }));
      
      setTodayHabits(habitsWithStatus);
    } catch (error) {
      console.error('Failed to load today habits:', error);
    }
  };

  const handleToggle = async (habit: Habit) => {
    await api.logHabit(habit.id, { date: selectedDate, completed: !habit.completed });
    loadTodayHabits();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this habit?')) {
      await api.deleteHabit(id);
      loadData();
      loadTodayHabits();
    }
  };

  const completedCount = todayHabits.filter(h => h.completed).length;
  const totalCount = todayHabits.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Generate week view
  const generateWeek = () => {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      days.push({
        date: d,
        dateStr: d.toISOString().split('T')[0],
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        isToday: i === 0,
        isSelected: d.toISOString().split('T')[0] === selectedDate
      });
    }
    return days;
  };

  const week = generateWeek();

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-1">Daily Habits</h2>
          <p className="text-zinc-500">Build consistency, one day at a time</p>
        </div>
        <button
          onClick={() => setShowNewHabit(true)}
          className="h-10 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Habit
        </button>
      </div>

      {/* Week Selector */}
      <div className="flex gap-2">
        {week.map(day => (
          <button
            key={day.dateStr}
            onClick={() => setSelectedDate(day.dateStr)}
            className={`flex-1 py-3 rounded-xl text-center transition-colors ${
              day.isSelected
                ? 'bg-indigo-600 text-white'
                : day.isToday
                ? 'bg-[#252525] ring-2 ring-indigo-500/30'
                : 'bg-[#1a1a1a] hover:bg-[#252525]'
            }`}
          >
            <div className="text-xs text-zinc-400">{day.dayName}</div>
            <div className="text-lg font-bold">{day.dayNum}</div>
          </button>
        ))}
      </div>

      {/* Progress Card */}
      <div className="bg-gradient-to-br from-indigo-500/20 to-purple-500/10 border border-indigo-500/20 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">
              {selectedDate === new Date().toISOString().split('T')[0] ? "Today's Progress" : new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </h3>
            <p className="text-zinc-400 text-sm">{completedCount} of {totalCount} habits completed</p>
          </div>
          <div className="text-4xl font-bold text-indigo-400">{progressPercent}%</div>
        </div>
        <div className="h-3 bg-[#252525] rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Habits List */}
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
        <h3 className="font-semibold mb-4">Habits</h3>
        {loading ? (
          <div className="text-center py-8 text-zinc-500">Loading...</div>
        ) : todayHabits.length === 0 ? (
          <div className="text-center py-8 text-zinc-500">
            <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No habits yet. Create one to start tracking!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayHabits.map(habit => (
              <div 
                key={habit.id} 
                className={`group flex items-center gap-4 p-4 rounded-xl transition-colors cursor-pointer ${
                  habit.completed ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-[#252525] hover:bg-[#2e2e2e]'
                }`}
                onClick={() => handleToggle(habit)}
              >
                <div 
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all ${
                    habit.completed 
                      ? 'bg-emerald-500 text-white' 
                      : 'bg-[#1a1a1a] border-2 border-[#3e3e3e]'
                  }`}
                  style={{ backgroundColor: habit.completed ? undefined : `${habit.color}20`, borderColor: habit.completed ? undefined : habit.color }}
                >
                  {habit.completed ? <Check className="w-5 h-5" /> : habit.icon}
                </div>
                <div className="flex-1">
                  <div className={`font-medium ${habit.completed ? 'line-through text-zinc-500' : ''}`}>{habit.name}</div>
                  {habit.description && <div className="text-sm text-zinc-500">{habit.description}</div>}
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); handleDelete(habit.id); }} 
                  className="p-2 hover:bg-red-500/20 rounded-lg text-zinc-400 hover:text-red-400 opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Habit Modal */}
      {showNewHabit && (
        <HabitModal onClose={() => setShowNewHabit(false)} onSave={async (data) => {
          await api.createHabit(data);
          loadData();
          loadTodayHabits();
          setShowNewHabit(false);
        }} />
      )}
    </div>
  );
}

function HabitModal({ onClose, onSave }: { onClose: () => void; onSave: (data: Partial<Habit>) => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('✓');
  const [color, setColor] = useState('#6366f1');

  const icons = ['✓', '💪', '📚', '🧘', '💧', '🏃', '🎯', '💤', '🥗', '💊', '📝', '🧠'];
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#0ea5e9'];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">New Habit</h2>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); if (name.trim()) onSave({ name, description: description || null, icon, color }); }} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Name</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Morning Exercise" className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg focus:outline-none focus:border-indigo-500" autoFocus />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Description (optional)</label>
            <input type="text" value={description} onChange={e => setDescription(e.target.value)} placeholder="Quick note about this habit" className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Icon</label>
            <div className="flex gap-2 flex-wrap">
              {icons.map(i => (
                <button key={i} type="button" onClick={() => setIcon(i)} className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg ${icon === i ? 'bg-indigo-600 ring-2 ring-white/30' : 'bg-[#252525]'}`}>
                  {i}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Color</label>
            <div className="flex gap-2">
              {colors.map(c => (
                <button key={c} type="button" onClick={() => setColor(c)} className={`w-8 h-8 rounded-lg ${color === c ? 'ring-2 ring-white/30 scale-110' : ''}`} style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg font-medium">Cancel</button>
            <button type="submit" className="flex-1 h-11 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium">Create Habit</button>
          </div>
        </form>
      </div>
    </div>
  );
}
