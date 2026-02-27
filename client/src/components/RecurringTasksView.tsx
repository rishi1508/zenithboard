import { useState, useEffect } from 'react';
import { Repeat, Plus, Edit2, Trash2, X, Check, Calendar, Clock, Pause, Play, AlertCircle } from 'lucide-react';
import * as api from '../api';
import type { RecurringTask, Project } from '../types';

interface Props {
  projects: Project[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  refreshTasks: () => void;
}

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export function RecurringTasksView({ projects, showToast, refreshTasks }: Props) {
  const [recurringTasks, setRecurringTasks] = useState<RecurringTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<RecurringTask | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [projectId, setProjectId] = useState<string>('');
  const [tags, setTags] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | ''>('');
  const [recurrenceType, setRecurrenceType] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [monthDays, setMonthDays] = useState('');

  const loadRecurringTasks = async () => {
    try {
      const data = await api.getRecurringTasks();
      setRecurringTasks(data);
    } catch (err) {
      showToast('Failed to load recurring tasks', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecurringTasks();
  }, []);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPriority('medium');
    setProjectId('');
    setTags('');
    setEstimatedMinutes('');
    setRecurrenceType('daily');
    setSelectedDays([]);
    setMonthDays('');
    setEditingTask(null);
  };

  const openModal = (task?: RecurringTask) => {
    if (task) {
      setEditingTask(task);
      setTitle(task.title);
      setDescription(task.description || '');
      setPriority(task.priority);
      setProjectId(task.project_id || '');
      setTags(task.tags || '');
      setEstimatedMinutes(task.estimated_minutes || '');
      setRecurrenceType(task.recurrence_type);
      if (task.recurrence_type === 'weekly' && task.recurrence_days) {
        setSelectedDays(task.recurrence_days.split(',').map(d => parseInt(d)));
      } else if (task.recurrence_type === 'monthly' && task.recurrence_days) {
        setMonthDays(task.recurrence_days);
      }
    } else {
      resetForm();
    }
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      showToast('Title is required', 'error');
      return;
    }

    let recurrenceDays: string | null = null;
    if (recurrenceType === 'weekly') {
      if (selectedDays.length === 0) {
        showToast('Select at least one day for weekly recurrence', 'error');
        return;
      }
      recurrenceDays = selectedDays.join(',');
    } else if (recurrenceType === 'monthly') {
      if (!monthDays.trim()) {
        showToast('Enter day(s) of month for monthly recurrence', 'error');
        return;
      }
      recurrenceDays = monthDays;
    }

    const data = {
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      project_id: projectId || undefined,
      tags: tags.trim() || undefined,
      estimated_minutes: estimatedMinutes ? Number(estimatedMinutes) : undefined,
      recurrence_type: recurrenceType,
      recurrence_days: recurrenceDays,
    };

    try {
      if (editingTask) {
        await api.updateRecurringTask(editingTask.id, data);
        showToast('Recurring task updated');
      } else {
        await api.createRecurringTask(data);
        showToast('Recurring task created');
      }
      setShowModal(false);
      resetForm();
      loadRecurringTasks();
    } catch (err) {
      showToast('Failed to save recurring task', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this recurring task?')) return;
    try {
      await api.deleteRecurringTask(id);
      showToast('Recurring task deleted');
      loadRecurringTasks();
    } catch (err) {
      showToast('Failed to delete', 'error');
    }
  };

  const handleToggleActive = async (task: RecurringTask) => {
    try {
      await api.updateRecurringTask(task.id, { ...task, active: task.active ? 0 : 1 });
      showToast(task.active ? 'Recurring task paused' : 'Recurring task resumed');
      loadRecurringTasks();
    } catch (err) {
      showToast('Failed to update', 'error');
    }
  };

  const handleGenerateNow = async () => {
    try {
      const result = await api.generateRecurringTasks();
      if (result.generated_count > 0) {
        showToast(`Generated ${result.generated_count} task(s)`);
        refreshTasks();
        loadRecurringTasks();
      } else {
        showToast('No tasks to generate today', 'info');
      }
    } catch (err) {
      showToast('Failed to generate tasks', 'error');
    }
  };

  const toggleDay = (day: number) => {
    setSelectedDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const getRecurrenceLabel = (task: RecurringTask) => {
    if (task.recurrence_type === 'daily') return 'Daily';
    if (task.recurrence_type === 'weekly' && task.recurrence_days) {
      const days = task.recurrence_days.split(',').map(d => 
        DAYS_OF_WEEK.find(dw => dw.value === parseInt(d))?.label
      ).filter(Boolean);
      return `Weekly: ${days.join(', ')}`;
    }
    if (task.recurrence_type === 'monthly' && task.recurrence_days) {
      return `Monthly: Day ${task.recurrence_days}`;
    }
    return task.recurrence_type;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-red-400 bg-red-500/20';
      case 'high': return 'text-orange-400 bg-orange-500/20';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Repeat className="w-6 h-6 text-indigo-400" />
            Recurring Tasks
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Automate your daily, weekly, and monthly routines
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleGenerateNow}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            Generate Now
          </button>
          <button
            onClick={() => openModal()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Template
          </button>
        </div>
      </div>

      {/* Info Card */}
      <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="text-sm text-gray-300">
          <p>Recurring tasks automatically create new tasks based on your schedule.</p>
          <p className="mt-1 text-gray-400">
            Tasks are generated when you click "Generate Now" or during the daily morning briefing.
          </p>
        </div>
      </div>

      {/* Task List */}
      {recurringTasks.length === 0 ? (
        <div className="text-center py-12 bg-gray-800/50 rounded-lg border border-gray-700">
          <Repeat className="w-12 h-12 mx-auto text-gray-600 mb-4" />
          <p className="text-gray-400">No recurring tasks yet</p>
          <p className="text-gray-500 text-sm mt-1">Create templates for tasks you do regularly</p>
        </div>
      ) : (
        <div className="space-y-3">
          {recurringTasks.map(task => (
            <div
              key={task.id}
              className={`bg-gray-800/50 rounded-lg border p-4 transition-all ${
                task.active ? 'border-gray-700 hover:border-gray-600' : 'border-gray-800 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-medium">{task.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getPriorityColor(task.priority)}`}>
                      {task.priority}
                    </span>
                    {!task.active && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-600 text-gray-300">
                        Paused
                      </span>
                    )}
                    {task.project_name && (
                      <span 
                        className="text-xs px-2 py-0.5 rounded-full" 
                        style={{ backgroundColor: `${task.project_color}20`, color: task.project_color }}
                      >
                        {task.project_name}
                      </span>
                    )}
                  </div>
                  {task.description && (
                    <p className="text-gray-400 text-sm mt-1 truncate">{task.description}</p>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {getRecurrenceLabel(task)}
                    </span>
                    {task.estimated_minutes && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {task.estimated_minutes}m
                      </span>
                    )}
                    {task.last_generated && (
                      <span>Last: {new Date(task.last_generated).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 ml-4">
                  <button
                    onClick={() => handleToggleActive(task)}
                    className={`p-2 rounded-lg transition-colors ${
                      task.active 
                        ? 'hover:bg-yellow-500/20 text-yellow-400' 
                        : 'hover:bg-green-500/20 text-green-400'
                    }`}
                    title={task.active ? 'Pause' : 'Resume'}
                  >
                    {task.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => openModal(task)}
                    className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    className="p-2 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editingTask ? 'Edit Recurring Task' : 'New Recurring Task'}
              </h2>
              <button
                onClick={() => { setShowModal(false); resetForm(); }}
                className="p-1 hover:bg-gray-700 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium mb-1">Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g., Daily Standup"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 focus:outline-none resize-none"
                  rows={2}
                  placeholder="Optional details..."
                />
              </div>

              {/* Recurrence Type */}
              <div>
                <label className="block text-sm font-medium mb-1">Recurrence</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['daily', 'weekly', 'monthly'] as const).map(type => (
                    <button
                      key={type}
                      onClick={() => {
                        setRecurrenceType(type);
                        setSelectedDays([]);
                        setMonthDays('');
                      }}
                      className={`px-3 py-2 rounded-lg border transition-colors capitalize ${
                        recurrenceType === type
                          ? 'bg-indigo-600 border-indigo-500'
                          : 'bg-gray-700 border-gray-600 hover:border-gray-500'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Weekly Days Selector */}
              {recurrenceType === 'weekly' && (
                <div>
                  <label className="block text-sm font-medium mb-1">Days of Week</label>
                  <div className="flex gap-1">
                    {DAYS_OF_WEEK.map(day => (
                      <button
                        key={day.value}
                        onClick={() => toggleDay(day.value)}
                        className={`flex-1 py-2 rounded text-sm transition-colors ${
                          selectedDays.includes(day.value)
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-700 hover:bg-gray-600'
                        }`}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Monthly Days Input */}
              {recurrenceType === 'monthly' && (
                <div>
                  <label className="block text-sm font-medium mb-1">Day(s) of Month</label>
                  <input
                    type="text"
                    value={monthDays}
                    onChange={e => setMonthDays(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 focus:outline-none"
                    placeholder="e.g., 1 or 1,15 for 1st and 15th"
                  />
                </div>
              )}

              {/* Priority & Project Row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Project</label>
                  <select
                    value={projectId}
                    onChange={e => setProjectId(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">None</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Tags & Time Row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Tags</label>
                  <input
                    type="text"
                    value={tags}
                    onChange={e => setTags(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 focus:outline-none"
                    placeholder="work, meeting"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Est. Minutes</label>
                  <input
                    type="number"
                    value={estimatedMinutes}
                    onChange={e => setEstimatedMinutes(e.target.value ? Number(e.target.value) : '')}
                    className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 focus:outline-none"
                    placeholder="30"
                  />
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-gray-700 flex justify-end gap-2">
              <button
                onClick={() => { setShowModal(false); resetForm(); }}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-2 transition-colors"
              >
                <Check className="w-4 h-4" />
                {editingTask ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
