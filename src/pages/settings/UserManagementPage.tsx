// User Management Page

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit, User, MoreHorizontal, UserCheck, UserX, Eye, EyeOff } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { SelectField } from '../../components/ui/select';
import { Badge } from '../../components/ui/badge';
import { Checkbox } from '../../components/ui/checkbox';
import { Label } from '../../components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '../../components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { userService } from '../../services/api';
import { serverApi } from '../../services/serverApi';
import { toast } from '../../hooks/use-toast';
import { ROLE_METADATA } from '../../constants';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { User as UserRecord } from '../../types';

const userSchema = z.object({
  email: z.string().email('Invalid email'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['admin', 'doctor', 'healthcare_worker', 'lab_staff', 'patient']),
  facilityId: z.string().optional(),
  licenseNumber: z.string().optional(),
  ptrNumber: z.string().optional(),
  patientId: z.string().optional(),
  password: z.string()
    .min(12, 'Password must be at least 12 characters.')
    .max(128, 'Password must not exceed 128 characters.')
    .regex(/[a-z]/, 'Include a lowercase letter.')
    .regex(/[A-Z]/, 'Include an uppercase letter.')
    .regex(/[0-9]/, 'Include a number.')
    .regex(/[^A-Za-z0-9]/, 'Include a symbol.')
    .optional()
    .or(z.literal('')),
  isActive: z.boolean(),
}).superRefine((value, context) => {
  if (value.role === 'patient' && !value.patientId) {
    context.addIssue({ code: 'custom', message: 'Select the patient record to link.', path: ['patientId'] });
  }
});

type UserFormData = z.infer<typeof userSchema>;

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Administrator' },
  { value: 'doctor', label: 'Doctor on Duty' },
  { value: 'healthcare_worker', label: 'Healthcare Worker' },
  { value: 'lab_staff', label: 'Laboratory Staff' },
  { value: 'patient', label: 'Patient' },
] as const;

