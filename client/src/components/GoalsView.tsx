import { useState, useEffect } from 'react';
import { Target, Plus, Check, X, Trash2, Flag, Calendar, TrendingUp } from 'lucide-react';
import * as api from '../api';
import type { Goal } from '../types';

export function GoalsView() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [showNewGoal, setShowNewGoal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('active');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const goalsData = await api.getGoals();
      setGoals(goalsData);
    } catch (error) {
      console.error('Failed to load goals:', error);
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this goal and all its milestones?')) {
      await api.deleteGoal(id);
      loadData();
    }
  };

  const handleToggleMilestone = async (milestoneId: string) => {
    await api.toggleMilestone(milestoneId);
    loadData();
  };

  const handleCompleteGoal = async (goal: Goal) => {
    await api.updateGoal(goal.id, { ...goal, status: goal.status === 'completed' ? 'active' : 'completed', progress: goal.status === 'completed' ? goal.progress : 100 });
    loadData();
  };

  const getCategoryIcon = (category: Goal['category']) => {
    switch (category) {
      case 'career': return '💼';
      case 'fitness': return '💪';
      case 'financial': return '💰';
      case 'personal': return '🎯';
      case 'learning': return '📚';
    }
  };

  const getCategoryColorClasses = (category: Goal['category']) => {
    switch (category) {
      case 'career': return { bg: 'bg-indigo-500/20', text: 'text-indigo-400' };
      case 'fitness': return { bg: 'bg-emerald-500/20', text: 'text-emerald-400' };
      case 'financial': return { bg: 'bg-yellow-500/20', text: 'text-yellow-400' };
      case 'personal': return { bg: 'bg-purple-500/20', text: 'text-purple-400' };
      case 'learning': return { bg: 'bg-blue-500/20', text: 'text-blue-400' };
    }
  };

  const filteredGoals = goals.filter(g => {
    if (filter === 'all') return true;
    if (filter === 'active') return g.status === 'active';
    if (filter === 'completed') return g.status === 'completed';
    return true;
  });

  const activeGoals = goals.filter(g => g.status === 'active');
  const completedGoals = goals.filter(g => g.status === 'completed');
  const avgProgress = activeGoals.length > 0 
    ? Math.round(activeGoals.reduce((sum, g) => sum + g.progress, 0) / activeGoals.length) 
    : 0;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-1">Goals</h2>
          <p className="text-zinc-500">Track your long-term objectives</p>
        </div>
        <button
          onClick={() => setShowNewGoal(true)}
          className="h-10 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Goal
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-indigo-500/20 to-indigo-500/5 border border-indigo-500/20 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-indigo-400" />
            <span className="text-xs text-zinc-500">Active Goals</span>
          </div>
          <div className="text-3xl font-bold">{activeGoals.length}</div>
        </div>
        <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 border border-emerald-500/20 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span className="text-xs text-zinc-500">Completed</span>
          </div>
          <div className="text-3xl font-bold">{completedGoals.length}</div>
        </div>
        <div className="bg-gradient-to-br from-purple-500/20 to-purple-500/5 border border-purple-500/20 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-purple-400" />
            <span className="text-xs text-zinc-500">Avg Progress</span>
          </div>
          <div className="text-3xl font-bold">{avgProgress}%</div>
        </div>
        <div className="bg-gradient-to-br from-orange-500/20 to-orange-500/5 border border-orange-500/20 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Flag className="w-4 h-4 text-orange-400" />
            <span className="text-xs text-zinc-500">Milestones</span>
          </div>
          <div className="text-3xl font-bold">{goals.reduce((sum, g) => sum + (g.milestones?.length || 0), 0)}</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(['active', 'completed', 'all'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm capitalize transition-colors ${
              filter === f ? 'bg-indigo-600 text-white' : 'bg-[#1a1a1a] text-zinc-400 hover:bg-[#252525]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Goals List */}
      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : filteredGoals.length === 0 ? (
        <div className="text-center py-12 text-zinc-500">
          <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No goals yet. Set your first goal!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredGoals.map(goal => (
            <div key={goal.id} className={`bg-[#1a1a1a] border rounded-xl p-5 ${goal.status === 'completed' ? 'border-emerald-500/30' : 'border-[#2e2e2e]'}`}>
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${getCategoryColorClasses(goal.category).bg}`}>
                  {getCategoryIcon(goal.category)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className={`font-semibold ${goal.status === 'completed' ? 'line-through text-zinc-500' : ''}`}>{goal.title}</h3>
                    <span className={`px-2 py-0.5 rounded text-xs capitalize ${getCategoryColorClasses(goal.category).bg} ${getCategoryColorClasses(goal.category).text}`}>
                      {goal.category}
                    </span>
                  </div>
                  {goal.description && <p className="text-sm text-zinc-500 mt-1">{goal.description}</p>}
                  
                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-zinc-400">Progress</span>
                      <span className="text-white font-medium">{goal.progress}%</span>
                    </div>
                    <div className="h-2 bg-[#252525] rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          goal.progress === 100 ? 'bg-emerald-500' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Milestones */}
                  {goal.milestones && goal.milestones.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {goal.milestones.map(milestone => (
                        <div 
                          key={milestone.id} 
                          onClick={() => handleToggleMilestone(milestone.id)}
                          className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                            milestone.completed ? 'bg-emerald-500/10' : 'bg-[#252525] hover:bg-[#2e2e2e]'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
                            milestone.completed ? 'bg-emerald-500 text-white' : 'border-2 border-zinc-600'
                          }`}>
                            {milestone.completed && <Check className="w-3 h-3" />}
                          </div>
                          <span className={`text-sm ${milestone.completed ? 'line-through text-zinc-500' : ''}`}>
                            {milestone.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Target Date */}
                  {goal.target_date && (
                    <div className="flex items-center gap-2 mt-3 text-sm text-zinc-500">
                      <Calendar className="w-4 h-4" />
                      <span>Target: {new Date(goal.target_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button 
                    onClick={() => handleCompleteGoal(goal)}
                    className={`p-2 rounded-lg transition-colors ${
                      goal.status === 'completed' 
                        ? 'bg-emerald-500/20 text-emerald-400' 
                        : 'hover:bg-emerald-500/20 text-zinc-400 hover:text-emerald-400'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(goal.id)} className="p-2 hover:bg-red-500/20 rounded-lg text-zinc-400 hover:text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Goal Modal */}
      {showNewGoal && (
        <GoalModal onClose={() => setShowNewGoal(false)} onSave={async (data) => {
          await api.createGoal(data);
          loadData();
          setShowNewGoal(false);
        }} />
      )}
    </div>
  );
}

function GoalModal({ onClose, onSave }: { onClose: () => void; onSave: (data: { title: string; description?: string | null; category?: string; target_date?: string | null; milestones?: string[] }) => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Goal['category']>('personal');
  const [targetDate, setTargetDate] = useState('');
  const [milestones, setMilestones] = useState<string[]>(['']);

  const addMilestone = () => setMilestones([...milestones, '']);
  const updateMilestone = (index: number, value: string) => {
    const updated = [...milestones];
    updated[index] = value;
    setMilestones(updated);
  };
  const removeMilestone = (index: number) => {
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">New Goal</h2>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => { 
          e.preventDefault(); 
          if (title.trim()) {
            const filteredMilestones = milestones.filter(m => m.trim());
            onSave({ title, description: description || null, category, target_date: targetDate || null, milestones: filteredMilestones.length > 0 ? filteredMilestones : undefined }); 
          }
        }} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Title</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Get promoted to Senior Engineer" className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg focus:outline-none focus:border-indigo-500" autoFocus />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Why is this goal important?" rows={2} className="w-full px-4 py-3 bg-[#252525] border border-[#2e2e2e] rounded-lg resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Category</label>
              <select value={category} onChange={e => setCategory(e.target.value as Goal['category'])} className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg">
                <option value="career">💼 Career</option>
                <option value="fitness">💪 Fitness</option>
                <option value="financial">💰 Financial</option>
                <option value="personal">🎯 Personal</option>
                <option value="learning">📚 Learning</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Target Date</label>
              <input type="date" value={targetDate} onChange={e => setTargetDate(e.target.value)} className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Milestones (optional)</label>
            <div className="space-y-2">
              {milestones.map((m, i) => (
                <div key={i} className="flex gap-2">
                  <input 
                    type="text" 
                    value={m} 
                    onChange={e => updateMilestone(i, e.target.value)} 
                    placeholder={`Milestone ${i + 1}`} 
                    className="flex-1 h-10 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg text-sm" 
                  />
                  {milestones.length > 1 && (
                    <button type="button" onClick={() => removeMilestone(i)} className="p-2 hover:bg-red-500/20 rounded-lg text-zinc-400 hover:text-red-400">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              <button type="button" onClick={addMilestone} className="text-sm text-indigo-400 hover:text-indigo-300">
                + Add milestone
              </button>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg font-medium">Cancel</button>
            <button type="submit" className="flex-1 h-11 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium">Create Goal</button>
          </div>
        </form>
      </div>
    </div>
  );
}
