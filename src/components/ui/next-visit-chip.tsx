import * as React from 'react';
import { Calendar, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { cn } from '../../lib/utils';

interface NextVisitChipProps {
  visitNumber: number;
  minWeeks: number;
  maxWeeks: number;
  status?: 'upcoming' | 'due-soon' | 'overdue' | 'completed';
  className?: string;
}

export function NextVisitChip({ 
  visitNumber, 
  minWeeks, 
  maxWeeks, 
  status = 'upcoming',
  className 
}: NextVisitChipProps) {
  const statusConfig = {
    upcoming: {
      bg: 'bg-blue-50 dark:bg-blue-900/30',
      text: 'text-blue-700 dark:text-blue-400',
      border: 'border-blue-200 dark:border-blue-800',
      icon: <Calendar className="h-3 w-3" />,
      label: 'Upcoming',
    },
    'due-soon': {
      bg: 'bg-yellow-50 dark:bg-yellow-900/30',
      text: 'text-yellow-700 dark:text-yellow-400',
      border: 'border-yellow-200 dark:border-yellow-800',
      icon: <Clock className="h-3 w-3" />,
      label: 'Due Soon',
    },
    overdue: {
      bg: 'bg-red-50 dark:bg-red-900/30',
      text: 'text-red-700 dark:text-red-400',
      border: 'border-red-200 dark:border-red-800',
      icon: <AlertCircle className="h-3 w-3" />,
      label: 'Overdue',
    },
    completed: {
      bg: 'bg-green-50 dark:bg-green-900/30',
      text: 'text-green-700 dark:text-green-400',
      border: 'border-green-200 dark:border-green-800',
      icon: <CheckCircle className="h-3 w-3" />,
      label: 'Completed',
    },
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        statusConfig[status].bg,
        statusConfig[status].text,
        statusConfig[status].border,
        className
      )}
    >
      <span className="font-medium">V{visitNumber}</span>
      <span className="text-neutral-400 dark:text-neutral-500">·</span>
      <span>{minWeeks}-{maxWeeks} wks</span>
    </span>
  );
}

NextVisitChip.displayName = 'NextVisitChip';