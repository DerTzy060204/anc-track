import * as React from 'react';
import { Shield, Stethoscope, HeartPulse, FlaskConical, User } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { UserRole } from '../../types';

interface RoleBadgeProps {
  role: UserRole;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  variant?: 'default' | 'outline' | 'subtle';
  className?: string;
}

const roleConfig: Record<UserRole, { label: string; icon: React.ReactNode; color: string; bgColor: string; borderColor: string }> = {
  admin: {
    label: 'Administrator',
    icon: <Shield className="h-3.5 w-3.5" />,
    color: 'text-purple-700 dark:text-purple-300',
    bgColor: 'bg-purple-50 dark:bg-purple-900/30',
    borderColor: 'border-purple-200 dark:border-purple-800',
  },
  doctor: {
    label: 'Doctor on Duty',
    icon: <Stethoscope className="h-3.5 w-3.5" />,
    color: 'text-blue-700 dark:text-blue-300',
    bgColor: 'bg-blue-50 dark:bg-blue-900/30',
    borderColor: 'border-blue-200 dark:border-blue-800',
  },
  healthcare_worker: {
    label: 'Healthcare Worker',
    icon: <HeartPulse className="h-3.5 w-3.5" />,
    color: 'text-emerald-700 dark:text-emerald-300',
    bgColor: 'bg-emerald-50 dark:bg-emerald-900/30',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
  },
  lab_staff: {
    label: 'Laboratory Staff',
    icon: <FlaskConical className="h-3.5 w-3.5" />,
    color: 'text-amber-700 dark:text-amber-300',
    bgColor: 'bg-amber-50 dark:bg-amber-900/30',
    borderColor: 'border-amber-200 dark:border-amber-800',
  },
  patient: {
    label: 'Patient',
    icon: <User className="h-3.5 w-3.5" />,
    color: 'text-pink-700 dark:text-pink-300',
    bgColor: 'bg-pink-50 dark:bg-pink-900/30',
    borderColor: 'border-pink-200 dark:border-pink-800',
  },
};

const sizeStyles = {
  sm: { padding: 'px-2 py-0.5', text: 'text-xs', icon: 'h-3 w-3', gap: 'gap-1' },
  md: { padding: 'px-2.5 py-0.5', text: 'text-xs', icon: 'h-3.5 w-3.5', gap: 'gap-1.5' },
  lg: { padding: 'px-3 py-1', text: 'text-sm', icon: 'h-4 w-4', gap: 'gap-2' },
};

export function RoleBadge({
  role,
  size = 'md',
  showIcon = true,
  variant = 'default',
  className,
}: RoleBadgeProps) {
  const config = roleConfig[role];
  const sizes = sizeStyles[size];

  if (variant === 'outline') {
    return (
      <span
        className={cn(
          'inline-flex items-center font-medium rounded-full border',
          config.borderColor,
          config.color,
          sizes.padding,
          sizes.gap,
          className
        )}
      >
        {showIcon && <span className={cn('flex-shrink-0', sizes.icon)}>{config.icon}</span>}
        <span className={cn('font-medium', sizes.text)}>{config.label}</span>
      </span>
    );
  }

  if (variant === 'subtle') {
    return (
      <span
        className={cn(
          'inline-flex items-center font-medium rounded-full',
          config.bgColor,
          config.color,
          sizes.padding,
          sizes.gap,
          className
        )}
      >
        {showIcon && <span className={cn('flex-shrink-0', sizes.icon)}>{config.icon}</span>}
        <span className={cn('font-medium', sizes.text)}>{config.label}</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full border',
        config.bgColor,
        config.color,
        config.borderColor,
        sizes.padding,
        sizes.gap,
        className
      )}
    >
      {showIcon && <span className={cn('flex-shrink-0', sizes.icon)}>{config.icon}</span>}
      <span className={cn('font-medium', sizes.text)}>{config.label}</span>
    </span>
  );
}

RoleBadge.displayName = 'RoleBadge';