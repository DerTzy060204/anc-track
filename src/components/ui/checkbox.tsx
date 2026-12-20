// Checkbox Component

import * as React from 'react';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> & { label?: string; error?: string }
>(({ className, label, error, id, ...props }, ref) => {
  const generatedId = React.useId();
  const checkboxId = id || generatedId;
  const labelId = `${checkboxId}-label`;
  
  return (
    <div className="flex items-start space-x-2">
      <CheckboxPrimitive.Root
        id={checkboxId}
        ref={ref}
        className={cn(
          'peer h-4 w-4 shrink-0 rounded-sm border border-neutral-400 bg-white dark:border-neutral-500 dark:bg-neutral-900 ring-offset-background transition-colors hover:border-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary-600 data-[state=checked]:bg-primary-600 data-[state=checked]:text-white',
          error && 'border-destructive',
          className
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator className={cn('flex items-center justify-center text-current')}>
          <Check className="h-4 w-4" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label && (
        <label
          htmlFor={checkboxId}
          id={labelId}
          className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
        >
          {label}
        </label>
      )}
      {error && <span className="text-sm text-destructive" role="alert">{error}</span>}
    </div>
  );
});
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export interface CheckboxFieldProps {
  label?: string;
  items: Array<{ value: string; label: string; disabled?: boolean }>;
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
  helperText?: string;
  required?: boolean;
  id?: string;
  className?: string;
  orientation?: 'vertical' | 'horizontal';
}

export const CheckboxGroup = React.forwardRef<HTMLDivElement, CheckboxFieldProps>(
  ({ className, items, value, onChange, error, helperText, id, orientation = 'vertical', label, ...props }, ref) => {
    const generatedId = React.useId();
    const groupId = id || generatedId;
    const errorId = `${groupId}-error`;
    const helperId = `${groupId}-helper`;
    
    const handleChange = (itemValue: string, checked: boolean) => {
      const newValue = checked ? [...value, itemValue] : value.filter(v => v !== itemValue);
      onChange(newValue);
    };
    
    return (
      <div ref={ref} className={cn('space-y-2', className)} {...props}>
        {label && (
          <label htmlFor={groupId} className="block text-sm font-medium text-gray-700">
            {label}
            {props.required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div
          role="group"
          aria-labelledby={label ? groupId : undefined}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={cn(orientation === 'horizontal' ? 'flex flex-wrap gap-4' : 'space-y-2')}
        >
          {items.map((item) => (
            <Checkbox
              key={item.value}
              id={`${groupId}-${item.value}`}
              checked={value.includes(item.value)}
              onCheckedChange={(checked) => handleChange(item.value, checked as boolean)}
              disabled={item.disabled}
              label={item.label}
              error={error}
            />
          ))}
        </div>
        {error && (
          <p id={errorId} className="mt-1 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={helperId} className="mt-1 text-sm text-muted-foreground">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);
CheckboxGroup.displayName = 'CheckboxGroup';

export { Checkbox };