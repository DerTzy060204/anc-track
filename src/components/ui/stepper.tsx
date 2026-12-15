import * as React from 'react';
import { cn } from '../../lib/utils';

interface Step {
  label: string;
  description?: string;
  disabled?: boolean;
}

interface StepperProps {
  steps: Step[];
  currentStep: number;
  onStepChange?: (step: number) => void;
  className?: string;
}

export function Stepper({ steps, currentStep, onStepChange, className }: StepperProps) {
  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-center mb-6">
        {steps.map((step, index) => (
          <React.Fragment key={step.label}>
            <button
              type="button"
              onClick={() => !step.disabled && onStepChange?.(index)}
              disabled={step.disabled}
              className={cn(
                'flex items-center gap-2 flex-1 transition-colors',
                index === currentStep
                  ? 'text-primary-600 dark:text-primary-400'
                  : index < currentStep
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-neutral-400 dark:text-neutral-500'
              )}
              aria-current={index === currentStep ? 'step' : undefined}
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors">
                {index < currentStep ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <span>{index + 1}</span>
                )}
              </div>
              <div className="hidden sm:block">
                <p className="font-medium text-sm">{step.label}</p>
                {step.description && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{step.description}</p>
                )}
              </div>
            </button>
            {index < steps.length - 1 && (
              <div className={cn(
                'flex-1 h-0.5 rounded',
                index < currentStep ? 'bg-green-500' : 'bg-neutral-200 dark:bg-neutral-700'
              )} />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

Stepper.displayName = 'Stepper';