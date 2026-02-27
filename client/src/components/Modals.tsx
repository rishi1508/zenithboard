import { useState, useEffect } from 'react';
import { X, Clock, Mic, MicOff } from 'lucide-react';
import type { Task, Project, Idea } from '../types';
import { useVoiceCapture } from '../hooks';

// Tag Input Component
export function TagInput({ tags, setTags }: { tags: string[]; setTags: (tags: string[]) => void }) {
  const [input, setInput] = useState('');
  
  const addTag = () => {
    const tag = input.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
    }
    setInput('');
  };
  
  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };
  
  return (
    <div>
      <label className="block text-sm text-zinc-400 mb-2">Tags</label>
      <div className="flex flex-wrap gap-2 mb-2">
        {tags.map(tag => (
          <span key={tag} className="px-2 py-1 bg-indigo-500/20 text-indigo-300 rounded-lg text-xs flex items-center gap-1">
            #{tag}
            <button type="button" onClick={() => removeTag(tag)} className="hover:text-white">
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { 
            if (e.key === 'Enter') { e.preventDefault(); addTag(); } 
            if (e.key === ',' || e.key === ' ') { e.preventDefault(); addTag(); } 
          }}
          placeholder="Add tags (press Enter or comma)"
          className="flex-1 h-9 px-3 bg-[#252525] border border-[#2e2e2e] rounded-lg text-sm focus:outline-none focus:border-indigo-500"
        />
        <button type="button" onClick={addTag} className="px-3 h-9 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg text-sm">
          Add
        </button>
      </div>
    </div>
  );
}

// Task Modal
interface TaskModalProps {
  task?: Task;
  projects: Project[];
  onClose: () => void;
  onSave: (data: Partial<Task>) => void;
}

export function TaskModal({ task, projects, onClose, onSave }: TaskModalProps) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [priority, setPriority] = useState<Task['priority']>(task?.priority || 'medium');
  const [status, setStatus] = useState<Task['status']>(task?.status || 'todo');
  const [projectId, setProjectId] = useState(task?.project_id || '');
  const [tags, setTags] = useState<string[]>(task?.tags ? task.tags.split(',').map(t => t.trim()).filter(Boolean) : []);
  const [estimatedMinutes, setEstimatedMinutes] = useState<string>(task?.estimated_minutes?.toString() || '');
  const [assignee, setAssignee] = useState<'rishi' | 'zenith'>((task as any)?.assignee || 'rishi');

  const handleSave = () => {
    if (title.trim()) {
      onSave({ 
        title, 
        description, 
        priority, 
        status, 
        project_id: projectId || null,
        tags: tags.length > 0 ? tags.join(',') : null,
        estimated_minutes: estimatedMinutes ? parseInt(estimatedMinutes) : null,
        assignee
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">{task ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={e => { e.preventDefault(); handleSave(); }} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Title</label>
            <input 
              type="text" 
              value={title} 
              onChange={e => setTitle(e.target.value)} 
              placeholder="What needs to be done?" 
              className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg focus:outline-none focus:border-indigo-500" 
              autoFocus 
            />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Description</label>
            <textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              placeholder="Add details..." 
              rows={3} 
              className="w-full px-4 py-3 bg-[#252525] border border-[#2e2e2e] rounded-lg focus:outline-none focus:border-indigo-500 resize-none" 
            />
          </div>
          <TagInput tags={tags} setTags={setTags} />
          <div className="grid grid-cols-5 gap-3">
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Priority</label>
              <select 
                value={priority} 
                onChange={e => setPriority(e.target.value as Task['priority'])} 
                className="w-full h-11 px-3 bg-[#252525] border border-[#2e2e2e] rounded-lg text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Status</label>
              <select 
                value={status} 
                onChange={e => setStatus(e.target.value as Task['status'])} 
                className="w-full h-11 px-3 bg-[#252525] border border-[#2e2e2e] rounded-lg text-sm"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Project</label>
              <select 
                value={projectId} 
                onChange={e => setProjectId(e.target.value)} 
                className="w-full h-11 px-3 bg-[#252525] border border-[#2e2e2e] rounded-lg text-sm"
              >
                <option value="">None</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Assignee</label>
              <select 
                value={assignee} 
                onChange={e => setAssignee(e.target.value as 'rishi' | 'zenith')} 
                className="w-full h-11 px-3 bg-[#252525] border border-[#2e2e2e] rounded-lg text-sm"
              >
                <option value="rishi">👤 Rishi</option>
                <option value="zenith">⚡ Zenith</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Est. (min)</label>
              <input 
                type="number" 
                value={estimatedMinutes} 
                onChange={e => setEstimatedMinutes(e.target.value)} 
                placeholder="60" 
                min="1" 
                className="w-full h-11 px-3 bg-[#252525] border border-[#2e2e2e] rounded-lg focus:outline-none focus:border-indigo-500 text-sm" 
              />
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg font-medium">
              Cancel
            </button>
            <button type="submit" className="flex-1 h-11 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium">
              {task ? 'Save' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Project Modal
interface ProjectModalProps {
  onClose: () => void;
  onSave: (data: Partial<Project>) => void;
}

export function ProjectModal({ onClose, onSave }: ProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#6366f1');
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#0ea5e9'];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">New Project</h2>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={e => { e.preventDefault(); if (name.trim()) onSave({ name, description, color }); }} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Name</label>
            <input 
              type="text" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="Project name" 
              className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg focus:outline-none focus:border-indigo-500" 
              autoFocus 
            />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Description</label>
            <textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              placeholder="What's this project about?" 
              rows={3} 
              className="w-full px-4 py-3 bg-[#252525] border border-[#2e2e2e] rounded-lg resize-none" 
            />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Color</label>
            <div className="flex gap-2">
              {colors.map(c => (
                <button 
                  key={c} 
                  type="button" 
                  onClick={() => setColor(c)} 
                  className={`w-8 h-8 rounded-lg ${color === c ? 'ring-2 ring-white/30 scale-110' : ''}`} 
                  style={{ backgroundColor: c }} 
                />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg font-medium">
              Cancel
            </button>
            <button type="submit" className="flex-1 h-11 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium">
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Idea Modal
interface IdeaModalProps {
  idea?: Idea;
  onClose: () => void;
  onSave: (data: Partial<Idea>) => void;
}

export function IdeaModal({ idea, onClose, onSave }: IdeaModalProps) {
  const [title, setTitle] = useState(idea?.title || '');
  const [description, setDescription] = useState(idea?.description || '');
  const [category, setCategory] = useState(idea?.category || 'general');
  const [status, setStatus] = useState<Idea['status']>(idea?.status || 'captured');
  const [priority, setPriority] = useState<Idea['priority']>(idea?.priority || 'medium');
  const categories = ['Product Ideas', 'Automation', 'Learning', 'Side Projects', 'Work Improvements', 'general'];
  
  // Voice capture
  const [voiceState, voiceActions] = useVoiceCapture();
  
  // Auto-fill title from voice transcript
  useEffect(() => {
    if (voiceState.transcript && !voiceState.isListening) {
      setTitle(prev => prev ? `${prev} ${voiceState.transcript}` : voiceState.transcript);
      voiceActions.resetTranscript();
    }
  }, [voiceState.transcript, voiceState.isListening, voiceActions]);

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold">{idea ? 'Edit Idea' : 'Capture Idea'}</h2>
            {voiceState.isSupported && (
              <button
                type="button"
                onClick={voiceState.isListening ? voiceActions.stopListening : voiceActions.startListening}
                className={`p-2 rounded-lg transition-colors ${
                  voiceState.isListening 
                    ? 'bg-red-500/20 text-red-400 animate-pulse' 
                    : 'hover:bg-[#252525] text-zinc-400 hover:text-white'
                }`}
                title={voiceState.isListening ? 'Stop recording' : 'Start voice capture'}
              >
                {voiceState.isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Voice capture status */}
        {voiceState.isListening && (
          <div className="mb-4 px-4 py-3 bg-indigo-500/10 border border-indigo-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-indigo-400 text-sm">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              Listening... speak your idea
            </div>
            {voiceState.interimTranscript && (
              <p className="mt-2 text-zinc-400 text-sm italic">"{voiceState.interimTranscript}"</p>
            )}
          </div>
        )}
        {voiceState.error && (
          <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            {voiceState.error}
          </div>
        )}
        
        <form onSubmit={e => { e.preventDefault(); if (title.trim()) onSave({ title, description, category, status, priority }); }} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Title</label>
            <input 
              type="text" 
              value={title} 
              onChange={e => setTitle(e.target.value)} 
              placeholder={voiceState.isListening ? "Speak your idea..." : "What's the idea?"} 
              className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg focus:outline-none focus:border-indigo-500" 
              autoFocus 
            />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Description</label>
            <textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              placeholder="Expand on it..." 
              rows={3} 
              className="w-full px-4 py-3 bg-[#252525] border border-[#2e2e2e] rounded-lg resize-none" 
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Category</label>
              <select 
                value={category} 
                onChange={e => setCategory(e.target.value)} 
                className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg"
              >
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Status</label>
              <select 
                value={status} 
                onChange={e => setStatus(e.target.value as Idea['status'])} 
                className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg"
              >
                <option value="captured">Captured</option>
                <option value="exploring">Exploring</option>
                <option value="planned">Planned</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Priority</label>
              <select 
                value={priority} 
                onChange={e => setPriority(e.target.value as Idea['priority'])} 
                className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg font-medium">
              Cancel
            </button>
            <button type="submit" className="flex-1 h-11 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium">
              {idea ? 'Save' : 'Capture'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Log Time Modal
interface LogTimeModalProps {
  task: Task;
  onClose: () => void;
  onSave: (minutes: number, notes?: string) => void;
}

export function LogTimeModal({ task, onClose, onSave }: LogTimeModalProps) {
  const [minutes, setMinutes] = useState('');
  const [notes, setNotes] = useState('');
  const presets = [15, 30, 45, 60, 90, 120];

  const formatTime = (mins: number) => {
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-400" />
              Log Time
            </h2>
            <p className="text-sm text-zinc-500 mt-1 truncate max-w-[280px]">{task.title}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Current time info */}
        <div className="bg-[#252525] rounded-lg p-3 mb-4 flex items-center justify-between text-sm">
          <span className="text-zinc-400">Time logged:</span>
          <span className="font-medium text-emerald-400">{formatTime(task.time_spent_minutes || 0)}</span>
          {task.estimated_minutes && (
            <>
              <span className="text-zinc-600">/</span>
              <span className="text-zinc-400">{formatTime(task.estimated_minutes)} est.</span>
            </>
          )}
        </div>

        <form onSubmit={e => { e.preventDefault(); if (minutes) onSave(parseInt(minutes), notes || undefined); }} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Minutes worked</label>
            <input 
              type="number" 
              value={minutes} 
              onChange={e => setMinutes(e.target.value)} 
              placeholder="Enter minutes" 
              min="1"
              className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg focus:outline-none focus:border-emerald-500" 
              autoFocus 
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            {presets.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => setMinutes(p.toString())}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  minutes === p.toString() 
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                    : 'bg-[#252525] text-zinc-400 hover:bg-[#2e2e2e]'
                }`}
              >
                {formatTime(p)}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-sm text-zinc-400 mb-2">Notes (optional)</label>
            <input 
              type="text" 
              value={notes} 
              onChange={e => setNotes(e.target.value)} 
              placeholder="What did you work on?" 
              className="w-full h-11 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg focus:outline-none focus:border-emerald-500" 
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg font-medium">
              Cancel
            </button>
            <button type="submit" disabled={!minutes} className="flex-1 h-11 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium">
              Log Time
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
