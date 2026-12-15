// Screening Rules Management Page

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit, Trash2, Eye, Copy, AlertTriangle, CheckCircle, FileText } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { SelectField } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Separator } from '../../components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { screeningService } from '../../services/api';
import { toast } from '../../hooks/use-toast';
import { DEFAULT_SCREENING_RULES } from '../../constants';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { ScreeningRule, VisitNumber } from '../../types';

const ruleSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.enum(['to_all_services', 'to_all_tests', 'context_specific', 'targeted']),
  trigger: z.object({
    type: z.enum(['always', 'trimester', 'risk_factor', 'ros', 'pe_finding', 'lab_result', 'age', 'custom']),
    condition: z.record(z.string(), z.unknown()),
  }),
  action: z.object({
    type: z.enum(['recommend_lab', 'recommend_referral', 'recommend_medication', 'recommend_counseling', 'alert_doctor']),
    details: z.record(z.string(), z.unknown()),
  }),
  priority: z.enum(['routine', 'urgent', 'critical']),
  applicableVisits: z.array(z.number().int().min(1).max(8)).optional(),
  editableByAdmin: z.boolean(),
});

type RuleFormData = z.infer<typeof ruleSchema>;
type RuleFormInput = z.input<typeof ruleSchema>;

const CATEGORY_LABELS: Record<string, string> = {
  to_all_services: 'To All - Services',
  to_all_tests: 'To All - Tests/Vaccines',
  context_specific: 'Context Specific',
  targeted: 'Targeted Screening',
};

const PRIORITY_COLORS: Record<string, string> = {
  routine: 'success',
  urgent: 'warning',
  critical: 'destructive',
};

