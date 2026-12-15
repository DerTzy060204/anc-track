import * as React from 'react';
import { cn } from '../../lib/utils';

interface AvatarInitialsProps {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  fallbackColor?: string;
}

const sizeClasses = {
  xs: 'h-6 w-6 text-[0.5rem]',
  sm: 'h-8 w-8 text-[0.625rem]',
  md: 'h-10 w-10 text-[0.75rem]',
  lg: 'h-12 w-12 text-[0.875rem]',
  xl: 'h-16 w-16 text-base',
  '2xl': 'h-24 w-24 text-lg',
};

const colorPalette = [
  'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  'bg-lime-100 text-lime-700 dark:bg-lime-900/30 dark:text-lime-400',
  'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
  'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400',
  'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
  'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/30 dark:text-fuchsia-400',
  'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
  'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getColorFromName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colorPalette[Math.abs(hash) % colorPalette.length];
}

export function AvatarInitials({
  name,
  size = 'md',
  className,
  fallbackColor,
}: AvatarInitialsProps) {
  const initials = getInitials(name);
  const colorClass = fallbackColor || getColorFromName(name);
  const sizeClass = sizeClasses[size];

  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-medium select-none',
        colorClass,
        sizeClass,
        className
      )}
      aria-label={name}
    >
      {initials}
    </div>
  );
}

AvatarInitials.displayName = 'AvatarInitials';

export function AvatarWithFallback({
  name,
  src,
  alt,
  size = 'md',
  className,
}: {
  name: string;
  src?: string | null;
  alt?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
}) {
  const [imageError, setImageError] = React.useState(false);

  if (src && !imageError) {
    return (
      <div className={cn('relative overflow-hidden rounded-full', sizeClasses[size], className)}>
        <img
          src={src}
          alt={alt || name}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  return <AvatarInitials name={name} size={size} className={className} />;
}

AvatarWithFallback.displayName = 'AvatarWithFallback';