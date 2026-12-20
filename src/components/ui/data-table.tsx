import * as React from 'react';
import { ChevronUp, ChevronDown, MoreHorizontal, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from './dropdown-menu';
import { Checkbox } from './checkbox';

export interface Column<T> {
  key: string;
  header: string;
  accessor: (item: T) => React.ReactNode;
  sortable?: boolean;
  className?: string;
  width?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  isLoading?: boolean;
  emptyMessage?: string;
  emptyAction?: React.ReactNode;
  onRowClick?: (item: T) => void;
  rowActions?: (item: T) => React.ReactNode;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (pageSize: number) => void;
    pageSizeOptions?: number[];
  };
  selectable?: boolean;
  selectedRows?: Set<string>;
  onSelectionChange?: (selected: Set<string>) => void;
  className?: string;
}

function SortIcon({ order }: { order: 'asc' | 'desc' }) {
  return order === 'asc' ? (
    <ChevronUp className="h-4 w-4" />
  ) : (
    <ChevronDown className="h-4 w-4" />
  );
}

function SortableHeader<T>({ 
  column, 
  sortBy, 
  sortOrder, 
  onSort 
}: { 
  column: Column<any>; 
  sortBy?: string; 
  sortOrder?: 'asc' | 'desc'; 
  onSort?: (key: string) => void;
}) {
  if (!column.sortable || !onSort) {
    return <th className={cn('px-4 py-3 font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider', column.className)}>{column.header}</th>;
  }

  const isActive = sortBy === column.key;
  const order = sortOrder || 'asc';

  return (
    <th className={cn('px-4 py-3 font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/50', column.className)}>
      <button
        onClick={() => onSort(column.key)}
        className="flex items-center gap-1.5 w-full text-left"
        aria-sort={isActive ? (order === 'asc' ? 'ascending' : 'descending') : 'none'}
      >
        {column.header}
        {isActive && <SortIcon order={order} />}
      </button>
    </th>
  );
}

function LoadingSkeleton({ columns }: { columns: Column<any>[] }) {
  return (
    <tbody>
      {[...Array(5)].map((_, i) => (
        <tr key={i}>
          {columns.map((col, j) => (
            <td key={j} className="px-4 py-3">
              <div className="skeleton h-4 w-3/4" />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  emptyMessage = 'No data found',
  emptyAction,
  onRowClick,
  rowActions,
  sortBy,
  sortOrder,
  onSort,
  pagination,
  selectable = false,
  selectedRows = new Set(),
  onSelectionChange,
  className,
}: DataTableProps<T>) {
  const [selectAll, setSelectAll] = React.useState(false);

  React.useEffect(() => {
    setSelectAll(data.length > 0 && data.every(item => selectedRows.has(keyExtractor(item))));
  }, [data, selectedRows, keyExtractor]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const newSelection = new Set(selectedRows);
      data.forEach(item => newSelection.add(keyExtractor(item)));
      onSelectionChange?.(newSelection);
    } else {
      const newSelection = new Set(selectedRows);
      data.forEach(item => newSelection.delete(keyExtractor(item)));
      onSelectionChange?.(newSelection);
    }
  };

  if (isLoading) {
    return (
      <div className={cn('table-container', className)}>
        <table className="table">
          <thead>
            <tr>
              {selectable && <th className="no-print w-12 px-4 py-3"></th>}
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-3">
                  <div className="skeleton h-4 w-3/4" />
                </th>
              ))}
              {rowActions && <th className="no-print w-48 px-4 py-3"></th>}
            </tr>
          </thead>
          <LoadingSkeleton columns={columns} />
        </table>
      </div>
    );
  }

  const handleRowSelect = (item: T, checked: boolean) => {
    const newSelection = new Set(selectedRows);
    const key = keyExtractor(item);
    if (checked) {
      newSelection.add(key);
    } else {
      newSelection.delete(key);
    }
    onSelectionChange?.(newSelection);
  };

  return (
    <div className={cn('table-container', className)}>
      <table className="table">
        <thead>
          <tr>
            {selectable && (
              <th className="no-print w-12 px-4 py-3">
                <Checkbox
                  checked={selectAll}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all rows"
                />
              </th>
            )}
            {columns.map((col) => (
              <SortableHeader
                key={col.key}
                column={col}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={onSort}
              />
            ))}
            {rowActions && <th className="no-print w-48 px-4 py-3 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)} className="px-4 py-12 text-center">
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2H5a2 2 0 01-2-2v-9a2 2 0 012-2h2.586a1 1 0 01.707-.293l3.414-3.414a1 1 0 01.707-.293h3.293a2 2 0 012 2v9a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <p className="empty-state-title">No data found</p>
                  <p className="empty-state-description">{emptyMessage}</p>
                  {emptyAction}
                </div>
              </td>
            </tr>
          ) : (
            data.map((item) => (
              <tr
                key={keyExtractor(item)}
                className={cn(
                  'bg-white transition-colors duration-150',
                  onRowClick && 'cursor-pointer',
                  'hover:bg-neutral-50'
                )}
                onClick={() => onRowClick?.(item)}
              >
                {selectable && (
                  <td className="no-print px-4 py-3">
                    <Checkbox
                      checked={selectedRows.has(keyExtractor(item))}
                      onCheckedChange={(checked) => handleRowSelect(item, checked as boolean)}
                      aria-label={`Select ${keyExtractor(item)}`}
                    />
                  </td>
                )}
                {columns.map((col) => (
                  <td key={col.key} className={cn('px-4 py-3', col.className)}>
                    {col.accessor(item)}
                  </td>
                ))}
                {rowActions && (
                  <td className="no-print px-4 py-3 text-right">
                    {rowActions(item)}
                  </td>
                )}
              </tr>
            )))}
        </tbody>
      </table>
      {pagination && (
        <div className="no-print flex items-center justify-between mt-4 px-4">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Showing {(pagination.page - 1) * pagination.pageSize + 1} to {Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total} results
          </p>
          <div className="flex items-center gap-2">
            {pagination.onPageSizeChange && (
              <select
                value={pagination.pageSize}
                onChange={(e) => pagination.onPageSizeChange?.(Number(e.target.value))}
                className="input input-sm w-auto"
              >
                {pagination.pageSizeOptions?.map((size) => (
                  <option key={size} value={size}>{size} per page</option>
                ))}
              </select>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              disabled={pagination.page * pagination.pageSize >= pagination.total}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

DataTable.displayName = 'DataTable';