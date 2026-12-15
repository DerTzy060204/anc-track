import * as React from 'react';
import type { FieldError } from 'react-hook-form';
import { cn } from '../../lib/utils';
import { Label } from './label';
import { Input } from './input';
import { Textarea } from './textarea';
import { SelectField } from './select';
import { Checkbox } from './checkbox';

export interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string | FieldError;
  helperText?: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export function FormField({ 
  label, 
  required, 
  error, 
  helperText, 
  children, 
  className,
  id,
}: FormFieldProps) {
  const generatedId = React.useId();
  const fieldId = id || generatedId;
  const errorId = `${fieldId}-error`;
  const helperId = `${fieldId}-helper`;
  const errorMessage = typeof error === 'string' ? error : error?.message;

  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={fieldId}>
        {label}
        {required && <span className="text-danger-500 ml-1" aria-hidden="true">*</span>}
      </Label>
      {React.Children.map(children, (child) =>
        React.isValidElement<Record<string, unknown>>(child)
          ? React.cloneElement(child, {
              id: typeof child.props.id === 'string' ? child.props.id : fieldId,
              'aria-invalid': errorMessage ? 'true' : 'false',
              'aria-describedby': errorMessage ? errorId : helperText ? helperId : undefined,
              error: errorMessage,
            })
          : child
      )}
      {errorMessage && (
        <p id={errorId} className="text-sm text-danger-600 dark:text-danger-400" role="alert">
          {errorMessage}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="text-sm text-neutral-500 dark:text-neutral-400">
          {helperText}
        </p>
      )}
    </div>
  );
}

FormField.displayName = 'FormField';

// Convenience components for common field types
export function FormInput({ 
  label, 
  required, 
  error, 
  helperText, 
  className,
  ...props 
}: React.InputHTMLAttributes<HTMLInputElement> & { 
  label: string; 
  required?: boolean;
  error?: string | FieldError;
  helperText?: string;
  className?: string;
}) {
  return (
    <FormField label={label} required={required} error={error} helperText={helperText} className={className}>
      <Input {...props} />
    </FormField>
  );
}

export function FormTextarea({ 
  label, 
  required, 
  error, 
  helperText, 
  className,
  ...props 
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { 
  label: string; 
  required?: boolean;
  error?: string | FieldError;
  helperText?: string;
  className?: string;
}) {
  return (
    <FormField label={label} required={required} error={error} helperText={helperText} className={className}>
      <Textarea {...props} />
    </FormField>
  );
}

export function FormSelect({ 
  label, 
  required, 
  error, 
  helperText, 
  className,
  options,
  placeholder,
  ...props 
}: { 
  label: string; 
  required?: boolean;
  error?: string | FieldError;
  helperText?: string;
  className?: string;
  options: ReadonlyArray<{ value: string; label: string; disabled?: boolean }>;
  placeholder?: string;
} & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children'>) {
  return (
    <FormField label={label} required={required} error={error} helperText={helperText} className={className}>
      <SelectField options={options} placeholder={placeholder} {...props} />
    </FormField>
  );
}

export function FormCheckbox({ 
  label, 
  required, 
  error, 
  helperText, 
  className,
  ...props 
}: { 
  label: string; 
  required?: boolean;
  error?: string | FieldError;
  helperText?: string;
  className?: string;
} & React.ComponentProps<typeof Checkbox>) {
  return (
    <FormField label={label} required={required} error={error} helperText={helperText} className={className}>
      <Checkbox {...props} />
    </FormField>
  );
}

FormInput.displayName = 'FormInput';
FormTextarea.displayName = 'FormTextarea';
FormSelect.displayName = 'FormSelect';
FormCheckbox.displayName = 'FormCheckbox';