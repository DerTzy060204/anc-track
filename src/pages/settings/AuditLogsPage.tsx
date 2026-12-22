// Audit Logs Page

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Filter, Download, User, FileText } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { DatePickerInput } from '../../components/ui/date-picker';
import { SelectField } from '../../components/ui/select';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { auditService } from '../../services/api';
import { formatShortDate } from '../../lib/utils';
import { cn } from '../../lib/utils';

export function AuditLogsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    userId: '',
    resourceType: '',
    action: '',
    dateFrom: '',
    dateTo: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  
  const { data, isLoading } = useQuery({
    queryKey: ['audit', 'logs', search, page, filters],
    queryFn: () => auditService.getAll({ 
      search, 
      page, 
      pageSize: 50, 
      filters 
    }),
  });
  
  const logs = data?.data || [];
  const totalPages = data?.totalPages || 1;
  const total = data?.total || 0;
  
  const actionColors: Record<string, 'success' | 'info' | 'warning' | 'destructive' | 'outline'> = {
    create: 'success',
    read: 'info',
    view: 'info',
    login: 'info',
    logout: 'outline',
    update: 'warning',
    delete: 'destructive',
    deactivate: 'destructive',
    print: 'outline',
    export: 'outline',
  };
  
  const handleExport = async () => {
    const exportData = await auditService.exportLogs(filters);
    const csv = convertToCSV(exportData);
    downloadCSV(csv, `audit-logs-${new Date().toISOString().split('T')[0]}.csv`);
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Audit Logs</h1>
          <p className="text-muted-foreground">System activity and data access logs</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="mr-2 h-4 w-4" />
            Filters
          </Button>
        </div>
      </div>
      
      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            
            {showFilters && (
              <div className="flex flex-wrap gap-4">
                <Input
                  placeholder="User ID"
                  value={filters.userId}
                  onChange={(e) => setFilters(f => ({ ...f, userId: e.target.value }))}
                  className="w-48"
                />
                <SelectField
                  placeholder="Resource Type"
                  options={[
                    { value: '', label: 'All Resources' },
                    { value: 'patient', label: 'Patient' },
                    { value: 'visit', label: 'Visit' },
                    { value: 'lab', label: 'Lab' },
                    { value: 'birth_plan', label: 'Birth Plan' },
                    { value: 'user', label: 'User' },
                    { value: 'auth', label: 'Authentication' },
                  ]}
                  value={filters.resourceType}
                  onChange={(e) => setFilters(f => ({ ...f, resourceType: e.target.value }))}
                />
                <SelectField
                  placeholder="Action"
                  options={[
                    { value: '', label: 'All Actions' },
                    { value: 'create', label: 'Create' },
                    { value: 'read', label: 'Read/View' },
                    { value: 'update', label: 'Update' },
                    { value: 'delete', label: 'Delete' },
                    { value: 'print', label: 'Print' },
                    { value: 'export', label: 'Export' },
                  ]}
                  value={filters.action}
                  onChange={(e) => setFilters(f => ({ ...f, action: e.target.value }))}
                />
                <DatePickerInput
                  placeholder="Date From"
                  value={filters.dateFrom}
                  onChange={(dateFrom) => setFilters(f => ({ ...f, dateFrom }))}
                  className="w-40"
                />
                <DatePickerInput
                  placeholder="Date To"
                  value={filters.dateTo}
                  onChange={(dateTo) => setFilters(f => ({ ...f, dateTo }))}
                  className="w-40"
                />
                <Button variant="outline" onClick={() => setFilters({
                  userId: '',
                  resourceType: '',
                  action: '',
                  dateFrom: '',
                  dateTo: '',
                })}>
                  Clear
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Logs Table */}
      <Card>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No audit logs found</p>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-36">Timestamp</TableHead>
                      <TableHead className="w-32">User</TableHead>
                      <TableHead className="w-24">Role</TableHead>
                      <TableHead className="w-20">Action</TableHead>
                      <TableHead className="w-24">Resource</TableHead>
                      <TableHead>Resource ID</TableHead>
                      <TableHead>Field</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-sm whitespace-nowrap">
                          {formatShortDate(log.timestamp)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <User className="h-3 w-3 text-muted-foreground" />
                            <span>{log.userName}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn(
                            log.userRole === 'admin' && 'bg-purple-100 text-purple-800',
                            log.userRole === 'doctor' && 'bg-blue-100 text-blue-800',
                            log.userRole === 'healthcare_worker' && 'bg-green-100 text-green-800',
                            log.userRole === 'lab_staff' && 'bg-orange-100 text-orange-800',
                            log.userRole === 'patient' && 'bg-pink-100 text-pink-800',
                          )}>
                            {log.userRole.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={actionColors[log.action] || 'outline'}>
                            {log.action.charAt(0).toUpperCase() + log.action.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>{log.resourceType.replace('_', ' ')}</TableCell>
                        <TableCell className="font-mono text-sm">{log.resourceId ? `${log.resourceId.slice(0, 12)}...` : '-'}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{log.fieldName || '-'}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                          {log.oldValue && log.newValue ? 
                            `${JSON.stringify(log.oldValue).slice(0, 30)} → ${JSON.stringify(log.newValue).slice(0, 30)}` :
                            log.newValue ? 
                            `New: ${JSON.stringify(log.newValue).slice(0, 50)}` :
                            log.oldValue ?
                            `Old: ${JSON.stringify(log.oldValue).slice(0, 50)}` :
                            '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Showing {(page - 1) * 50 + 1} to {Math.min(page * 50, total)} of {total} logs
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                      Previous
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function convertToCSV(data: any[]): string {
  if (data.length === 0) return '';
  const headers = Object.keys(data[0]);
  const rows = data.map(row => 
    headers.map(header => {
      const value = row[header];
      if (typeof value === 'object' && value !== null) {
        return JSON.stringify(value);
      }
      return String(value).replace(/"/g, '""');
    }).map(v => `"${v}"`).join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

function downloadCSV(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
}