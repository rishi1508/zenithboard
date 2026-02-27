import { useState, useEffect } from 'react';
import { Lightbulb, Edit2, Trash2, Bot } from 'lucide-react';
import type { Idea } from '../types';
import * as api from '../api';

interface IdeasViewProps {
  ideas: Idea[];
  onDelete: (id: string) => void;
  onEdit: (idea: Idea) => void;
}

export function IdeasView({ ideas, onDelete, onEdit }: IdeasViewProps) {
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    api.getIdeaCategories().then(setCategories);
  }, [ideas]);

  const filteredIdeas = selectedCategory === 'all' 
    ? ideas 
    : ideas.filter(i => i.category === selectedCategory);

  const statusColors: Record<string, string> = { 
    captured: 'bg-zinc-500/20 text-zinc-400', 
    exploring: 'bg-blue-500/20 text-blue-400', 
    planned: 'bg-indigo-500/20 text-indigo-400', 
    archived: 'bg-zinc-700/20 text-zinc-500' 
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-1">Ideas</h2>
          <p className="text-zinc-500">{ideas.length} ideas captured</p>
        </div>
        <div className="flex gap-2">
          <select 
            value={selectedCategory} 
            onChange={e => setSelectedCategory(e.target.value)} 
            className="h-10 px-4 bg-[#252525] border border-[#2e2e2e] rounded-lg text-sm"
          >
            <option value="all">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {filteredIdeas.length === 0 ? (
          <div className="col-span-2 text-center py-12 text-zinc-500">
            <Lightbulb className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No ideas yet. Start capturing!</p>
          </div>
        ) : filteredIdeas.map(idea => (
          <div 
            key={idea.id} 
            className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-5 hover:border-[#3e3e3e] transition-colors"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                {idea.source === 'zenith' && <Bot className="w-4 h-4 text-indigo-400" />}
                <span className={`px-2 py-1 rounded-lg text-xs ${statusColors[idea.status]}`}>
                  {idea.status}
                </span>
                <span className="text-xs text-zinc-500">{idea.category}</span>
              </div>
              <div className="flex gap-1">
                <button 
                  onClick={() => onEdit(idea)} 
                  className="p-1.5 hover:bg-[#252525] rounded text-zinc-400"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
                <button 
                  onClick={() => onDelete(idea.id)} 
                  className="p-1.5 hover:bg-red-500/20 rounded text-zinc-400 hover:text-red-400"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
            <h3 className="font-semibold mb-2">{idea.title}</h3>
            {idea.description && (
              <p className="text-sm text-zinc-500 line-clamp-2">{idea.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
