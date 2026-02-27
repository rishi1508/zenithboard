// Shared utility functions

/**
 * Format minutes into human-readable duration
 * @param mins - Number of minutes
 * @returns Formatted string like "30m", "1h 30m", or "2h"
 */
export function formatMinutes(mins: number | null | undefined): string {
  if (!mins) return '0m';
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

/**
 * Check if a due date is overdue (before today)
 * @param dueDate - Date string or null
 * @returns boolean
 */
export function isOverdue(dueDate: string | null): boolean {
  if (!dueDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

/**
 * Format due date for display with relative labels
 * @param dueDate - Date string or null
 * @returns Formatted string like "Today", "Tomorrow", "In 3 days", etc.
 */
export function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return '';
  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  
  const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays < -1) return `${Math.abs(diffDays)} days ago`;
  if (diffDays <= 7) return `In ${diffDays} days`;
  return due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
