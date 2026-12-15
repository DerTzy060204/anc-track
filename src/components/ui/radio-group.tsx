// Radio Group Component

import * as React from 'react';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { Circle } from 'lucide-react';
import { cn } from '../../lib/utils';

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> & { label?: string; orientation?: 'vertical' | 'horizontal'; error?: string; helperText?: string }
>(({ className, label, orientation = 'vertical', error, helperText, id, children, ...props }, ref) => {
  const generatedId = React.useId();
  const groupId = id || generatedId;
  const errorId = `${groupId}-error`;
  const helperId = `${groupId}-helper`;
  
  return (
    <div className={cn('space-y-2', className)}>
      {label && (
        <label htmlFor={groupId} className="block text-sm font-medium text-gray-700">
          {label}
          {props.required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <RadioGroupPrimitive.Root
        ref={ref}
        id={groupId}
        className={cn(orientation === 'horizontal' ? 'flex flex-wrap gap-4' : 'space-y-2')}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        {...props}
      >
        {children}
      </RadioGroupPrimitive.Root>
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
});
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> & { label: string; description?: string }
>(({ className, label, description, ...props }, ref) => (
  <div className="flex items-center space-x-2">
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        'aspect-square h-4 w-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <Circle className="h-2.5 w-2.5 fill-current text-current" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
    <div>
      <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
        {label}
      </label>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </div>
  </div>
));
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupFieldProps {
  label?: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  helperText?: string;
  id?: string;
  orientation?: 'vertical' | 'horizontal';
  className?: string;
  required?: boolean;
}

export const RadioGroupField = React.forwardRef<HTMLDivElement, RadioGroupFieldProps>(
  ({ className, options, value, onChange, error, helperText, id, orientation = 'vertical', label, required, ...props }, ref) => {
    const generatedId = React.useId();
    const groupId = id || generatedId;
    
    return (
      <RadioGroup
        ref={ref}
        id={groupId}
        value={value}
        onValueChange={onChange}
        orientation={orientation}
        error={error}
        helperText={helperText}
        label={label}
        required={required}
        className={className}
        {...props}
      >
        {options.map((option) => (
          <RadioGroupItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            label={option.label}
            description={option.description}
          />
        ))}
      </RadioGroup>
    );
  }
);
RadioGroupField.displayName = 'RadioGroupField';

export { RadioGroup, RadioGroupItem };