export function UserManagementPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const queryClient = useQueryClient();
  
  const { data, isLoading } = useQuery({
    queryKey: ['users', 'list', search, page],
    queryFn: () => userService.getAll({ search, page, pageSize: 10 }),
  });
  
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      email: '',
      name: '',
      role: 'healthcare_worker',
      facilityId: '',
      licenseNumber: '',
      ptrNumber: '',
      patientId: '',
      password: '',
      isActive: true,
    },
  });

  const patientRoleSelected = watch('role') === 'patient';
  const { data: patientOptionsResponse } = useQuery({
    queryKey: ['users', 'patient-options'],
    queryFn: () => serverApi.request<{
      data: Array<{ id: string; patientNumber: string; firstName: string; surname: string; linkedUserId: string | null }>;
    }>('/patients'),
    enabled: isDialogOpen && patientRoleSelected,
  });
  const patientOptions = (patientOptionsResponse?.data ?? [])
    .filter((patient) => !patient.linkedUserId || patient.id === editingUser?.patientId)
    .map((patient) => ({
      value: patient.id,
      label: `${patient.patientNumber} — ${patient.firstName} ${patient.surname}`,
    }));
  
  const createMutation = useMutation({
    mutationFn: (data: UserFormData & { password: string }) => userService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsDialogOpen(false);
      reset();
      toast({ title: 'User created successfully' });
    },
    onError: (error) => toast({
      title: 'Failed to create user',
      description: error instanceof Error ? error.message : 'Please try again.',
      variant: 'destructive',
    }),
  });
  
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: {
      id: string;
      data: Omit<Partial<UserFormData>, 'facilityId' | 'licenseNumber' | 'ptrNumber' | 'patientId'> & {
        facilityId?: string | null;
        licenseNumber?: string | null;
        ptrNumber?: string | null;
        patientId?: string | null;
      };
    }) => userService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsDialogOpen(false);
      setEditingUser(null);
      reset();
      toast({ title: 'User updated successfully' });
    },
    onError: (error) => toast({
      title: 'Failed to update user',
      description: error instanceof Error ? error.message : 'Please try again.',
      variant: 'destructive',
    }),
  });
  
  const deleteMutation = useMutation({
    mutationFn: (id: string) => userService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User deactivated successfully' });
    },
    onError: (error) => toast({
      title: 'Failed to deactivate user',
      description: error instanceof Error ? error.message : 'Please try again.',
      variant: 'destructive',
    }),
  });
  
  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => userService.update(id, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
    onError: (error) => toast({
      title: 'Unable to update account status',
      description: error instanceof Error ? error.message : 'Please try again.',
      variant: 'destructive',
    }),
  });
  
  const users = data?.data || [];
  const totalPages = data?.totalPages || 1;
  const total = data?.total || 0;
  
  const openCreateDialog = () => {
    setEditingUser(null);
    setShowPassword(false);
    reset({
      email: '',
      name: '',
      role: 'healthcare_worker',
      facilityId: '',
      licenseNumber: '',
      ptrNumber: '',
      patientId: '',
      password: '',
      isActive: true,
    });
    setIsDialogOpen(true);
  };
  
  const openEditDialog = (user: UserRecord) => {
    setEditingUser(user);
    setShowPassword(false);
    reset({
      email: user.email,
      name: user.name,
      role: user.role,
      facilityId: user.facilityId || '',
      licenseNumber: user.licenseNumber || '',
      ptrNumber: user.ptrNumber || '',
      patientId: user.patientId || '',
      password: '',
      isActive: user.isActive,
    });
    setIsDialogOpen(true);
  };
  
  const onSubmit = (data: UserFormData) => {
    const submitData = {
      ...data,
      facilityId: data.facilityId?.trim() || undefined,
      licenseNumber: data.licenseNumber?.trim() || undefined,
      ptrNumber: data.ptrNumber?.trim() || undefined,
      patientId: data.patientId || undefined,
    };
    if (!submitData.password) {
      delete submitData.password;
    }
    
    if (editingUser) {
      updateMutation.mutate({
        id: editingUser.id,
        data: {
          ...submitData,
          facilityId: data.facilityId?.trim() || null,
          licenseNumber: data.licenseNumber?.trim() || null,
          ptrNumber: data.ptrNumber?.trim() || null,
          patientId: data.role === 'patient' ? data.patientId || null : null,
        },
      });
    } else {
      if (!submitData.password) {
        toast({ title: 'Temporary password is required', variant: 'destructive' });
        return;
      }
      createMutation.mutate({ ...submitData, password: submitData.password });
    }
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="text-muted-foreground">Manage system users and roles</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add User
        </Button>
      </div>
      
      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Users Table */}
      <Card>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No users found</p>
              <Button onClick={openCreateDialog} className="mt-4">Add First User</Button>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Login</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                              <User className="h-4 w-4 text-primary-600" />
                            </div>
                            <div>
                              <p className="font-medium">{user.name}</p>
                              <p className="text-sm text-muted-foreground">{user.id.slice(0, 8)}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={ROLE_METADATA[user.role]?.color}>
                            {ROLE_METADATA[user.role]?.icon} {ROLE_METADATA[user.role]?.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.isActive ? 'success' : 'outline'}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'Never'}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEditDialog(user)}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              {user.isActive ? (
                                <DropdownMenuItem className="text-destructive" onClick={() => {
                                  if (confirm(`Deactivate user ${user.name}?`)) deleteMutation.mutate(user.id);
                                }}>
                                  <UserX className="mr-2 h-4 w-4" />
                                  Deactivate
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem onClick={() => toggleActiveMutation.mutate({ id: user.id, isActive: true })}>
                                  <UserCheck className="mr-2 h-4 w-4" />
                                  Activate
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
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
                    Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, total)} of {total} users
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
      
      {/* Add/Edit User Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle>
            <DialogDescription>
              {editingUser ? 'Update user information and role' : 'Create a new user account'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email *"
              type="email"
              {...register('email')}
              error={errors.email?.message}
              disabled={!!editingUser}
            />
            <Input
              label="Full Name *"
              {...register('name')}
              error={errors.name?.message}
            />
            <SelectField
              label="Role *"
              options={ROLE_OPTIONS}
              value={watch('role')}
              {...register('role')}
              error={errors.role?.message}
            />
            {(watch('role') === 'doctor' || editingUser?.role === 'doctor') && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="License Number" {...register('licenseNumber')} placeholder="MD-12345" />
                <Input label="PTR Number" {...register('ptrNumber')} placeholder="PTR-2024-001" />
              </div>
            )}
            {patientRoleSelected && (
              <SelectField
                label="Linked patient record *"
                placeholder="Select a patient"
                options={patientOptions}
                {...register('patientId')}
                error={errors.patientId?.message}
              />
            )}
            <Input label="Facility ID" {...register('facilityId')} placeholder="Optional" />
            <div className="relative">
              <Input
                label={editingUser ? 'New Password (leave blank to keep current)' : 'Password *'}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                helperText="Use at least 12 characters with uppercase and lowercase letters, a number, and a symbol."
                className="pr-10"
                {...register('password')}
                error={errors.password?.message}
              />
              <button
                type="button"
                className="absolute right-3 top-9 rounded p-1 text-neutral-600 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-neutral-300 dark:hover:text-white"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                checked={watch('isActive')}
                onCheckedChange={(checked) => setValue('isActive', checked === true)}
              />
              <Label className="text-neutral-800 dark:text-neutral-200">Active</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                loading={createMutation.isPending || updateMutation.isPending}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {editingUser ? 'Update' : 'Create'} User
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}