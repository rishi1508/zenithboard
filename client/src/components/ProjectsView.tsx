import { FolderKanban, Plus, MoreVertical } from 'lucide-react';
import type { Project } from '../types';

interface ProjectsViewProps {
  projects: Project[];
  setShowNew: (show: boolean) => void;
}

export function ProjectsView({ projects, setShowNew }: ProjectsViewProps) {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-1">Projects</h2>
          <p className="text-zinc-500">{projects.length} projects</p>
        </div>
        <button 
          onClick={() => setShowNew(true)} 
          className="h-10 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {projects.length === 0 ? (
          <div className="col-span-3 text-center py-12 text-zinc-500">
            <FolderKanban className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No projects yet. Create your first one!</p>
          </div>
        ) : projects.map(project => (
          <div 
            key={project.id} 
            className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5 hover:border-[#3e3e3e] transition-colors"
          >
            <div className="flex items-start justify-between mb-3">
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold" 
                style={{ backgroundColor: `${project.color}20`, color: project.color }}
              >
                {project.name.charAt(0)}
              </div>
              <button className="p-2 hover:bg-[#252525] rounded-lg text-zinc-400">
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>
            <h3 className="font-semibold mb-1">{project.name}</h3>
            <p className="text-sm text-zinc-500 mb-4 line-clamp-2">
              {project.description || 'No description'}
            </p>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-zinc-400">{project.task_count || 0} tasks</span>
              <span className="text-emerald-400">{project.completed_count || 0} done</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
