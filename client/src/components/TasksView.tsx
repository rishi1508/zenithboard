import { useState } from 'react';
import { 
  CheckSquare, Edit2, Trash2, Bot, Calendar, Clock, Timer, Focus,
  Square, CheckSquare2, X, AlertTriangle
} from 'lucide-react';
import type { Task } from '../types';
import { formatMinutes, isOverdue, formatDueDate } from '../utils';

type TaskFilter = 'all' | 'todo' | 'in_progress' | 'done';
type DueDateFilter = 'all' | 'today' | 'week' | 'overdue' | 'no-date';

interface TasksViewProps {
  tasks: Task[];
  filter: TaskFilter;
  setFilter: (f: TaskFilter) => void;
  onStatusChange: (id: string, status: Task['status']) => void;
  onDelete: (id: string) => void;
  onEdit: (task: Task) => void;
  getPriorityIcon: (p: Task['priority']) => React.ReactNode;
  getStatusIcon: (s: Task['status']) => React.ReactNode;
  allTasks: Task[];
  onLogTime: (task: Task) => void;
  onFocus: (task: Task) => void;
  onBulkComplete?: (ids: string[]) => void;
  onBulkDelete?: (ids: string[]) => void;
}

export function TasksView({ 
  tasks, filter, setFilter, onStatusChange, onDelete, onEdit, 
  getPriorityIcon, getStatusIcon, allTasks, onLogTime, onFocus,
  onBulkComplete, onBulkDelete
}: TasksViewProps) {
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [dueDateFilter, setDueDateFilter] = useState<DueDateFilter>('all');
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  
  const filters: { value: TaskFilter; label: string }[] = [
    { value: 'all', label: 'All' }, 
    { value: 'todo', label: 'To Do' }, 
    { value: 'in_progress', label: 'In Progress' }, 
    { value: 'done', label: 'Done' },
  ];

  const dueDateFilters: { value: DueDateFilter; label: string; icon?: React.ReactNode }[] = [
    { value: 'all', label: 'Any Date' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'overdue', label: 'Overdue', icon: <AlertTriangle className="w-3 h-3" /> },
    { value: 'no-date', label: 'No Date' },
  ];

  // Date helpers
  const isToday = (dateStr?: string | null) => {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isThisWeek = (dateStr?: string | null) => {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    const today = new Date();
    const weekFromNow = new Date(today);
    weekFromNow.setDate(today.getDate() + 7);
    return date >= today && date <= weekFromNow;
  };

  // Extract unique tags from all tasks
  const allTags = Array.from(new Set(
    allTasks
      .filter(t => t.tags)
      .flatMap(t => t.tags!.split(',').map(tag => tag.trim().toLowerCase()))
      .filter(Boolean)
  )).sort();

  // Filter tasks by tag
  let displayTasks = tagFilter === 'all' 
    ? tasks 
    : tasks.filter(t => t.tags?.toLowerCase().includes(tagFilter));

  // Apply due date filter
  displayTasks = displayTasks.filter(task => {
    switch (dueDateFilter) {
      case 'today': return isToday(task.due_date);
      case 'week': return isThisWeek(task.due_date);
      case 'overdue': return task.status !== 'done' && isOverdue(task.due_date);
      case 'no-date': return !task.due_date;
      default: return true;
    }
  });

  // Count overdue tasks
  const overdueCount = displayTasks.filter(t => t.status !== 'done' && isOverdue(t.due_date)).length;

  // Bulk selection helpers
  const toggleTaskSelection = (taskId: string) => {
    const newSelected = new Set(selectedTasks);
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId);
    } else {
      newSelected.add(taskId);
    }
    setSelectedTasks(newSelected);
  };

  const selectAllVisible = () => {
    const newSelected = new Set(displayTasks.map(t => t.id));
    setSelectedTasks(newSelected);
  };

  const clearSelection = () => {
    setSelectedTasks(new Set());
  };

  const handleBulkComplete = () => {
    if (onBulkComplete && selectedTasks.size > 0) {
      onBulkComplete(Array.from(selectedTasks));
      clearSelection();
    }
  };

  const handleBulkDelete = () => {
    if (onBulkDelete && selectedTasks.size > 0) {
      if (confirm(`Delete ${selectedTasks.size} task(s)?`)) {
        onBulkDelete(Array.from(selectedTasks));
        clearSelection();
      }
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-1">Tasks</h2>
          <p className="text-zinc-500">
            {displayTasks.length} tasks
            {overdueCount > 0 && <span className="text-red-400 ml-2">• {overdueCount} overdue</span>}
          </p>
        </div>
        <div className="flex gap-2">
          {filters.map(f => (
            <button 
              key={f.value} 
              onClick={() => setFilter(f.value)}
              className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                filter === f.value 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-[#1a1a1a] text-zinc-400 hover:bg-[#252525]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Due Date Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-zinc-500">Due:</span>
        {dueDateFilters.map(f => (
          <button
            key={f.value}
            onClick={() => setDueDateFilter(f.value)}
            className={`px-2 py-1 rounded-lg text-xs transition-colors flex items-center gap-1 ${
              dueDateFilter === f.value 
                ? f.value === 'overdue' ? 'bg-red-500/30 text-red-300' : 'bg-indigo-500/30 text-indigo-300'
                : 'bg-[#252525] text-zinc-400 hover:bg-[#2e2e2e]'
            }`}
          >
            {f.icon}
            {f.label}
          </button>
        ))}
      </div>

      {/* Tag Filter */}
      {allTags.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-zinc-500">Tag:</span>
          <button
            onClick={() => setTagFilter('all')}
            className={`px-2 py-1 rounded-lg text-xs transition-colors ${
              tagFilter === 'all' 
                ? 'bg-indigo-500/30 text-indigo-300' 
                : 'bg-[#252525] text-zinc-400 hover:bg-[#2e2e2e]'
            }`}
          >
            All
          </button>
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setTagFilter(tag)}
              className={`px-2 py-1 rounded-lg text-xs transition-colors ${
                tagFilter === tag 
                  ? 'bg-indigo-500/30 text-indigo-300' 
                  : 'bg-[#252525] text-zinc-400 hover:bg-[#2e2e2e]'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* Bulk Action Bar */}
      {selectedTasks.size > 0 && (
        <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-xl p-3 flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-indigo-300">
              {selectedTasks.size} task{selectedTasks.size > 1 ? 's' : ''} selected
            </span>
            <button 
              onClick={clearSelection}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Clear
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={selectAllVisible}
              className="px-3 py-1.5 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg text-xs text-zinc-300"
            >
              Select All ({displayTasks.length})
            </button>
            {onBulkComplete && (
              <button
                onClick={handleBulkComplete}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs font-medium"
              >
                Mark Complete
              </button>
            )}
            {onBulkDelete && (
              <button
                onClick={handleBulkDelete}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-500 rounded-lg text-xs font-medium"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {displayTasks.length === 0 ? (
          <div className="text-center py-12 text-zinc-500">
            <CheckSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No tasks found</p>
          </div>
        ) : displayTasks.map(task => {
          const overdue = task.status !== 'done' && isOverdue(task.due_date);
          const taskTags = task.tags ? task.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
          const isSelected = selectedTasks.has(task.id);
          
          return (
            <div 
              key={task.id} 
              className={`bg-[#1a1a1a] border rounded-xl p-4 hover:border-[#3e3e3e] transition-colors ${
                overdue ? 'border-red-500/30 bg-red-500/5' : 'border-[#2e2e2e]'
              } ${isSelected ? 'ring-2 ring-indigo-500/50' : ''}`}
            >
              <div className="flex items-center gap-4">
                {/* Selection checkbox */}
                <button
                  onClick={() => toggleTaskSelection(task.id)}
                  className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 transition-colors ${
                    isSelected 
                      ? 'bg-indigo-500 text-white' 
                      : 'bg-[#252525] text-zinc-600 hover:text-zinc-400'
                  }`}
                >
                  {isSelected ? <CheckSquare2 className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                </button>

                <button 
                  onClick={() => onStatusChange(
                    task.id, 
                    task.status === 'done' ? 'todo' : task.status === 'todo' ? 'in_progress' : 'done'
                  )}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors flex-shrink-0 ${
                    task.status === 'done' 
                      ? 'bg-emerald-500/20 text-emerald-400' 
                      : task.status === 'in_progress' 
                        ? 'bg-blue-500/20 text-blue-400' 
                        : 'bg-[#252525] text-zinc-400'
                  }`}
                >
                  {getStatusIcon(task.status)}
                </button>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {task.source === 'zenith' && <Bot className="w-4 h-4 text-indigo-400" />}
                    <span className={`font-medium ${task.status === 'done' ? 'line-through text-zinc-500' : ''}`}>
                      {task.title}
                    </span>
                    {getPriorityIcon(task.priority)}
                  </div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    {task.description && (
                      <p className="text-sm text-zinc-500 truncate max-w-md">{task.description}</p>
                    )}
                    {taskTags.length > 0 && (
                      <div className="flex gap-1 flex-wrap">
                        {taskTags.map(tag => (
                          <span 
                            key={tag} 
                            className="px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded text-xs"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Time tracking badge */}
                {(task.time_spent_minutes || task.estimated_minutes) && (
                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium flex-shrink-0 ${
                    task.estimated_minutes && task.time_spent_minutes && task.time_spent_minutes > task.estimated_minutes
                      ? 'bg-orange-500/20 text-orange-400'
                      : 'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    <Clock className="w-3 h-3" />
                    {formatMinutes(task.time_spent_minutes)}
                    {task.estimated_minutes && (
                      <span className="text-zinc-500">/ {formatMinutes(task.estimated_minutes)}</span>
                    )}
                  </div>
                )}

                {task.due_date && (
                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium flex-shrink-0 ${
                    task.status === 'done' 
                      ? 'bg-zinc-500/20 text-zinc-500' 
                      : overdue 
                        ? 'bg-red-500/20 text-red-400' 
                        : 'bg-zinc-500/20 text-zinc-400'
                  }`}>
                    <Calendar className="w-3 h-3" />
                    {formatDueDate(task.due_date)}
                  </div>
                )}

                {task.project_name && (
                  <span 
                    className="px-3 py-1 rounded-lg text-xs font-medium flex-shrink-0" 
                    style={{ backgroundColor: `${task.project_color}20`, color: task.project_color }}
                  >
                    {task.project_name}
                  </span>
                )}

                <div className="flex items-center gap-1 flex-shrink-0">
                  {task.status !== 'done' && (
                    <button 
                      onClick={() => onFocus(task)} 
                      className="p-2 hover:bg-indigo-500/20 rounded-lg text-zinc-400 hover:text-indigo-400 transition-colors" 
                      title="Focus mode"
                    >
                      <Focus className="w-4 h-4" />
                    </button>
                  )}
                  <button 
                    onClick={() => onLogTime(task)} 
                    className="p-2 hover:bg-emerald-500/20 rounded-lg text-zinc-400 hover:text-emerald-400 transition-colors" 
                    title="Log time"
                  >
                    <Timer className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => onEdit(task)} 
                    className="p-2 hover:bg-[#252525] rounded-lg text-zinc-400 hover:text-white transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => onDelete(task.id)} 
                    className="p-2 hover:bg-red-500/20 rounded-lg text-zinc-400 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
