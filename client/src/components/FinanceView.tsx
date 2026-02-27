import { useState, useEffect } from 'react';
import { DollarSign, Plus, TrendingUp, TrendingDown, PiggyBank, Target, X, Trash2, ArrowUpCircle } from 'lucide-react';
import * as api from '../api';
import type { FinancialEntry, FinancialGoal, FinancialSummary } from '../types';

export function FinanceView() {
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [entries, setEntries] = useState<FinancialEntry[]>([]);
  const [showNewEntry, setShowNewEntry] = useState(false);
  const [showNewGoal, setShowNewGoal] = useState(false);
  const [showAddToGoal, setShowAddToGoal] = useState<FinancialGoal | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [summaryData, entriesData] = await Promise.all([
        api.getFinancialSummary(),
        api.getFinancialEntries({ limit: 20 })
      ]);
      setSummary(summaryData);
      setEntries(entriesData);
    } catch (error) {
      console.error('Failed to load financial data:', error);
    }
    setLoading(false);
  };

  const handleDeleteEntry = async (id: string) => {
    if (confirm('Delete this entry?')) {
      await api.deleteFinancialEntry(id);
      loadData();
    }
  };

  const handleDeleteGoal = async (id: string) => {
    if (confirm('Delete this goal?')) {
      await api.deleteFinancialGoal(id);
      loadData();
    }
  };

  const handleAddToGoal = async (goal: FinancialGoal, amount: number) => {
    await api.updateFinancialGoal(goal.id, {
      ...goal,
      current_amount: goal.current_amount + amount
    });
    loadData();
    setShowAddToGoal(null);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  const getEntryIcon = (type: FinancialEntry['type']) => {
    switch (type) {
      case 'income': return <TrendingUp className="w-4 h-4 text-emerald-400" />;
      case 'expense': return <TrendingDown className="w-4 h-4 text-red-400" />;
      case 'investment': return <TrendingUp className="w-4 h-4 text-indigo-400" />;
      case 'saving': return <PiggyBank className="w-4 h-4 text-yellow-400" />;
    }
  };

  const getEntryColor = (type: FinancialEntry['type']) => {
    switch (type) {
      case 'income': return 'text-emerald-400';
      case 'expense': return 'text-red-400';
      case 'investment': return 'text-indigo-400';
      case 'saving': return 'text-yellow-400';
    }
  };

  const netThisMonth = (summary?.monthly_income || 0) - (summary?.monthly_expenses || 0);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-1">Finance Tracker</h2>
          <p className="text-zinc-500">Monitor your financial health</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowNewGoal(true)}
            className="h-10 px-4 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg flex items-center gap-2 text-sm font-medium transition-colors border border-[#2e2e2e]"
          >
            <Target className="w-4 h-4 text-yellow-400" />
            Add Goal
          </button>
          <button
            onClick={() => setShowNewEntry(true)}
            className="h-10 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 border border-emerald-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-xs text-zinc-500">Monthly Income</span>
            </div>
            <div className="text-2xl font-bold text-emerald-400">{formatCurrency(summary.monthly_income)}</div>
          </div>
          <div className="bg-gradient-to-br from-red-500/20 to-red-500/5 border border-red-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="w-4 h-4 text-red-400" />
              <span className="text-xs text-zinc-500">Monthly Expenses</span>
            </div>
            <div className="text-2xl font-bold text-red-400">{formatCurrency(summary.monthly_expenses)}</div>
          </div>
          <div className="bg-gradient-to-br from-indigo-500/20 to-indigo-500/5 border border-indigo-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              <span className="text-xs text-zinc-500">Total Invested</span>
            </div>
            <div className="text-2xl font-bold text-indigo-400">{formatCurrency(summary.total_investments)}</div>
          </div>
          <div className={`bg-gradient-to-br ${netThisMonth >= 0 ? 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/20' : 'from-red-500/20 to-red-500/5 border-red-500/20'} border rounded-xl p-5`}>
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className={`w-4 h-4 ${netThisMonth >= 0 ? 'text-emerald-400' : 'text-red-400'}`} />
              <span className="text-xs text-zinc-500">Net This Month</span>
            </div>
            <div className={`text-2xl font-bold ${netThisMonth >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {netThisMonth >= 0 ? '+' : ''}{formatCurrency(netThisMonth)}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6">
        {/* Financial Goals */}
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-yellow-400" />
            Savings Goals
          </h3>
          {summary?.goals && summary.goals.length > 0 ? (
            <div className="space-y-4">
              {summary.goals.map(goal => {
                const progress = Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100));
                return (
                  <div key={goal.id} className="bg-[#252525] rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{goal.name}</span>
                      <div className="flex gap-1">
                        <button onClick={() => setShowAddToGoal(goal)} className="p-1 hover:bg-emerald-500/20 rounded text-zinc-400 hover:text-emerald-400" title="Add deposit">
                          <ArrowUpCircle className="w-3 h-3" />
                        </button>
                        <button onClick={() => handleDeleteGoal(goal.id)} className="p-1 hover:bg-red-500/20 rounded text-zinc-400 hover:text-red-400">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between text-sm text-zinc-400 mb-2">
                      <span>{formatCurrency(goal.current_amount)}</span>
                      <span>{formatCurrency(goal.target_amount)}</span>
                    </div>
                    <div className="h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${progress >= 100 ? 'bg-emerald-500' : 'bg-yellow-500'}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="text-right text-sm mt-1">
                      <span className={progress >= 100 ? 'text-emerald-400' : 'text-yellow-400'}>{progress}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-zinc-500">
              <PiggyBank className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No savings goals yet</p>
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-indigo-400" />
            Recent Entries
          </h3>
          {loading ? (
            <div className="text-center py-8 text-zinc-500">Loading...</div>
          ) : entries.length === 0 ? (
            <div className="text-center py-8 text-zinc-500">
              <DollarSign className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No entries yet</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {entries.map(entry => (
                <div key={entry.id} className="flex items-center gap-3 p-3 bg-[#252525] rounded-lg">
                  {getEntryIcon(entry.type)}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{entry.description || entry.category || entry.type}</div>
                    <div className="text-xs text-zinc-500">{new Date(entry.date).toLocaleDateString()}</div>
                  </div>
                  <div className={`font-medium ${getEntryColor(entry.type)}`}>
                    {entry.type === 'expense' ? '-' : '+'}{formatCurrency(entry.amount)}
                  </div>
                  <button onClick={() => handleDeleteEntry(entry.id)} className="p-1 hover:bg-red-500/20 rounded text-zinc-400 hover:text-red-400">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* New Entry Modal */}
      {showNewEntry && (
        <EntryModal onClose={() => setShowNewEntry(false)} onSave={async (data) => {
          await api.createFinancialEntry(data);
          loadData();
          setShowNewEntry(false);
        }} />
      )}

      {/* New Goal Modal */}
      {showNewGoal && (
        <FinancialGoalModal onClose={() => setShowNewGoal(false)} onSave={async (data) => {
          await api.createFinancialGoal(data);
          loadData();
          setShowNewGoal(false);
        }} />
      )}

      {/* Add to Goal Modal */}
      {showAddToGoal && (
        <AddToGoalModal 
          goal={showAddToGoal} 
          onClose={() => setShowAddToGoal(null)} 
          onSave={(amount) => handleAddToGoal(showAddToGoal, amount)} 
        />
      )}
    </div>
  );
}

function EntryModal({ onClose, onSave }: { onClose: () => void; onSave: (data: Partial<FinancialEntry>) => void }) {
  const [type, setType] = useState<FinancialEntry['type']>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const categories: Record<FinancialEntry['type'], string[]> = {
    expense: ['Food', 'Transport', 'Entertainment', 'Shopping', 'Bills', 'Health', 'Other'],
    income: ['Salary', 'Freelance', 'Bonus', 'Gift', 'Other'],
    investment: ['Mutual Funds', 'Stocks', 'Fixed Deposit', 'Crypto', 'Other'],
    saving: ['Emergency Fund', 'Goal Savings', 'Other']
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Add Entry</h2>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); if (amount) onSave({ type, amount: parseFloat(amount), category: category || null, description: description || null, date }); }} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Type</label>
            <div className="grid grid-cols-4 gap-2">
              {(['income', 'expense', 'investment', 'saving'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setType(t); setCategory(''); }}
                  className={`py-2 px-3 rounded-lg text-sm capitalize transition-colors ${
                    type === t ? 'bg-indigo-600 text-white' : 'bg-[#252525] text-zinc-400 hover:bg-[#2e2e2e]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Amount (₹)</label>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0" className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg text-lg" autoFocus />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)} className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg">
              <option value="">Select category</option>
              {categories[type].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Description</label>
            <input type="text" value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional note" className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" />
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg font-medium">Cancel</button>
            <button type="submit" className="flex-1 h-11 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium">Add Entry</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddToGoalModal({ goal, onClose, onSave }: { goal: FinancialGoal; onClose: () => void; onSave: (amount: number) => void }) {
  const [amount, setAmount] = useState('');

  const formatCurrency = (amt: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amt);
  };

  const remaining = goal.target_amount - goal.current_amount;
  const quickAmounts = [1000, 5000, 10000, remaining > 0 ? remaining : 0].filter(a => a > 0 && a <= remaining);

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Add to {goal.name}</h2>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <div className="mb-4 text-sm text-zinc-400">
          Current: {formatCurrency(goal.current_amount)} / {formatCurrency(goal.target_amount)}
          <br />
          Remaining: {formatCurrency(remaining)}
        </div>
        <form onSubmit={e => { e.preventDefault(); if (amount) onSave(parseFloat(amount)); }} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Amount (₹)</label>
            <input 
              type="number" 
              value={amount} 
              onChange={e => setAmount(e.target.value)} 
              placeholder="0" 
              className="w-full h-12 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg text-xl" 
              autoFocus 
            />
          </div>
          {quickAmounts.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {quickAmounts.map(amt => (
                <button 
                  key={amt} 
                  type="button" 
                  onClick={() => setAmount(amt.toString())}
                  className="px-3 py-1.5 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg text-sm"
                >
                  +{formatCurrency(amt)}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg font-medium">Cancel</button>
            <button type="submit" className="flex-1 h-11 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium">Add Deposit</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FinancialGoalModal({ onClose, onSave }: { onClose: () => void; onSave: (data: Partial<FinancialGoal>) => void }) {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [deadline, setDeadline] = useState('');

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">New Savings Goal</h2>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); if (name && targetAmount) onSave({ name, target_amount: parseFloat(targetAmount), current_amount: currentAmount ? parseFloat(currentAmount) : 0, deadline: deadline || null }); }} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Goal Name</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Emergency Fund" className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" autoFocus />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Target Amount (₹)</label>
              <input type="number" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} placeholder="100000" className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Current Amount (₹)</label>
              <input type="number" value={currentAmount} onChange={e => setCurrentAmount(e.target.value)} placeholder="0" className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Target Date (optional)</label>
            <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg" />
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