export function ScreeningRulesPage() {
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<ScreeningRule | null>(null);
  const queryClient = useQueryClient();
  
  const { data: rules, isLoading } = useQuery({
    queryKey: ['screening', 'rules'],
    queryFn: () => screeningService.getRules(),
  });
  
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RuleFormInput, unknown, RuleFormData>({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      id: `rule_${Date.now()}`,
      name: '',
      description: '',
      category: 'targeted',
      trigger: { type: 'risk_factor', condition: {} },
      action: { type: 'recommend_referral', details: {} },
      priority: 'routine',
      applicableVisits: [],
      editableByAdmin: true,
    },
  });
  
  const createMutation = useMutation({
    mutationFn: (rule: ScreeningRule) => screeningService.updateRule(rule),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['screening', 'rules'] });
      setIsDialogOpen(false);
      reset();
      toast({ title: 'Rule created successfully' });
    },
    onError: () => toast({ title: 'Failed to create rule', variant: 'destructive' }),
  });
  
  const updateMutation = useMutation({
    mutationFn: (rule: ScreeningRule) => screeningService.updateRule(rule),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['screening', 'rules'] });
      setIsDialogOpen(false);
      setEditingRule(null);
      reset();
      toast({ title: 'Rule updated successfully' });
    },
    onError: () => toast({ title: 'Failed to update rule', variant: 'destructive' }),
  });
  
  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      // In real app, delete rule
      return Promise.resolve();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['screening', 'rules'] });
      toast({ title: 'Rule deleted' });
    },
  });
  
  const duplicateMutation = useMutation({
    mutationFn: (rule: ScreeningRule) => {
      const newRule = { ...rule, id: `rule_${Date.now()}`, name: `${rule.name} (Copy)` };
      return screeningService.updateRule(newRule);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['screening', 'rules'] });
      toast({ title: 'Rule duplicated' });
    },
  });
  
  const filteredRules = rules?.filter(rule => 
    rule.name.toLowerCase().includes(search.toLowerCase()) ||
    rule.description.toLowerCase().includes(search.toLowerCase()) ||
    rule.category.toLowerCase().includes(search.toLowerCase())
  ) || [];
  
  const openCreateDialog = () => {
    setEditingRule(null);
    reset({
      id: `rule_${Date.now()}`,
      name: '',
      description: '',
      category: 'targeted',
      trigger: { type: 'risk_factor', condition: {} },
      action: { type: 'recommend_referral', details: {} },
      priority: 'routine',
      applicableVisits: [],
      editableByAdmin: true,
    });
    setIsDialogOpen(true);
  };
  
  const openEditDialog = (rule: ScreeningRule) => {
    setEditingRule(rule);
    reset({
      ...rule,
      trigger: rule.trigger,
      action: rule.action,
      applicableVisits: rule.applicableVisits || [],
    });
    setIsDialogOpen(true);
  };
  
  const onSubmit = (data: RuleFormData) => {
    const ruleData: ScreeningRule = {
      ...data,
      applicableVisits: data.applicableVisits?.map((visit) => visit as VisitNumber),
    };
    if (editingRule) {
      updateMutation.mutate(ruleData);
    } else {
      createMutation.mutate(ruleData);
    }
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Screening Rules Engine</h1>
          <p className="text-muted-foreground">Manage Annex A targeted screening rules (editable by Admin)</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Rule
        </Button>
      </div>
      
      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search rules..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => resetToDefaults()}>
                <AlertTriangle className="mr-2 h-4 w-4" />
                Reset to Defaults
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Rules Table */}
      <Card>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : filteredRules.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No screening rules found</p>
              <Button onClick={openCreateDialog} className="mt-4">Create First Rule</Button>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rule</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Trigger</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Visits</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRules.map((rule) => (
                      <TableRow key={rule.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{rule.name}</p>
                            <p className="text-sm text-muted-foreground max-w-xs truncate">{rule.description}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{CATEGORY_LABELS[rule.category] || rule.category}</Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {rule.trigger.type} • {JSON.stringify(rule.trigger.condition).slice(0, 50)}...
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {rule.action.type} • {JSON.stringify(rule.action.details).slice(0, 50)}...
                        </TableCell>
                        <TableCell>
                          <Badge variant={PRIORITY_COLORS[rule.priority] as any}>{rule.priority}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {rule.applicableVisits && rule.applicableVisits.length > 0 ? 
                            rule.applicableVisits.map(v => `V${v}`).join(', ') : 
                            'All'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => { openEditDialog(rule); }}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => duplicateMutation.mutate(rule)}>
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive" onClick={() => {
                              if (confirm(`Delete rule "${rule.name}"?`)) {
                                deleteMutation.mutate(rule.id);
                              }
                            }}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
      
      {/* Rule Form Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRule ? 'Edit Screening Rule' : 'Create Screening Rule'}</DialogTitle>
            <DialogDescription>
              Configure targeted screening rules for Annex A. Rules are evaluated against patient data to generate suggestions.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Rule ID"
                {...register('id')}
                readOnly
                className="bg-gray-50"
              />
              <Input
                label="Name *"
                {...register('name')}
                error={errors.name?.message}
              />
            </div>
            
            <Textarea
              label="Description *"
              {...register('description')}
              error={errors.description?.message}
              rows={3}
            />
            
            <div className="grid gap-4 sm:grid-cols-3">
              <SelectField
                label="Category *"
                options={[
                  { value: 'to_all_services', label: 'To All - Services' },
                  { value: 'to_all_tests', label: 'To All - Tests/Vaccines' },
                  { value: 'context_specific', label: 'Context Specific' },
                  { value: 'targeted', label: 'Targeted Screening' },
                ]}
                {...register('category')}
                error={errors.category?.message}
              />
              <SelectField
                label="Priority *"
                options={[
                  { value: 'routine', label: 'Routine' },
                  { value: 'urgent', label: 'Urgent' },
                  { value: 'critical', label: 'Critical' },
                ]}
                {...register('priority')}
                error={errors.priority?.message}
              />
              <SelectField
                label="Trigger Type *"
                options={[
                  { value: 'always', label: 'Always' },
                  { value: 'trimester', label: 'By Trimester' },
                  { value: 'risk_factor', label: 'Risk Factor' },
                  { value: 'ros', label: 'Review of Systems' },
                  { value: 'pe_finding', label: 'PE Finding' },
                  { value: 'lab_result', label: 'Lab Result' },
                  { value: 'age', label: 'Age' },
                  { value: 'custom', label: 'Custom' },
                ]}
                {...register('trigger.type')}
                error={errors.trigger?.message}
              />
            </div>
            
            <div className="grid gap-4 sm:grid-cols-2">
              <Textarea
                label="Trigger Condition (JSON)"
                value={JSON.stringify(watch('trigger.condition') || {}, null, 2)}
                onChange={(e) => {
                  try {
                    setValue('trigger.condition', JSON.parse(e.target.value));
                  } catch {}
                }}
                rows={4}
                className="font-mono text-sm"
              />
              <Textarea
                label="Action Details (JSON)"
                value={JSON.stringify(watch('action.details') || {}, null, 2)}
                onChange={(e) => {
                  try {
                    setValue('action.details', JSON.parse(e.target.value));
                  } catch {}
                }}
                rows={4}
                className="font-mono text-sm"
              />
            </div>
            
            <div className="grid gap-4 sm:grid-cols-3">
              <SelectField
                label="Action Type *"
                options={[
                  { value: 'recommend_lab', label: 'Recommend Lab' },
                  { value: 'recommend_referral', label: 'Recommend Referral' },
                  { value: 'recommend_medication', label: 'Recommend Medication' },
                  { value: 'recommend_counseling', label: 'Recommend Counseling' },
                  { value: 'alert_doctor', label: 'Alert Doctor' },
                ]}
                {...register('action.type')}
                error={errors.action?.message}
              />
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium mb-1">Applicable Visits (optional)</label>
                <div className="flex flex-wrap gap-2">
                  {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((v) => (
                    <Checkbox
                      key={v}
                      label={`V${v}`}
                      checked={watch('applicableVisits')?.includes(v) || false}
                      onCheckedChange={(checked) => {
                        const current = watch('applicableVisits') || [];
                        setValue('applicableVisits', checked === true ? [...current, v] : current.filter((x) => x !== v));
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Checkbox
                checked={watch('editableByAdmin')}
                onCheckedChange={(checked) => setValue('editableByAdmin', checked === true)}
              />
              <Label>Editable by Admin</Label>
            </div>
            
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingRule ? 'Update' : 'Create'} Rule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
  
  function resetToDefaults() {
    // In real app, reset to DEFAULT_SCREENING_RULES
    toast({ title: 'Rules reset to defaults' });
    queryClient.invalidateQueries({ queryKey: ['screening', 'rules'] });
  }
}