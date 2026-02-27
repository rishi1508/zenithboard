import { useState, useEffect, useRef } from 'react';
import { 
  Clock, Play, Pause, RotateCcw, X, Check,
  Focus, Coffee, Volume2, VolumeX 
} from 'lucide-react';
import type { Task } from '../types';
import { formatMinutes } from '../utils';

interface FocusModeProps {
  task: Task;
  onClose: () => void;
  onLogTime: (minutes: number) => void;
  onComplete: () => void;
}

export function FocusMode({ task, onClose, onLogTime, onComplete }: FocusModeProps) {
  const WORK_DURATION = 25 * 60; // 25 minutes in seconds
  const BREAK_DURATION = 5 * 60; // 5 minutes in seconds
  
  const [timeLeft, setTimeLeft] = useState(WORK_DURATION);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Create audio element for notifications
  useEffect(() => {
    audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2telezhriIaGoJ2Wn35YSUZ7ldnB0bVpbmaFkYyCbm9qYHiXsLm0oIZ2Y2JufoqOiYF5cXZ+ipSYm5qXlJGNhYJ4eHh9hIeIh4SDgYCAgYKEhoeHhYOBf39/gIGDhYWFhIOBgH+AgYKDhISEg4KBgICAgYKDg4ODgoGAgH+AgYKCgoKCgYGAgICBgYKCgoKBgYCAgIGBgoKCgoGBgICAgYGCgoKCgYGAgA==');
    return () => { audioRef.current = null; };
  }, []);

  const playSound = () => {
    if (soundEnabled && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  };

  useEffect(() => {
    let interval: number | undefined;
    
    if (isRunning && timeLeft > 0) {
      interval = window.setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      playSound();
      if (!isBreak) {
        // Work session completed
        setSessionsCompleted(prev => prev + 1);
        onLogTime(25); // Log 25 minutes
        setIsBreak(true);
        setTimeLeft(BREAK_DURATION);
        setIsRunning(false);
      } else {
        // Break completed
        setIsBreak(false);
        setTimeLeft(WORK_DURATION);
        setIsRunning(false);
      }
    }
    
    return () => clearInterval(interval);
  }, [isRunning, timeLeft, isBreak, onLogTime]);

  const formatTimerDisplay = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleTimer = () => setIsRunning(!isRunning);
  
  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(isBreak ? BREAK_DURATION : WORK_DURATION);
  };

  const skipBreak = () => {
    setIsBreak(false);
    setTimeLeft(WORK_DURATION);
    setIsRunning(false);
  };

  const progress = isBreak 
    ? ((BREAK_DURATION - timeLeft) / BREAK_DURATION) * 100
    : ((WORK_DURATION - timeLeft) / WORK_DURATION) * 100;

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 animate-fadeIn">
      <div className="w-full max-w-lg p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isBreak ? 'bg-emerald-500/20' : 'bg-indigo-500/20'}`}>
              {isBreak ? <Coffee className="w-6 h-6 text-emerald-400" /> : <Focus className="w-6 h-6 text-indigo-400" />}
            </div>
            <div>
              <h2 className="text-xl font-bold">{isBreak ? 'Break Time' : 'Focus Mode'}</h2>
              <p className="text-sm text-zinc-500">🍅 {sessionsCompleted} pomodoros completed</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 hover:bg-[#252525] rounded-lg text-zinc-400 transition-colors"
              title={soundEnabled ? 'Mute' : 'Unmute'}
            >
              {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
            <button onClick={onClose} className="p-2 hover:bg-[#252525] rounded-lg text-zinc-400">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Task Info */}
        <div className="bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-4 mb-8">
          <p className="text-lg font-medium truncate">{task.title}</p>
          {task.description && <p className="text-sm text-zinc-500 mt-1 line-clamp-2">{task.description}</p>}
          {((task.time_spent_minutes || 0) > 0 || sessionsCompleted > 0) && (
            <div className="flex items-center gap-2 mt-3 text-sm text-emerald-400">
              <Clock className="w-4 h-4" />
              <span>{formatMinutes((task.time_spent_minutes || 0) + (sessionsCompleted * 25))} logged</span>
            </div>
          )}
        </div>

        {/* Timer Circle */}
        <div className="relative w-64 h-64 mx-auto mb-8">
          <svg className="w-full h-full -rotate-90">
            <circle cx="128" cy="128" r="120" stroke="#252525" strokeWidth="8" fill="none" />
            <circle 
              cx="128" cy="128" r="120" 
              stroke={isBreak ? '#10b981' : '#6366f1'} 
              strokeWidth="8" 
              fill="none"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 120}
              strokeDashoffset={2 * Math.PI * 120 * (1 - progress / 100)}
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-5xl font-bold font-mono">{formatTimerDisplay(timeLeft)}</span>
            <span className={`text-sm mt-2 ${isBreak ? 'text-emerald-400' : 'text-indigo-400'}`}>
              {isBreak ? 'Take a break' : 'Stay focused'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4 mb-8">
          <button 
            onClick={resetTimer}
            className="p-3 bg-[#252525] hover:bg-[#2e2e2e] rounded-xl transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-6 h-6" />
          </button>
          <button 
            onClick={toggleTimer}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
              isRunning 
                ? 'bg-amber-500 hover:bg-amber-400' 
                : isBreak ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-indigo-500 hover:bg-indigo-400'
            }`}
          >
            {isRunning ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8 ml-1" />}
          </button>
          {isBreak && (
            <button 
              onClick={skipBreak}
              className="px-4 py-3 bg-[#252525] hover:bg-[#2e2e2e] rounded-xl transition-colors text-sm"
            >
              Skip Break
            </button>
          )}
        </div>

        {/* Quick Actions */}
        <div className="flex items-center justify-center gap-3">
          <button 
            onClick={onComplete}
            className="px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 rounded-lg text-sm transition-colors"
          >
            <Check className="w-4 h-4 inline mr-2" />
            Mark Complete
          </button>
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-[#252525] hover:bg-[#2e2e2e] text-zinc-400 rounded-lg text-sm transition-colors"
          >
            Exit Focus
          </button>
        </div>
      </div>
    </div>
  );
}
