// Patients List Page

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreHorizontal, 
  Edit, 
  Eye, 
  Trash2, 
  Calendar, 
  X,
  Printer,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '../../components/ui/dropdown-menu';
import { patientService, visitService } from '../../services/api';
import { formatDate, formatShortDate, getFullName, getVisitStatus } from '../../lib/utils';
import { ROUTES } from '../../constants';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from '../../hooks/use-toast';
import type { Patient } from '../../types';
import { RiskBadge } from '../../components/ui/risk-badge';
import { NextVisitChip } from '../../components/ui/next-visit-chip';
import { DataTable, Column } from '../../components/ui/data-table';
import { FilterPopover } from '../../components/ui/filter-popover';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';

export function PatientsListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState<string>('patientNumber');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const queryClient = useQueryClient();
  const { isRole } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['patients', 'list', search, page, pageSize, sortBy, sortOrder, filters],
    queryFn: () => patientService.getAll({ search, page, pageSize, sortBy, sortOrder, filters }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => patientService.delete(id, 'current-user'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      toast({ title: 'Patient deleted successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to delete patient', variant: 'destructive' });
    },
  });

  const patients = data?.data || [];
  const totalPages = data?.totalPages || 1;
  const total = data?.total || 0;

  const getPatientRiskBadge = (patient: Patient) => {
    if (patient.info.age >= 35 || patient.info.age <= 19) {
      return <RiskBadge level="high" />;
    }
    return <RiskBadge level="low" />;
  };

  const getNextVisit = (patient: Patient) => {
    const completedVisits = 0;
    const nextVisitNumber = Math.min(completedVisits + 1, 8);
    const targets = {
      1: { min: 0, max: 12 },
      2: { min: 18, max: 22 },
      3: { min: 24, max: 28 },
      4: { min: 28, max: 32 },
      5: { min: 32, max: 36 },
      6: { min: 34, max: 38 },
      7: { min: 36, max: 40 },
      8: { min: 38, max: 42 },
    };
    return { number: nextVisitNumber, ...targets[nextVisitNumber as keyof typeof targets] };
  };

  const getVisitStatus = (patient: Patient) => {
    return 'upcoming';
  };

  const columns: Column<Patient>[] = [
    {
      key: 'patient',
      header: 'Patient',
      accessor: (patient) => (
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
              <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                {getFullName(patient.info).split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
              </span>
            </div>
            <div>
              <p className="font-medium">{getFullName(patient.info)}</p>
              <p className="text-sm text-muted-foreground">{patient.patientNumber}</p>
            </div>
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'age',
      header: 'Age',
      accessor: (patient) => <span>{patient.info.age}</span>,
      sortable: true,
      className: 'hidden md:table-cell',
    },
    {
      key: 'contact',
      header: 'Contact',
      accessor: (patient) => (
        <span className="hidden md:table-cell">{patient.info.contactNumber}</span>
      ),
      sortable: false,
    },
    {
      key: 'risk',
      header: 'Risk',
      accessor: (patient) => getPatientRiskBadge(patient),
      sortable: true,
    },
    {
      key: 'nextVisit',
      header: 'Next Visit',
      accessor: (patient) => {
        const nextVisit = getNextVisit(patient);
        const status = getVisitStatus(patient);
        return (
          <NextVisitChip 
            visitNumber={nextVisit.number} 
            minWeeks={nextVisit.min} 
            maxWeeks={nextVisit.max} 
            status={status as any}
          />
        );
      },
      sortable: false,
    },
    {
      key: 'lastVisit',
      header: 'Last Visit',
      accessor: (patient) => (
        <span className="text-muted-foreground">No visits yet</span>
      ),
      sortable: false,
    },
  ];

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const filterConfigs = [
    { key: 'risk', label: 'Risk Level', type: 'multiSelect' as const, options: [
      { value: 'high', label: 'High Risk' },
      { value: 'low', label: 'Low Risk' },
      { value: 'moderate', label: 'Moderate Risk' },
    ]},
    { key: 'nextVisit', label: 'Next Visit', type: 'select' as const, options: [
      { value: '1', label: 'V1 ≤12 wks' },
      { value: '2', label: 'V2 20 wks' },
      { value: '3', label: 'V3 26 wks' },
      { value: '4', label: 'V4 30 wks' },
      { value: '5', label: 'V5 34 wks' },
      { value: '6', label: 'V6 36 wks' },
      { value: '7', label: 'V7 38 wks' },
      { value: '8', label: 'V8 40 wks' },
    ]},
    { key: 'ageRange', label: 'Age Range', type: 'text' as const, placeholder: 'e.g., 18-35' },
    { key: 'dateRegistered', label: 'Date Registered', type: 'dateRange' as const },
  ];

  const handleDelete = (id: string, name: string) => {
    setPendingDelete({ id, name });
  };

  return (
    <div className="printable-page space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">Patients</h1>
          <p className="text-muted-foreground">Manage patient records and ANC visits</p>
        </div>
        <div className="no-print flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print List
          </Button>
          <Button asChild>
            <Link to={ROUTES.PATIENT_NEW}>
              <Plus className="mr-2 h-4 w-4" />
              Register New Patient
            </Link>
          </Button>
        </div>
      </div>
      
      {/* Search and Filters */}
      <Card className="no-print">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <Input
                placeholder="Search patients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-neutral-400 hover:text-neutral-700"
                  aria-label="Clear patient search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <FilterPopover
              filters={filters}
              onFiltersChange={setFilters}
              configs={[
                { key: 'risk', label: 'Risk Level', type: 'multiSelect', options: [
                  { value: 'high', label: 'High Risk' },
                  { value: 'low', label: 'Low Risk' },
                  { value: 'moderate', label: 'Moderate Risk' },
                ]},
                { key: 'nextVisit', label: 'Next Visit', type: 'select', options: [
                  { value: '1', label: 'V1 ≤12 wks' },
                  { value: '2', label: 'V2 20 wks' },
                  { value: '3', label: 'V3 26 wks' },
                  { value: '4', label: 'V4 30 wks' },
                  { value: '5', label: 'V5 34 wks' },
                  { value: '6', label: 'V6 36 wks' },
                  { value: '7', label: 'V7 38 wks' },
                  { value: '8', label: 'V8 40 wks' },
                ]},
                { key: 'ageRange', label: 'Age Range', type: 'text', placeholder: 'e.g., 18-35' },
                { key: 'dateRegistered', label: 'Date Registered', type: 'dateRange' },
              ]}
              trigger={
                <Button variant="outline">
                  <Filter className="mr-2 h-4 w-4" />
                  Filters
                </Button>
              }
            />
          </div>
        </CardContent>
      </Card>
      
      {/* Patients Table */}
      <DataTable
        columns={[
          {
            key: 'patient',
            header: 'Patient',
            accessor: (patient) => (
              <div>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                    <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                      {getFullName(patient.info).split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{getFullName(patient.info)}</p>
                    <p className="text-sm text-muted-foreground">{patient.patientNumber}</p>
                  </div>
                </div>
              </div>
            ),
            sortable: true,
          },
          {
            key: 'age',
            header: 'Age',
            accessor: (patient) => <span>{patient.info.age}</span>,
            sortable: true,
            className: 'hidden md:table-cell',
          },
          {
            key: 'contact',
            header: 'Contact',
            accessor: (patient) => (
              <span className="hidden md:table-cell">{patient.info.contactNumber}</span>
            ),
            sortable: false,
          },
          {
            key: 'risk',
            header: 'Risk',
            accessor: (patient) => getPatientRiskBadge(patient),
            sortable: true,
          },
          {
            key: 'nextVisit',
            header: 'Next Visit',
            accessor: (patient) => {
              const nextVisit = getNextVisit(patient);
              const status = getVisitStatus(patient);
              return (
                <NextVisitChip 
                  visitNumber={nextVisit.number} 
                  minWeeks={nextVisit.min} 
                  maxWeeks={nextVisit.max} 
                  status={status as any}
                />
              );
            },
            sortable: false,
          },
          {
            key: 'lastVisit',
            header: 'Last Visit',
            accessor: (patient) => (
              <span className="text-muted-foreground">No visits yet</span>
            ),
            sortable: false,
          },
        ]}
        data={patients}
        keyExtractor={(patient) => patient.id}
        isLoading={isLoading}
        emptyMessage="No patients found matching your criteria"
        emptyAction={
          <Button asChild className="mt-4">
            <Link to={ROUTES.PATIENT_NEW}>Register First Patient</Link>
          </Button>
        }
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: setPage,
          onPageSizeChange: setPageSize,
          pageSizeOptions: [10, 25, 50, 100],
        }}
        selectable
        selectedRows={new Set()}
        onSelectionChange={() => {}}
        rowActions={(patient) => (
          <div className="no-print">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`Actions for ${getFullName(patient.info)}`}>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={() => navigate(ROUTES.PATIENT_DETAIL.replace(':id', encodeURIComponent(patient.id)))}
                >
                    <Eye className="mr-2 h-4 w-4" />
                    View Details
                </DropdownMenuItem>
                {(isRole('admin') || isRole('healthcare_worker')) && (
                  <DropdownMenuItem
                    asChild
                  >
                    <Link to={ROUTES.PATIENT_EDIT.replace(':id', patient.id)}>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </Link>
                  </DropdownMenuItem>
                )}
                {(isRole('admin') || isRole('doctor') || isRole('healthcare_worker')) && (
                  <DropdownMenuItem asChild>
                    <Link to={`/patients/${patient.id}/visits/new`}>
                      <Calendar className="mr-2 h-4 w-4" />
                      New Visit
                    </Link>
                  </DropdownMenuItem>
                )}
                {(isRole('admin') || isRole('healthcare_worker')) && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => handleDelete(patient.id, getFullName(patient.info))}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
        className="max-w-full"
      />
      <Dialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete patient record?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The record for {pendingDelete?.name} will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={deleteMutation.isPending}
              onClick={() => {
                if (pendingDelete) {
                  deleteMutation.mutate(pendingDelete.id, {
                    onSuccess: () => setPendingDelete(null),
                  });
                }
              }}
            >
              Delete patient
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}