import * as React from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './button';
import { Popover, PopoverTrigger, PopoverContent } from './popover';
import { Input } from './input';
import { format, parse, isValid, startOfDay, endOfDay, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameDay, isSameMonth, isBefore, isAfter } from 'date-fns';

const DATE_INPUT_FORMAT = 'MM/dd/yyyy';

function parseDateInput(input: string): Date | null {
  const trimmedInput = input.trim();
  const parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmedInput);
  if (!parts) return null;

  const parsedDate = parse(trimmedInput, 'M/d/yyyy', new Date());
  if (
    !isValid(parsedDate) ||
    parsedDate.getMonth() + 1 !== Number(parts[1]) ||
    parsedDate.getDate() !== Number(parts[2]) ||
    parsedDate.getFullYear() !== Number(parts[3])
  ) {
    return null;
  }

  return parsedDate;
}

interface DatePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  className?: string;
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
}

export function DatePicker({ 
  value, 
  onChange, 
  onBlur,
  name,
  placeholder = 'MM/DD/YYYY',
  disabled = false,
  minDate,
  maxDate,
  className,
  label,
  error,
  helperText,
  required,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [displayMonth, setDisplayMonth] = React.useState(() => value || new Date());
  const [inputValue, setInputValue] = React.useState(() => value && isValid(value) ? format(value, DATE_INPUT_FORMAT) : '');
  const [inputError, setInputError] = React.useState(false);
  const inputId = React.useId();
  const skipValueSyncRef = React.useRef(false);
  const valueTimestamp = value && isValid(value) ? value.getTime() : null;

  React.useEffect(() => {
    if (skipValueSyncRef.current) {
      skipValueSyncRef.current = false;
      return;
    }

    const selectedDate = valueTimestamp === null ? null : new Date(valueTimestamp);
    setInputValue(selectedDate ? format(selectedDate, DATE_INPUT_FORMAT) : '');
    setInputError(false);
    setDisplayMonth(selectedDate || new Date());
  }, [valueTimestamp]);

  const isWithinAllowedRange = (date: Date) =>
    (!minDate || !isBefore(date, startOfDay(minDate))) &&
    (!maxDate || !isAfter(date, endOfDay(maxDate)));

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value;
    setInputValue(nextValue);
    setInputError(false);

    const parsedDate = parseDateInput(nextValue);
    if (parsedDate && isWithinAllowedRange(parsedDate)) {
      setDisplayMonth(parsedDate);
      onChange?.(parsedDate);
    }
  };

  const handleInputBlur: React.FocusEventHandler<HTMLInputElement> = (event) => {
    const trimmedValue = inputValue.trim();
    if (!trimmedValue) {
      setInputError(false);
      onChange?.(null);
    } else {
      const parsedDate = parseDateInput(trimmedValue);
      if (!parsedDate || !isWithinAllowedRange(parsedDate)) {
        setInputError(true);
        if (valueTimestamp !== null) skipValueSyncRef.current = true;
        onChange?.(null);
      } else {
        setInputValue(format(parsedDate, DATE_INPUT_FORMAT));
        setInputError(false);
        setDisplayMonth(parsedDate);
        onChange?.(parsedDate);
      }
    }
    onBlur?.(event);
  };

  const handleDayClick = (day: Date) => {
    if (disabled || !isWithinAllowedRange(day)) return;
    setInputValue(format(day, DATE_INPUT_FORMAT));
    setInputError(false);
    setDisplayMonth(day);
    onChange?.(day);
    setOpen(false);
  };

  const handleTodayClick = () => {
    if (disabled) return;
    const today = new Date();
    if (!isWithinAllowedRange(today)) return;
    setInputValue(format(today, DATE_INPUT_FORMAT));
    setInputError(false);
    setDisplayMonth(today);
    onChange?.(today);
    setOpen(false);
  };

  const handleClear = () => {
    setInputValue('');
    setInputError(false);
    onChange?.(null);
    setOpen(false);
  };

  const monthName = format(displayMonth, 'MMMM yyyy');
  const visibleError = inputError
    ? 'Enter a valid date in MM/DD/YYYY format within the allowed range.'
    : error;

  const daysInMonth = React.useMemo(() => {
    const start = startOfWeek(startOfMonth(displayMonth));
    const end = endOfWeek(endOfMonth(displayMonth));
    const days: Date[] = [];
    let day = start;
    while (isBefore(day, addDays(end, 1))) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [displayMonth]);

  const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
          {label}
          {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <div className="relative">
          <Input
            id={inputId}
            name={name}
            type="text"
            inputMode="numeric"
            placeholder={placeholder}
            value={inputValue}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            required={required}
            aria-invalid={visibleError ? 'true' : 'false'}
            className={cn('pr-10', className, !inputValue && 'placeholder:text-neutral-400')}
            disabled={disabled}
            error={visibleError}
            helperText={helperText}
          />
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 text-neutral-500"
              aria-label="Open calendar"
              disabled={disabled}
            >
              <Calendar className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
        </div>
        <PopoverContent className="w-auto p-2" sideOffset={5}>
          <div className="flex items-center justify-between mb-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDisplayMonth(subMonths(displayMonth, 1))}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="font-medium text-sm">{monthName}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDisplayMonth(addMonths(displayMonth, 1))}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 mb-2">
            {weekDays.map((day) => (
              <div key={day} className="text-center text-xs font-medium text-neutral-500 dark:text-neutral-400 py-1">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {daysInMonth.map((day) => {
              const isCurrentMonth = isSameMonth(day, displayMonth);
              const isSelected = value && isSameDay(day, value);
              const isToday = isSameDay(day, new Date());
              const isDisabled = 
                disabled || 
                (minDate && isBefore(day, startOfDay(minDate))) ||
                (maxDate && isAfter(day, endOfDay(maxDate)));

              return (
                <Button
                  key={day.toISOString()}
                  type="button"
                  variant={isSelected ? 'default' : 'ghost'}
                  size="icon"
                  className={cn(
                    'h-8 w-8 rounded-full text-sm',
                    !isCurrentMonth && 'text-neutral-400',
                    isToday && !isSelected && 'font-bold text-primary-600 dark:text-primary-400',
                    isDisabled && 'opacity-50 cursor-not-allowed'
                  )}
                  onClick={() => handleDayClick(day)}
                  disabled={isDisabled}
                  aria-label={format(day, 'MMMM d, yyyy')}
                  aria-selected={isSelected}
                  aria-current={isToday ? 'date' : undefined}
                >
                  {format(day, 'd')}
                </Button>
              );
            })}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-neutral-200 dark:border-neutral-700">
            <Button variant="ghost" size="sm" onClick={handleTodayClick} disabled={disabled}>
              Today
            </Button>
            <Button variant="ghost" size="sm" onClick={handleClear} disabled={disabled || !value}>
              Clear
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

DatePicker.displayName = 'DatePicker';

interface DatePickerInputProps extends Omit<DatePickerProps, 'value' | 'onChange'> {
  value?: string | null;
  onChange?: (value: string) => void;
}

export function DatePickerInput({ value, onChange, minDate, maxDate, ...props }: DatePickerInputProps) {
  return (
    <Input
      {...props}
      type="date"
      value={value || ''}
      min={minDate ? format(minDate, 'yyyy-MM-dd') : undefined}
      max={maxDate ? format(maxDate, 'yyyy-MM-dd') : undefined}
      onChange={(event) => onChange?.(event.currentTarget.value)}
    />
  );
}

DatePickerInput.displayName = 'DatePickerInput';