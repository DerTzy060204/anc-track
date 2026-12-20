import * as React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

interface RiskBadgeProps {
  level: 'low' | 'high' | 'moderate';
  size?: 'sm' | 'md';
  className?: string;
}

export function RiskBadge({ level, size = 'md', className }: RiskBadgeProps) {
  const configs = {
    low: {
      label: 'Low Risk',
      icon: <CheckCircle className="h-3 w-3" />,
      bg: 'bg-success-100 dark:bg-success-900/50',
      text: 'text-success-800 dark:text-success-300',
      border: 'border-success-300 dark:border-success-700',
    },
    moderate: {
      label: 'Moderate Risk',
      icon: <AlertCircle className="h-3 w-3" />,
      bg: 'bg-yellow-50 dark:bg-yellow-900/30',
      text: 'text-yellow-700 dark:text-yellow-400',
      border: 'border-yellow-200 dark:border-yellow-800',
    },
    high: {
      label: 'High Risk',
      icon: <AlertCircle className="h-3 w-3" />,
      bg: 'bg-red-50 dark:bg-red-900/30',
      text: 'text-red-700 dark:text-red-400',
      border: 'border-red-200 dark:border-red-800',
    },
  };

  const sizes = {
    sm: { padding: 'px-2 py-0.5', text: 'text-xs', icon: 'h-3 w-3', gap: 'gap-1' },
    md: { padding: 'px-2.5 py-0.5', text: 'text-xs', icon: 'h-3.5 w-3.5', gap: 'gap-1.5' },
  };

  const config = configs[level];
  const sizesConfig = sizes[size];

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full border',
        config.bg,
        config.text,
        config.border,
        sizesConfig.padding,
        sizesConfig.gap,
        className
      )}
    >
      <span className={cn('flex-shrink-0', sizesConfig.icon)}>{config.icon}</span>
      <span className={cn('font-medium', sizesConfig.text)}>{config.label}</span>
    </span>
  );
}

RiskBadge.displayName = 'RiskBadge';