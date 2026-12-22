import * as React from 'react';
import { X, Filter, ChevronDown } from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from './popover';
import { Button } from './button';
import { Input } from './input';
import { DatePickerInput } from './date-picker';
import { SelectField } from './select';
import { Checkbox } from './checkbox';
import { Badge } from './badge';
import { cn } from '../../lib/utils';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterConfig {
  key: string;
  label: string;
  type: 'select' | 'multiSelect' | 'dateRange' | 'text';
  options?: FilterOption[];
  placeholder?: string;
}

interface FilterPopoverProps {
  filters: Record<string, any>;
  onFiltersChange: (filters: Record<string, any>) => void;
  configs: FilterConfig[];
  trigger?: React.ReactNode;
  className?: string;
}

export function FilterPopover({ 
  filters, 
  onFiltersChange, 
  configs, 
  trigger,
  className 
}: FilterPopoverProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [localFilters, setLocalFilters] = React.useState(filters);

  React.useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleFilterChange = (key: string, value: any) => {
    const newFilters = { ...localFilters };
    if (value === '' || value === false || (Array.isArray(value) && value.length === 0)) {
      delete newFilters[key];
    } else {
      newFilters[key] = value;
    }
    setLocalFilters(newFilters);
  };

  const handleApply = () => {
    onFiltersChange(localFilters);
    setIsOpen(false);
  };

  const handleClear = (key: string) => {
    const newFilters = { ...localFilters };
    delete newFilters[key];
    setLocalFilters(newFilters);
  };

  const handleClearAll = () => {
    setLocalFilters({});
  };

  const activeFilterCount = Object.keys(localFilters).length;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        {trigger || (
          <Button variant="outline" className={cn('gap-2', className)}>
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17a1 1 0 01-1 1H6a1 1 0 01-1-1v-4.293a1 1 0 00-.293-.707L3 8.293V4z" />
            </svg>
            <span>Filters</span>
            {Object.keys(filters).length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-[10px] font-medium text-white">
                {Object.keys(filters).length}
              </span>
            )}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-h-[70vh] overflow-y-auto" sideOffset={8}>
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Filters</h3>
            {Object.keys(localFilters).length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => { setLocalFilters({}); onFiltersChange({}); }}>
                Clear all
              </Button>
            )}
          </div>

          <div className="space-y-4">
            {configs.map((config) => {
              const value = localFilters[config.key];
              const isActive = config.key in localFilters;

              return (
                <div key={config.key} className="space-y-2">
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                    {config.label}
                  </label>
                  {config.type === 'select' && (
                    <SelectField
                      placeholder={config.placeholder || `Select ${config.label}`}
                      options={config.options || []}
                      value={value || ''}
                      onChange={(e) => handleFilterChange(config.key, e.target.value)}
                    />
                  )}
                  {config.type === 'multiSelect' && (
                    <div className="space-y-1">
                      {config.options?.map((option) => (
                        <label key={option.value} className="flex items-center gap-2 cursor-pointer">
                          <Checkbox
                            checked={(value as string[] || []).includes(option.value)}
                            onCheckedChange={(checked) => {
                              const current = (value as string[] || []);
                              if (checked) {
                                handleFilterChange(config.key, [...current, option.value]);
                              } else {
                                handleFilterChange(config.key, current.filter((v: string) => v !== option.value));
                              }
                            }}
                          />
                          <span className="text-sm">{option.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {config.type === 'dateRange' && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <DatePickerInput
                        placeholder="From"
                        value={value?.from || ''}
                        onChange={(from) => {
                          const nextValue = { ...value, from };
                          handleFilterChange(config.key, nextValue.from || nextValue.to ? nextValue : '');
                        }}
                      />
                      <DatePickerInput
                        placeholder="To"
                        value={value?.to || ''}
                        onChange={(to) => {
                          const nextValue = { ...value, to };
                          handleFilterChange(config.key, nextValue.from || nextValue.to ? nextValue : '');
                        }}
                      />
                    </div>
                  )}
                  {config.type === 'text' && (
                    <Input
                      placeholder={config.placeholder || `Search ${config.label}...`}
                      value={value || ''}
                      onChange={(e) => handleFilterChange(config.key, e.target.value)}
                    />
                  )}
                  {isActive && (
                    <div className="flex flex-wrap gap-1">
                      {config.type === 'multiSelect' && Array.isArray(value) && value.map((v: string) => (
                        <Badge key={v} variant="outline" className="gap-1" onClick={() => {
                          const current = (localFilters[config.key] as string[] || []);
                          handleFilterChange(config.key, current.filter((x: string) => x !== v));
                        }}>
                          {config.options?.find(o => o.value === v)?.label || v}
                          <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </Badge>
                      ))}
                      {config.type === 'select' && value && (
                        <Badge variant="outline" className="gap-1" onClick={() => handleFilterChange(config.key, '')}>
                          {config.options?.find(o => o.value === value)?.label || value}
                          <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </Badge>
                      )}
                      {config.type === 'dateRange' && value && (
                        <Badge variant="outline" className="gap-1" onClick={() => handleFilterChange(config.key, {})}>
                          {value.from || 'Any'} - {value.to || 'Any'}
                          <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </Badge>
                      )}
                      {config.type === 'text' && value && (
                        <Badge variant="outline" className="gap-1" onClick={() => handleFilterChange(config.key, '')}>
                          {value}
                          <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
            <Button onClick={handleApply}>Apply Filters</Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

FilterPopover.displayName = 'FilterPopover';