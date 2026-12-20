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
    color: 'text-primary-800 dark:text-primary-200',
    bgColor: 'bg-primary-100 dark:bg-primary-900/40',
    borderColor: 'border-primary-300 dark:border-primary-700',
  },
  doctor: {
    label: 'Doctor on Duty',
    icon: <Stethoscope className="h-3.5 w-3.5" />,
    color: 'text-medical-800 dark:text-medical-200',
    bgColor: 'bg-medical-100 dark:bg-medical-900/40',
    borderColor: 'border-medical-300 dark:border-medical-700',
  },
  healthcare_worker: {
    label: 'Healthcare Worker',
    icon: <HeartPulse className="h-3.5 w-3.5" />,
    color: 'text-success-800 dark:text-success-200',
    bgColor: 'bg-success-100 dark:bg-success-900/40',
    borderColor: 'border-success-300 dark:border-success-700',
  },
  lab_staff: {
    label: 'Laboratory Staff',
    icon: <FlaskConical className="h-3.5 w-3.5" />,
    color: 'text-warning-800 dark:text-warning-200',
    bgColor: 'bg-warning-100 dark:bg-warning-900/40',
    borderColor: 'border-warning-300 dark:border-warning-700',
  },
  patient: {
    label: 'Patient',
    icon: <User className="h-3.5 w-3.5" />,
    color: 'text-danger-800 dark:text-danger-200',
    bgColor: 'bg-danger-100 dark:bg-danger-900/40',
    borderColor: 'border-danger-300 dark:border-danger-700',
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
          'inline-flex items-center font-semibold rounded-full border',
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
          'inline-flex items-center font-semibold rounded-full',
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
        'inline-flex items-center font-semibold rounded-full border',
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