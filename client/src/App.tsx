import { useState, useEffect, useCallback } from 'react';
import { 
  LayoutDashboard, CheckSquare, FolderKanban, Plus, Search, 
  AlertCircle, Check, Circle, Loader2, X, Zap, Lightbulb, 
  MessageCircle, Dumbbell, Target, DollarSign, CalendarCheck, 
  BarChart3, Download, Repeat, Keyboard, Command, CalendarDays, FileText,
  Menu
} from 'lucide-react';
import * as api from './api';
import type { Task, Project, Stats, Idea } from './types';
import { 
  FitnessView, HabitsView, GoalsView, FinanceView, RecurringTasksView, 
  ChatView, AnalyticsView, DashboardView, FocusMode,
  TasksView, ProjectsView, IdeasView, WeeklySummaryView,
  TaskModal, ProjectModal, IdeaModal, LogTimeModal 
} from './components';
type View = 'dashboard' | 'tasks' | 'projects' | 'ideas' | 'chat' | 'fitness' | 'habits' | 'goals' | 'finance' | 'analytics' | 'recurring' | 'weekly';
type TaskFilter = 'all' | 'todo' | 'in_progress' | 'done';
type Toast = { id: string; message: string; type: 'success' | 'error' | 'info' };

function App() {
  const [view, setView] = useState<View>('dashboard');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewTask, setShowNewTask] = useState(false);
  const [showNewProject, setShowNewProject] = useState(false);
  const [showNewIdea, setShowNewIdea] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingIdea, setEditingIdea] = useState<Idea | null>(null);
  const [logTimeTask, setLogTimeTask] = useState<Task | null>(null);
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  }, []);

  // Export data to CSV
  const exportToCSV = useCallback((dataType: 'tasks' | 'ideas' | 'all') => {
    const escapeCSV = (str: string | null | undefined) => {
      if (!str) return '';
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const formatDate = (date: string | null) => date ? new Date(date).toLocaleDateString() : '';

    let csvContent = '';
    const timestamp = new Date().toISOString().split('T')[0];
    let filename = '';

    if (dataType === 'tasks' || dataType === 'all') {
      const taskHeaders = ['Title', 'Description', 'Status', 'Priority', 'Project', 'Due Date', 'Tags', 'Time Estimated (min)', 'Time Spent (min)', 'Created', 'Source'];
      const taskRows = tasks.map(t => [
        escapeCSV(t.title),
        escapeCSV(t.description),
        t.status,
        t.priority,
        escapeCSV(t.project_name),
        formatDate(t.due_date),
        escapeCSV(t.tags),
        t.estimated_minutes || '',
        t.time_spent_minutes || 0,
        formatDate(t.created_at),
        t.source || 'user'
      ].join(','));
      
      if (dataType === 'all') {
        csvContent += '# TASKS\n';
      }
      csvContent += taskHeaders.join(',') + '\n' + taskRows.join('\n');
      filename = dataType === 'tasks' ? `zenithboard-tasks-${timestamp}.csv` : `zenithboard-export-${timestamp}.csv`;
    }

    if (dataType === 'ideas' || dataType === 'all') {
      const ideaHeaders = ['Title', 'Description', 'Category', 'Status', 'Priority', 'Tags', 'Created', 'Source'];
      const ideaRows = ideas.map(i => [
        escapeCSV(i.title),
        escapeCSV(i.description),
        escapeCSV(i.category),
        i.status,
        i.priority,
        escapeCSV(i.tags),
        formatDate(i.created_at),
        i.source || 'user'
      ].join(','));
      
      if (dataType === 'all') {
        csvContent += '\n\n# IDEAS\n';
      }
      csvContent += (dataType === 'ideas' ? '' : '') + ideaHeaders.join(',') + '\n' + ideaRows.join('\n');
      if (dataType === 'ideas') filename = `zenithboard-ideas-${timestamp}.csv`;
    }

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showToast(`Exported ${dataType === 'all' ? 'all data' : dataType} to CSV 📦`);
  }, [tasks, ideas, showToast]);

  // Export data to PDF (print-friendly view)
  const exportToPDF = useCallback((dataType: 'tasks' | 'ideas' | 'all') => {
    const formatDate = (date: string | null) => date ? new Date(date).toLocaleDateString() : '';
    const timestamp = new Date().toLocaleDateString('en-US', { 
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });
    
    // Priority colors
    const priorityColor = (p: string) => {
      switch(p) {
        case 'urgent': return '#ef4444';
        case 'high': return '#f97316';
        case 'medium': return '#eab308';
        default: return '#6b7280';
      }
    };
    
    // Status emoji
    const statusIcon = (s: string) => {
      switch(s) {
        case 'done': return '✓';
        case 'in_progress': return '◐';
        default: return '○';
      }
    };
    
    let content = '';
    
    // Tasks section
    if (dataType === 'tasks' || dataType === 'all') {
      const groupedByProject: Record<string, Task[]> = {};
      tasks.forEach(t => {
        const proj = t.project_name || 'No Project';
        if (!groupedByProject[proj]) groupedByProject[proj] = [];
        groupedByProject[proj].push(t);
      });
      
      content += `<h2 style="color:#6366f1;margin-bottom:10px;">📋 Tasks</h2>`;
      Object.entries(groupedByProject).forEach(([project, projectTasks]) => {
        content += `<h3 style="color:#a1a1aa;margin:15px 0 8px;font-size:14px;">${project}</h3>`;
        content += '<ul style="list-style:none;padding:0;margin:0;">';
        projectTasks.forEach(t => {
          const isComplete = t.status === 'done';
          content += `
            <li style="padding:8px 0;border-bottom:1px solid #eee;${isComplete ? 'text-decoration:line-through;color:#9ca3af;' : ''}">
              <span style="margin-right:8px;">${statusIcon(t.status)}</span>
              <strong>${t.title}</strong>
              <span style="margin-left:8px;padding:2px 6px;border-radius:4px;font-size:11px;background:${priorityColor(t.priority)}20;color:${priorityColor(t.priority)};">${t.priority}</span>
              ${t.due_date ? `<span style="margin-left:8px;color:#6b7280;font-size:12px;">Due: ${formatDate(t.due_date)}</span>` : ''}
              ${t.description ? `<p style="margin:4px 0 0 20px;color:#6b7280;font-size:12px;">${t.description}</p>` : ''}
            </li>`;
        });
        content += '</ul>';
      });
    }
    
    // Ideas section
    if (dataType === 'ideas' || dataType === 'all') {
      if (dataType === 'all') content += '<div style="page-break-before:always;"></div>';
      
      const groupedByCategory: Record<string, Idea[]> = {};
      ideas.forEach(i => {
        const cat = i.category || 'Uncategorized';
        if (!groupedByCategory[cat]) groupedByCategory[cat] = [];
        groupedByCategory[cat].push(i);
      });
      
      content += `<h2 style="color:#6366f1;margin-bottom:10px;">💡 Ideas</h2>`;
      Object.entries(groupedByCategory).forEach(([category, categoryIdeas]) => {
        content += `<h3 style="color:#a1a1aa;margin:15px 0 8px;font-size:14px;">${category}</h3>`;
        content += '<ul style="list-style:none;padding:0;margin:0;">';
        categoryIdeas.forEach(i => {
          content += `
            <li style="padding:8px 0;border-bottom:1px solid #eee;">
              <strong>${i.title}</strong>
              <span style="margin-left:8px;padding:2px 6px;border-radius:4px;font-size:11px;background:#6366f120;color:#6366f1;">${i.status}</span>
              ${i.description ? `<p style="margin:4px 0 0;color:#6b7280;font-size:12px;">${i.description}</p>` : ''}
            </li>`;
        });
        content += '</ul>';
      });
    }
    
    // Create printable HTML
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>ZenithBoard Export</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px;">
          <span style="font-size:24px;">⚡</span>
          <h1 style="margin:0;color:#18181b;">ZenithBoard</h1>
        </div>
        <p style="color:#6b7280;margin-bottom:30px;">${timestamp}</p>
        ${content}
        <footer style="margin-top:40px;padding-top:20px;border-top:1px solid #eee;color:#9ca3af;font-size:12px;">
          Exported from ZenithBoard
        </footer>
      </body>
      </html>
    `;
    
    // Open in new window for printing
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 250);
    }
    
    showToast(`Opening PDF export for ${dataType === 'all' ? 'all data' : dataType} 🖨️`);
  }, [tasks, ideas, showToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input/textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      // Cmd/Ctrl + key shortcuts
      if (e.metaKey || e.ctrlKey) {
        switch (e.key) {
          case 'k': // Quick search focus
            e.preventDefault();
            document.querySelector<HTMLInputElement>('input[placeholder="Search..."]')?.focus();
            break;
          case 't': // New task
            e.preventDefault();
            setShowNewTask(true);
            break;
          case 'i': // New idea
            e.preventDefault();
            setShowNewIdea(true);
            break;
        }
      } else {
        // Number key navigation + other shortcuts
        switch (e.key) {
          case '1':
            setView('dashboard');
            break;
          case '2':
            setView('tasks');
            break;
          case '3':
            setView('projects');
            break;
          case '4':
            setView('ideas');
            break;
          case '5':
            setView('chat');
            break;
          case '6':
            setView('analytics');
            break;
          case '7':
            setView('weekly');
            break;
          case '8':
            setView('recurring');
            break;
          case '/': // Quick search (like many apps)
            e.preventDefault();
            document.querySelector<HTMLInputElement>('input[placeholder="Search..."]')?.focus();
            break;
          case 'Escape':
            setShowNewTask(false);
            setShowNewProject(false);
            setShowNewIdea(false);
            setEditingTask(null);
            setEditingIdea(null);
            setShowShortcuts(false);
            break;
          case '?':
            setShowShortcuts(prev => !prev);
            break;
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tasksData, projectsData, statsData, ideasData] = await Promise.all([
        api.getTasks(),
        api.getProjects(),
        api.getStats(),
        api.getIdeas()
      ]);
      setTasks(tasksData);
      setProjects(projectsData);
      setStats(statsData);
      setIdeas(ideasData);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
    setLoading(false);
  };

  const filteredTasks = tasks.filter(task => {
    if (taskFilter !== 'all' && task.status !== taskFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesTitle = task.title.toLowerCase().includes(query);
      const matchesDescription = task.description?.toLowerCase().includes(query);
      const matchesProject = task.project_name?.toLowerCase().includes(query);
      const matchesTags = task.tags?.toLowerCase().includes(query);
      if (!matchesTitle && !matchesDescription && !matchesProject && !matchesTags) return false;
    }
    return true;
  });

  const handleStatusChange = async (taskId: string, newStatus: Task['status']) => {
    await api.updateTaskStatus(taskId, newStatus);
    loadData();
    if (newStatus === 'done') {
      showToast('Task completed! 🎉');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (confirm('Delete this task?')) {
      await api.deleteTask(taskId);
      loadData();
      showToast('Task deleted', 'info');
    }
  };

  const handleDeleteIdea = async (ideaId: string) => {
    if (confirm('Delete this idea?')) {
      await api.deleteIdea(ideaId);
      loadData();
      showToast('Idea deleted', 'info');
    }
  };

  // Bulk actions
  const handleBulkComplete = async (taskIds: string[]) => {
    await Promise.all(taskIds.map(id => api.updateTaskStatus(id, 'done')));
    loadData();
    showToast(`${taskIds.length} task${taskIds.length > 1 ? 's' : ''} completed! 🎉`);
  };

  const handleBulkDelete = async (taskIds: string[]) => {
    await Promise.all(taskIds.map(id => api.deleteTask(id)));
    loadData();
    showToast(`${taskIds.length} task${taskIds.length > 1 ? 's' : ''} deleted`, 'info');
  };

  const getPriorityIcon = (priority: Task['priority']) => {
    switch (priority) {
      case 'urgent': return <AlertCircle className="w-4 h-4 text-red-400" />;
      case 'high': return <AlertCircle className="w-4 h-4 text-orange-400" />;
      case 'medium': return <Circle className="w-4 h-4 text-yellow-400" />;
      case 'low': return <Circle className="w-4 h-4 text-green-400" />;
    }
  };

  const getStatusIcon = (status: Task['status']) => {
    switch (status) {
      case 'todo': return <Circle className="w-4 h-4" />;
      case 'in_progress': return <Loader2 className="w-4 h-4 animate-spin" />;
      case 'done': return <Check className="w-4 h-4" />;
    }
  };

  return (
    <div className="h-screen bg-[#0f0f0f] flex overflow-hidden">
      {/* Mobile Menu Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-64 bg-[#1a1a1a] border-r border-[#2e2e2e] flex flex-col
        transform transition-transform duration-200 ease-in-out
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="p-6 border-b border-[#2e2e2e]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg">ZenithBoard</h1>
              <p className="text-xs text-zinc-500">Command Center</p>
            </div>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <NavItem icon={<LayoutDashboard />} label="Dashboard" active={view === 'dashboard'} onClick={() => { setView('dashboard'); setMobileMenuOpen(false); }} />
          <NavItem icon={<CheckSquare />} label="Tasks" active={view === 'tasks'} onClick={() => { setView('tasks'); setMobileMenuOpen(false); }} badge={stats?.todo} />
          <NavItem icon={<Repeat />} label="Recurring" active={view === 'recurring'} onClick={() => { setView('recurring'); setMobileMenuOpen(false); }} />
          <NavItem icon={<FolderKanban />} label="Projects" active={view === 'projects'} onClick={() => { setView('projects'); setMobileMenuOpen(false); }} badge={stats?.projects} />
          <NavItem icon={<Lightbulb />} label="Ideas" active={view === 'ideas'} onClick={() => { setView('ideas'); setMobileMenuOpen(false); }} badge={stats?.ideas} />
          <NavItem icon={<BarChart3 />} label="Analytics" active={view === 'analytics'} onClick={() => { setView('analytics'); setMobileMenuOpen(false); }} />
          <NavItem icon={<CalendarDays />} label="Weekly Summary" active={view === 'weekly'} onClick={() => { setView('weekly'); setMobileMenuOpen(false); }} />
          
          <div className="pt-4 border-t border-[#2e2e2e] mt-4">
            <div className="text-xs text-zinc-500 px-4 mb-2 font-medium">LIFE</div>
            <NavItem icon={<Dumbbell />} label="Fitness" active={view === 'fitness'} onClick={() => { setView('fitness'); setMobileMenuOpen(false); }} />
            <NavItem icon={<CalendarCheck />} label="Habits" active={view === 'habits'} onClick={() => { setView('habits'); setMobileMenuOpen(false); }} />
            <NavItem icon={<Target />} label="Goals" active={view === 'goals'} onClick={() => { setView('goals'); setMobileMenuOpen(false); }} />
            <NavItem icon={<DollarSign />} label="Finance" active={view === 'finance'} onClick={() => { setView('finance'); setMobileMenuOpen(false); }} />
          </div>
          
          <div className="pt-4 border-t border-[#2e2e2e] mt-4">
            <NavItem icon={<MessageCircle />} label="Chat with Zenith" active={view === 'chat'} onClick={() => { setView('chat'); setMobileMenuOpen(false); }} accent />
          </div>
        </nav>

        <div className="p-4 border-t border-[#2e2e2e]">
          <div className="bg-[#252525] rounded-lg p-4">
            <div className="text-xs text-zinc-500 mb-2">Quick Stats</div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Active</span>
                <span className="text-white font-medium">{(stats?.todo || 0) + (stats?.in_progress || 0)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Urgent</span>
                <span className="text-red-400 font-medium">{stats?.urgent || 0}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">By Zenith</span>
                <span className="text-indigo-400 font-medium">{stats?.zenith_tasks || 0}</span>
              </div>
            </div>
          </div>
          
          {/* Export Button */}
          <div className="mt-3">
            <div className="relative group">
              <button 
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg text-xs text-zinc-400 hover:text-white transition-colors border border-[#2e2e2e]"
              >
                <Download className="w-3.5 h-3.5" />
                Export Data
              </button>
              <div className="absolute bottom-full left-0 right-0 mb-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all bg-[#252525] border border-[#3e3e3e] rounded-lg shadow-xl overflow-hidden z-50">
                <div className="px-3 py-1.5 text-[10px] text-zinc-500 border-b border-[#3e3e3e]">CSV (Spreadsheet)</div>
                <button onClick={() => exportToCSV('tasks')} className="w-full px-3 py-2 text-left text-xs text-zinc-400 hover:bg-[#2e2e2e] hover:text-white flex items-center gap-2">
                  <CheckSquare className="w-3.5 h-3.5" /> Tasks (.csv)
                </button>
                <button onClick={() => exportToCSV('ideas')} className="w-full px-3 py-2 text-left text-xs text-zinc-400 hover:bg-[#2e2e2e] hover:text-white flex items-center gap-2">
                  <Lightbulb className="w-3.5 h-3.5" /> Ideas (.csv)
                </button>
                <button onClick={() => exportToCSV('all')} className="w-full px-3 py-2 text-left text-xs text-zinc-400 hover:bg-[#2e2e2e] hover:text-white flex items-center gap-2">
                  <Download className="w-3.5 h-3.5" /> All (.csv)
                </button>
                <div className="px-3 py-1.5 text-[10px] text-zinc-500 border-t border-[#3e3e3e]">PDF (Printable)</div>
                <button onClick={() => exportToPDF('tasks')} className="w-full px-3 py-2 text-left text-xs text-zinc-400 hover:bg-[#2e2e2e] hover:text-white flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" /> Tasks (.pdf)
                </button>
                <button onClick={() => exportToPDF('ideas')} className="w-full px-3 py-2 text-left text-xs text-zinc-400 hover:bg-[#2e2e2e] hover:text-white flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" /> Ideas (.pdf)
                </button>
                <button onClick={() => exportToPDF('all')} className="w-full px-3 py-2 text-left text-xs text-zinc-400 hover:bg-[#2e2e2e] hover:text-white flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" /> All (.pdf)
                </button>
              </div>
            </div>
          </div>
          
          <div className="mt-3 text-xs text-zinc-600 space-y-1">
            <div>⌘K Search • ⌘T Task • ⌘I Idea</div>
            <div className="flex items-center gap-2">
              <span>1-7 Navigate</span>
              <span>•</span>
              <button onClick={() => setShowShortcuts(true)} className="hover:text-indigo-400 transition-colors flex items-center gap-1">
                <Keyboard className="w-3 h-3" /> ? Help
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 bg-[#1a1a1a] border-b border-[#2e2e2e] flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 -ml-2 hover:bg-[#252525] rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-40 sm:w-60 md:w-80 h-10 pl-10 pr-4 bg-[#252525] border border-[#2e2e2e] rounded-lg text-sm focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowNewIdea(true)}
              className="h-10 px-3 sm:px-4 bg-[#252525] hover:bg-[#2e2e2e] rounded-lg flex items-center gap-2 text-sm font-medium transition-colors border border-[#2e2e2e]"
            >
              <Lightbulb className="w-4 h-4 text-yellow-400" />
              <span className="hidden sm:inline">Idea</span>
            </button>
            <button
              onClick={() => setShowNewTask(true)}
              className="h-10 px-3 sm:px-4 bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Task</span>
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            </div>
          ) : view === 'dashboard' ? (
            <DashboardView stats={stats} tasks={tasks} ideas={ideas} onStatusChange={handleStatusChange} />
          ) : view === 'tasks' ? (
            <TasksView 
              tasks={filteredTasks} 
              filter={taskFilter} 
              setFilter={setTaskFilter}
              onStatusChange={handleStatusChange}
              onDelete={handleDeleteTask}
              onEdit={setEditingTask}
              getPriorityIcon={getPriorityIcon}
              getStatusIcon={getStatusIcon}
              allTasks={tasks}
              onLogTime={setLogTimeTask}
              onFocus={setFocusTask}
              onBulkComplete={handleBulkComplete}
              onBulkDelete={handleBulkDelete}
            />
          ) : view === 'projects' ? (
            <ProjectsView projects={projects} setShowNew={setShowNewProject} />
          ) : view === 'ideas' ? (
            <IdeasView ideas={ideas} onDelete={handleDeleteIdea} onEdit={setEditingIdea} />
          ) : view === 'fitness' ? (
            <FitnessView />
          ) : view === 'habits' ? (
            <HabitsView />
          ) : view === 'goals' ? (
            <GoalsView />
          ) : view === 'finance' ? (
            <FinanceView />
          ) : view === 'recurring' ? (
            <RecurringTasksView projects={projects} showToast={showToast} refreshTasks={loadData} />
          ) : view === 'analytics' ? (
            <AnalyticsView tasks={tasks} projects={projects} />
          ) : view === 'weekly' ? (
            <WeeklySummaryView tasks={tasks} />
          ) : (
            <ChatView />
          )}
        </div>
      </main>

      {/* Modals */}
      {showNewTask && <TaskModal projects={projects} onClose={() => setShowNewTask(false)} onSave={async (data) => { await api.createTask(data); loadData(); setShowNewTask(false); showToast('Task created'); }} />}
      {editingTask && <TaskModal task={editingTask} projects={projects} onClose={() => setEditingTask(null)} onSave={async (data) => { await api.updateTask(editingTask.id, data); loadData(); setEditingTask(null); showToast('Task updated'); }} />}
      {showNewProject && <ProjectModal onClose={() => setShowNewProject(false)} onSave={async (data) => { await api.createProject(data); loadData(); setShowNewProject(false); showToast('Project created'); }} />}
      {showNewIdea && <IdeaModal onClose={() => setShowNewIdea(false)} onSave={async (data) => { await api.createIdea(data); loadData(); setShowNewIdea(false); showToast('Idea captured'); }} />}
      {editingIdea && <IdeaModal idea={editingIdea} onClose={() => setEditingIdea(null)} onSave={async (data) => { await api.updateIdea(editingIdea.id, data); loadData(); setEditingIdea(null); showToast('Idea updated'); }} />}
      {logTimeTask && <LogTimeModal task={logTimeTask} onClose={() => setLogTimeTask(null)} onSave={async (minutes, notes) => { await api.logTime(logTimeTask.id, { minutes, notes }); loadData(); setLogTimeTask(null); showToast(`Logged ${minutes} minutes`); }} />}
      {focusTask && <FocusMode task={focusTask} onClose={() => setFocusTask(null)} onLogTime={async (minutes) => { await api.logTime(focusTask.id, { minutes, notes: 'Pomodoro session' }); loadData(); showToast(`Logged ${minutes} min focus session 🍅`); }} onComplete={async () => { await api.updateTaskStatus(focusTask.id, 'done'); loadData(); setFocusTask(null); showToast('Task completed! 🎉'); }} />}
      
      {/* Shortcuts Help Modal */}
      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}
      
      {/* Toasts */}
      <div className="fixed bottom-6 right-6 space-y-2 z-50">
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className={`px-4 py-3 rounded-lg shadow-lg animate-slideIn flex items-center gap-2 ${
              toast.type === 'success' ? 'bg-emerald-500/90 text-white' :
              toast.type === 'error' ? 'bg-red-500/90 text-white' :
              'bg-[#252525] text-white border border-[#3e3e3e]'
            }`}
          >
            {toast.type === 'success' && <Check className="w-4 h-4" />}
            {toast.type === 'error' && <X className="w-4 h-4" />}
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Shortcuts Help Modal
function ShortcutsModal({ onClose }: { onClose: () => void }) {
  const shortcuts = [
    { category: 'Quick Actions', items: [
      { keys: ['⌘', 'K'], desc: 'Focus search bar' },
      { keys: ['/'], desc: 'Focus search bar (alt)' },
      { keys: ['⌘', 'T'], desc: 'Create new task' },
      { keys: ['⌘', 'I'], desc: 'Capture new idea' },
    ]},
    { category: 'Navigation', items: [
      { keys: ['1'], desc: 'Dashboard' },
      { keys: ['2'], desc: 'Tasks' },
      { keys: ['3'], desc: 'Projects' },
      { keys: ['4'], desc: 'Ideas' },
      { keys: ['5'], desc: 'Chat with Zenith' },
      { keys: ['6'], desc: 'Analytics' },
      { keys: ['7'], desc: 'Weekly Summary' },
      { keys: ['8'], desc: 'Recurring Tasks' },
    ]},
    { category: 'General', items: [
      { keys: ['?'], desc: 'Show this help' },
      { keys: ['Esc'], desc: 'Close modal / Cancel' },
    ]},
  ];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn" onClick={onClose}>
      <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-2xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Keyboard className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Keyboard Shortcuts</h2>
              <p className="text-xs text-zinc-500">Speed up your workflow</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="space-y-6">
          {shortcuts.map(section => (
            <div key={section.category}>
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-3">{section.category}</h3>
              <div className="space-y-2">
                {section.items.map(item => (
                  <div key={item.desc} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-[#252525] transition-colors">
                    <span className="text-sm text-zinc-300">{item.desc}</span>
                    <div className="flex items-center gap-1">
                      {item.keys.map((key, i) => (
                        <span key={i}>
                          <kbd className="min-w-[28px] h-7 px-2 bg-[#252525] border border-[#3e3e3e] rounded-md text-xs font-medium text-zinc-300 inline-flex items-center justify-center shadow-sm">
                            {key === '⌘' ? <Command className="w-3 h-3" /> : key}
                          </kbd>
                          {i < item.keys.length - 1 && <span className="mx-0.5 text-zinc-600">+</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 pt-4 border-t border-[#2e2e2e] text-center">
          <p className="text-xs text-zinc-500">Press <kbd className="px-1.5 py-0.5 bg-[#252525] border border-[#3e3e3e] rounded text-zinc-400 font-mono">Esc</kbd> or click outside to close</p>
        </div>
      </div>
    </div>
  );
}

// NavItem Component
function NavItem({ icon, label, active, onClick, badge, accent }: { 
  icon: React.ReactNode; label: string; active: boolean; onClick: () => void; badge?: number; accent?: boolean 
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors ${
        active ? (accent ? 'bg-gradient-to-r from-indigo-600 to-purple-600' : 'bg-indigo-600') + ' text-white' : 
        'text-zinc-400 hover:bg-[#252525] hover:text-white'
      }`}
    >
      <span className="w-5 h-5">{icon}</span>
      <span className="flex-1 text-left">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className={`px-2 py-0.5 rounded-full text-xs ${active ? 'bg-white/20' : 'bg-[#2e2e2e]'}`}>{badge}</span>
      )}
    </button>
  );
}

export default App;
