import { useState, useEffect } from 'react';
import { Dumbbell, Plus, Calendar, Flame, Timer, Battery, Trash2, X } from 'lucide-react';
import * as api from '../api';
import type { Workout, WorkoutStats } from '../types';

export function FitnessView() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [showNewWorkout, setShowNewWorkout] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [workoutsData, statsData] = await Promise.all([
        api.getWorkouts({ limit: 30 }),
        api.getWorkoutStats(30)
      ]);
      setWorkouts(workoutsData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load fitness data:', error);
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this workout?')) {
      await api.deleteWorkout(id);
      loadData();
    }
  };

  const getTypeColor = (type: Workout['type']) => {
    switch (type) {
      case 'strength': return 'bg-indigo-500/20 text-indigo-400';
      case 'cardio': return 'bg-orange-500/20 text-orange-400';
      case 'rest': return 'bg-emerald-500/20 text-emerald-400';
      case 'active_recovery': return 'bg-cyan-500/20 text-cyan-400';
    }
  };

  const getTypeEmoji = (type: Workout['type']) => {
    switch (type) {
      case 'strength': return '💪';
      case 'cardio': return '🏃';
      case 'rest': return '😴';
      case 'active_recovery': return '🧘';
    }
  };

  // Generate calendar view (last 4 weeks, aligned to week start)
  const generateCalendar = () => {
    const days = [];
    const today = new Date();
    
    // Find the Monday 4 weeks ago (or earlier to fill the grid)
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 27);
    // Adjust to previous Monday (0=Sun, 1=Mon, ..., 6=Sat)
    const dayOfWeek = startDate.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startDate.setDate(startDate.getDate() - daysToMonday);
    
    // Generate 35 days (5 weeks to ensure we cover recent dates)
    for (let i = 0; i < 35; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const workout = workouts.find(w => w.date === dateStr);
      const isFuture = d > today;
      days.push({ date: d, dateStr, workout, isFuture });
    }
    return days;
  };

  const calendar = generateCalendar();

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-1">Fitness Tracker</h2>
          <p className="text-zinc-500">Track your workouts and progress</p>
        </div>
        <button
          onClick={() => setShowNewWorkout(true)}
          className="h-10 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Log Workout
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-5 gap-4">
          <div className="bg-gradient-to-br from-indigo-500/20 to-indigo-500/5 border border-indigo-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <Dumbbell className="w-4 h-4 text-indigo-400" />
              <span className="text-xs text-zinc-500">Workouts</span>
            </div>
            <div className="text-3xl font-bold">{stats.total_workouts}</div>
          </div>
          <div className="bg-gradient-to-br from-orange-500/20 to-orange-500/5 border border-orange-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="w-4 h-4 text-orange-400" />
              <span className="text-xs text-zinc-500">Streak</span>
            </div>
            <div className="text-3xl font-bold">{stats.streak} <span className="text-sm text-zinc-500">days</span></div>
          </div>
          <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 border border-emerald-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span className="text-xs text-zinc-500">Strength Days</span>
            </div>
            <div className="text-3xl font-bold">{stats.strength_days}</div>
          </div>
          <div className="bg-gradient-to-br from-blue-500/20 to-blue-500/5 border border-blue-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <Timer className="w-4 h-4 text-blue-400" />
              <span className="text-xs text-zinc-500">Avg Duration</span>
            </div>
            <div className="text-3xl font-bold">{Math.round(stats.avg_duration)} <span className="text-sm text-zinc-500">min</span></div>
          </div>
          <div className="bg-gradient-to-br from-yellow-500/20 to-yellow-500/5 border border-yellow-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <Battery className="w-4 h-4 text-yellow-400" />
              <span className="text-xs text-zinc-500">Avg Energy</span>
            </div>
            <div className="text-3xl font-bold">{stats.avg_energy.toFixed(1)} <span className="text-sm text-zinc-500">/ 5</span></div>
          </div>
        </div>
      )}

      {/* Calendar View */}
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
        <h3 className="font-semibold mb-4">Last 4 Weeks</h3>
        <div className="grid grid-cols-7 gap-2">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
            <div key={d} className="text-center text-xs text-zinc-500 mb-2">{d}</div>
          ))}
          {calendar.map(({ date, dateStr, workout, isFuture }) => {
            const isToday = dateStr === new Date().toISOString().split('T')[0];
            return (
              <div
                key={dateStr}
                className={`aspect-square rounded-lg flex items-center justify-center text-lg ${
                  isFuture 
                    ? 'bg-[#1a1a1a] text-zinc-700'
                    : workout 
                      ? getTypeColor(workout.type) 
                      : 'bg-[#252525] text-zinc-600'
                } ${isToday ? 'ring-2 ring-white/30' : ''}`}
                title={`${dateStr}${workout ? ` - ${workout.type}` : ''}`}
              >
                {workout && !isFuture ? getTypeEmoji(workout.type) : date.getDate()}
              </div>
            );
          })}
        </div>
        <div className="flex gap-4 mt-4 text-xs text-zinc-500">
          <span className="flex items-center gap-1">💪 Strength</span>
          <span className="flex items-center gap-1">🏃 Cardio</span>
          <span className="flex items-center gap-1">😴 Rest</span>
          <span className="flex items-center gap-1">🧘 Recovery</span>
        </div>
      </div>

      {/* Recent Workouts */}
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
        <h3 className="font-semibold mb-4">Recent Workouts</h3>
        {loading ? (
          <div className="text-center py-8 text-zinc-500">Loading...</div>
        ) : workouts.length === 0 ? (
          <div className="text-center py-8 text-zinc-500">
            <Dumbbell className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No workouts logged yet. Start tracking!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {workouts.slice(0, 10).map(workout => (
              <div key={workout.id} className="flex items-center gap-4 p-3 bg-[#252525] rounded-lg">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg ${getTypeColor(workout.type)}`}>
                  {getTypeEmoji(workout.type)}
                </div>
                <div className="flex-1">
                  <div className="font-medium capitalize">{workout.type.replace('_', ' ')}</div>
                  <div className="text-sm text-zinc-500">{new Date(workout.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
                </div>
                {workout.duration_minutes && (
                  <div className="text-sm text-zinc-400">{workout.duration_minutes} min</div>
                )}
                {workout.energy_level && (
                  <div className="text-sm text-yellow-400">⚡ {workout.energy_level}/5</div>
                )}
                <button onClick={() => handleDelete(workout.id)} className="p-2 hover:bg-red-500/20 rounded-lg text-zinc-400 hover:text-red-400">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Workout Modal */}
      {showNewWorkout && (
        <WorkoutModal onClose={() => setShowNewWorkout(false)} onSave={async (data) => {
          await api.createWorkout(data);
          loadData();
          setShowNewWorkout(false);
        }} />
      )}
    </div>
  );
}

function WorkoutModal({ onClose, onSave }: { onClose: () => void; onSave: (data: Partial<Workout>) => void }) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [type, setType] = useState<Workout['type']>('strength');
  const [duration, setDuration] = useState('');
  const [energy, setEnergy] = useState<number>(3);
  const [notes, setNotes] = useState('');

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Log Workout</h2>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); onSave({ date, type, duration_minutes: duration ? parseInt(duration) : null, energy_level: energy, notes: notes || null }); }} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Type</label>
              <select value={type} onChange={e => setType(e.target.value as Workout['type'])} className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg">
                <option value="strength">💪 Strength</option>
                <option value="cardio">🏃 Cardio</option>
                <option value="rest">😴 Rest Day</option>
                <option value="active_recovery">🧘 Active Recovery</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Duration (minutes)</label>
              <input type="number" value={duration} onChange={e => setDuration(e.target.value)} placeholder="60" className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Energy Level</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} type="button" onClick={() => setEnergy(n)} className={`flex-1 h-11 rounded-lg transition-colors ${energy >= n ? 'bg-yellow-500/30 text-yellow-400' : 'bg-[#252525] text-zinc-500'}`}>
                    ⚡
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Notes</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="How did it go?" rows={2} className="w-full px-4 py-3 bg-[#252525] border border-[#2e2e2e] rounded-lg resize-none" />
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg font-medium">Cancel</button>
            <button type="submit" className="flex-1 h-11 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium">Log Workout</button>
          </div>
        </form>
      </div>
    </div>
  );
}
