import { Fragment, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, CheckCircle, Printer, XCircle } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Checkbox } from '../../components/ui/checkbox';
import { Input } from '../../components/ui/input';
import { SelectField } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Textarea } from '../../components/ui/textarea';
import { ANC_VISIT_CONFIG } from '../../constants';
import { ANNEX_A_PLAN_SECTIONS, ANNEX_A_SCREENING_GROUPS } from '../../constants/annexA';
import { useToast } from '../../hooks/use-toast';
import { patientService, screeningService, visitService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import type { ScreeningRule, ScreeningSuggestion, VisitNumber } from '../../types';

type AnnexATab = 'form' | 'suggestions' | 'all_rules' | 'rules';

const VISITS: VisitNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];

function isVisitNumber(value: number): value is VisitNumber {
  return VISITS.includes(value as VisitNumber);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function AnnexAPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, isRole } = useAuthStore();
  const isAdmin = isRole('admin');
  const [activeTab, setActiveTab] = useState<AnnexATab>('form');
  const [selectedVisit, setSelectedVisit] = useState<VisitNumber | null>(null);
  const [editingRule, setEditingRule] = useState<ScreeningRule | null>(null);

  const patientQuery = useQuery({
    queryKey: ['annex-a', 'patient', patientId],
    queryFn: async () => {
      if (!patientId) throw new Error('Patient ID is missing.');
      const result = await patientService.getById(patientId);
      if (!result.success || !result.data) throw new Error(result.error || 'Patient not found.');
      return result.data;
    },
    enabled: !!patientId,
  });

  const visitsQuery = useQuery({
    queryKey: ['annex-a', 'visits', patientId],
    queryFn: async () => {
      if (!patientId) throw new Error('Patient ID is missing.');
      const result = await visitService.getAll({ patientId });
      if (!result.success) throw new Error(result.error || 'Unable to load ANC visits.');
      return result.data || [];
    },
    enabled: !!patientId,
  });

  const mostRecentVisit = [...(visitsQuery.data || [])].sort((a, b) => b.visitNumber - a.visitNumber)[0];
  const activeVisit = selectedVisit ?? mostRecentVisit?.visitNumber ?? 1;

  const rulesQuery = useQuery({
    queryKey: ['screening', 'rules'],
    queryFn: () => screeningService.getRules(),
  });

  const planQuery = useQuery({
    queryKey: ['annex-a', 'plan', patientId, activeVisit],
    queryFn: () => screeningService.getPlanRecord(patientId || '', activeVisit),
    enabled: !!patientId,
  });

  const suggestionsQuery = useQuery({
    queryKey: ['screening', 'suggestions', patientId, activeVisit],
    queryFn: () => screeningService.evaluateRules(patientId || '', activeVisit),
    enabled: !!patientId && !!patientQuery.data && visitsQuery.data !== undefined,
  });

  const updatePlanMutation = useMutation({
    mutationFn: ({ itemId, completed }: { itemId: string; completed: boolean }) =>
      screeningService.updatePlanItem(patientId || '', activeVisit, itemId, completed, user?.id || ''),
    onSuccess: (record) => {
      queryClient.setQueryData(['annex-a', 'plan', patientId, activeVisit], record);
    },
    onError: (error) => toast({ title: 'Unable to save checklist item', description: errorMessage(error), variant: 'destructive' }),
  });

  const acceptMutation = useMutation({
    mutationFn: async (id: string) => {
      const result = await screeningService.updateSuggestionStatus(id, 'accepted', user?.id || '');
      if (!result.success || !result.data) throw new Error(result.error || 'Unable to accept recommendation.');
      return result.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['screening', 'suggestions', patientId, activeVisit] }),
    onError: (error) => toast({ title: 'Unable to accept recommendation', description: errorMessage(error), variant: 'destructive' }),
  });

  const dismissMutation = useMutation({
    mutationFn: async (id: string) => {
      const result = await screeningService.updateSuggestionStatus(id, 'dismissed', user?.id || '');
      if (!result.success || !result.data) throw new Error(result.error || 'Unable to dismiss recommendation.');
      return result.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['screening', 'suggestions', patientId, activeVisit] }),
    onError: (error) => toast({ title: 'Unable to dismiss recommendation', description: errorMessage(error), variant: 'destructive' }),
  });

  const saveRuleMutation = useMutation({
    mutationFn: async (rule: ScreeningRule) => {
      const result = await screeningService.updateRule(rule);
      if (!result.success || !result.data) throw new Error(result.error || 'Unable to save screening rule.');
      return result.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['screening', 'rules'] });
      await queryClient.invalidateQueries({ queryKey: ['screening', 'suggestions'] });
      setEditingRule(null);
      toast({ title: 'Screening rule saved' });
    },
    onError: (error) => toast({ title: 'Unable to save screening rule', description: errorMessage(error), variant: 'destructive' }),
  });

  const patient = patientQuery.data;
  const rules = rulesQuery.data || [];
  const suggestions = suggestionsQuery.data || [];
  const completedItemIds = planQuery.data?.completedItemIds || [];
  const pendingSuggestions = suggestions.filter((suggestion) => suggestion.status === 'pending');
  const acceptedSuggestions = suggestions.filter((suggestion) => suggestion.status === 'accepted');
  const dismissedSuggestions = suggestions.filter((suggestion) => suggestion.status === 'dismissed');
  const triggeredRuleIds = new Set(suggestions.map((suggestion) => suggestion.ruleId));
  const targetedRules = rules.filter((rule) => rule.category === 'targeted' && rule.planSection === 'targeted');
  const manualReviewCount = rules.filter((rule) =>
    (rule.category === 'targeted' || rule.category === 'context_specific') && rule.trigger.condition.manualReview === true,
  ).length;

  const rulesForSection = (section: string) => rules.filter((rule) => rule.planSection === section);
  const markRule = (rule: ScreeningRule, completed: boolean) => {
    updatePlanMutation.mutate({ itemId: rule.id, completed });
  };

  const renderPlanSection = (section: string) => {
    const sectionInfo = ANNEX_A_PLAN_SECTIONS[section];
    const sectionRules = rulesForSection(section);
    if (!sectionInfo || sectionRules.length === 0) return null;

    return (
      <section key={section} className="rounded-md border bg-white">
        <h3 className="border-b bg-gray-50 px-3 py-2 text-sm font-semibold">{sectionInfo.title}</h3>
        <ul className="space-y-2 p-3">
          {sectionRules.map((rule) => {
            const recommendation = rule.action.details.recommendation;
            const detail = typeof recommendation === 'string' ? recommendation : rule.description;
            const activeForVisit = rule.applicableVisits?.includes(activeVisit);
            return (
              <li key={rule.id} className="flex items-start gap-2 text-sm">
                <Checkbox
                  checked={completedItemIds.includes(rule.id)}
                  disabled={updatePlanMutation.isPending}
                  aria-label={`Mark ${rule.name} provided or requested`}
                  onCheckedChange={(checked) => markRule(rule, checked === true)}
                />
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{rule.name}</span>
                  {detail && <span className="block text-xs text-muted-foreground">{detail}</span>}
                  {activeForVisit && section.includes('trimester') && (
                    <Badge className="mt-1" variant="info">Applies to V{activeVisit}</Badge>
                  )}
                  {triggeredRuleIds.has(rule.id) && (
                    <Badge className="mt-1" variant="warning">Flagged from record</Badge>
                  )}
                  {rule.trigger.condition.manualReview === true && (
                    <Badge className="mt-1" variant="outline">Confirm applicability</Badge>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  if (patientQuery.isLoading || rulesQuery.isLoading || visitsQuery.isLoading) {
    return <div className="p-6 text-sm text-muted-foreground">Loading Annex A...</div>;
  }

  if (patientQuery.isError || rulesQuery.isError || visitsQuery.isError || !patient) {
    const error = patientQuery.error || rulesQuery.error || visitsQuery.error;
    return (
      <div className="p-6">
        <Card>
          <CardHeader>
            <CardTitle>Unable to load Annex A</CardTitle>
            <CardDescription>{error ? errorMessage(error) : 'Patient information is unavailable.'}</CardDescription>
          </CardHeader>
          <CardContent><Button variant="outline" onClick={() => navigate(-1)}>Back</Button></CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="printable-page mx-auto max-w-full space-y-5 p-4">
      <header className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" aria-label="Back to patient" onClick={() => navigate(`/patients/${patient.id}`)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Annex A: Recommended Plans &amp; Targeted Screening</h1>
            <p className="text-sm text-muted-foreground">
              {patient.info.firstName} {patient.info.surname} · {patient.patientNumber}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SelectField
            label="ANC visit"
            value={String(activeVisit)}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (isVisitNumber(value)) setSelectedVisit(value);
            }}
            options={VISITS.map((visit) => ({
              value: String(visit),
              label: `V${visit} · ${ANC_VISIT_CONFIG.targets[visit].aogLabel}`,
            }))}
          />
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
        </div>
      </header>

      <div className="annex-a-print-header hidden">
        <h1 className="text-xl font-bold">Annex A: Recommended Plans &amp; Targeted Screening</h1>
        <p>{patient.info.firstName} {patient.info.surname} · {patient.patientNumber} · V{activeVisit}</p>
      </div>

      <div className="no-print grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <CheckCircle className="h-6 w-6 text-green-600" />
            <div><p className="text-xs text-muted-foreground">Plan items recorded</p><p className="font-semibold">{completedItemIds.length}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <AlertTriangle className="h-6 w-6 text-amber-600" />
            <div><p className="text-xs text-muted-foreground">Triggered recommendations</p><p className="font-semibold">{suggestions.length}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <XCircle className="h-6 w-6 text-gray-500" />
            <div><p className="text-xs text-muted-foreground">Needs clinician assessment</p><p className="font-semibold">{manualReviewCount}</p></div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as AnnexATab)} className="space-y-4">
        <TabsList className="no-print">
          <TabsTrigger value="form">Recommended Plans &amp; Screening</TabsTrigger>
          <TabsTrigger value="suggestions">Triggered Recommendations ({pendingSuggestions.length})</TabsTrigger>
          <TabsTrigger value="all_rules">All Rules ({rules.length})</TabsTrigger>
          {isAdmin && <TabsTrigger value="rules">Manage Rules</TabsTrigger>}
        </TabsList>

        <TabsContent value="form" className="space-y-5">
          <Card className="printable-annex-a-card">
            <CardHeader>
              <CardTitle>Recommended Plans</CardTitle>
              <CardDescription>
                Mark each service or test when it has been provided, ordered, or reviewed for this ANC visit.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="annex-a-plan-grid grid gap-4 md:grid-cols-3">
                <div className="space-y-4">{renderPlanSection('all_services')}</div>
                <div className="space-y-4">
                  {renderPlanSection('vaccines')}
                  {renderPlanSection('first_trimester')}
                  {renderPlanSection('second_trimester')}
                  {renderPlanSection('third_trimester')}
                </div>
                <div className="space-y-4">
                  <Card className="border-primary-200">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">CONTEXT SPECIFIC</CardTitle>
                      <CardDescription>Review and mark only when applicable.</CardDescription>
                    </CardHeader>
                  </Card>
                  {renderPlanSection('context_vaccines')}
                  {renderPlanSection('context_supplements')}
                  {renderPlanSection('context_referrals')}
                  {renderPlanSection('context_first_trimester')}
                  {renderPlanSection('context_second_trimester')}
                  {renderPlanSection('context_third_trimester')}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="printable-annex-a-card">
            <CardHeader>
              <CardTitle>Targeted Screening</CardTitle>
              <CardDescription>
                Automated flags are prompts, not diagnoses. Items requiring information not captured by the system must be assessed by the clinician.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-48">Risk factor</TableHead>
                      <TableHead>With any of the following</TableHead>
                      <TableHead>Perform or request the following</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ANNEX_A_SCREENING_GROUPS.map((group) => {
                      const groupRules = targetedRules.filter((rule) => rule.screeningGroup === group);
                      if (groupRules.length === 0) return null;
                      return (
                        <Fragment key={group}>
                          <TableRow>
                            <TableHead colSpan={3} className="bg-gray-100 text-left font-semibold">{group}</TableHead>
                          </TableRow>
                          {groupRules.map((rule) => {
                            const recommendation = rule.action.details.recommendation;
                            const completed = completedItemIds.includes(rule.id);
                            const triggered = triggeredRuleIds.has(rule.id);
                            return (
                              <TableRow key={rule.id} className={triggered ? 'bg-amber-50' : undefined}>
                                <TableCell className="font-medium">{rule.name}</TableCell>
                                <TableCell className="text-sm">{rule.description}</TableCell>
                                <TableCell>
                                  <p className="text-sm">{typeof recommendation === 'string' ? recommendation : rule.action.type.replace(/_/g, ' ')}</p>
                                  <div className="no-print mt-2 flex flex-wrap items-center gap-2">
                                    <Checkbox
                                      checked={completed}
                                      disabled={updatePlanMutation.isPending}
                                      aria-label={`Mark ${rule.name} screening action completed`}
                                      onCheckedChange={(checked) => markRule(rule, checked === true)}
                                    />
                                    <span className="text-xs text-muted-foreground">Done / requested</span>
                                    {triggered
                                      ? <Badge variant="warning">Flagged from record</Badge>
                                      : <Badge variant="outline">Clinician review</Badge>}
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="suggestions" className="space-y-4">
          {suggestionsQuery.isLoading && <p className="text-sm text-muted-foreground">Evaluating this patient&apos;s recorded history...</p>}
          {suggestionsQuery.isError && (
            <Card><CardContent className="pt-6 text-sm text-destructive">{errorMessage(suggestionsQuery.error)}</CardContent></Card>
          )}
          {!suggestionsQuery.isLoading && !suggestionsQuery.isError && suggestions.length === 0 && (
            <Card>
              <CardContent className="pt-8 text-center">
                <CheckCircle className="mx-auto mb-3 h-10 w-10 text-green-600" />
                <h3 className="font-medium">No automatic flags for V{activeVisit}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  This does not mean every screening item is complete. Review the manual-assessment items in the checklist.
                </p>
              </CardContent>
            </Card>
          )}
          {pendingSuggestions.map((suggestion) => (
            <SuggestionCard
              key={suggestion.id}
              suggestion={suggestion}
              onAccept={() => acceptMutation.mutate(suggestion.id)}
              onDismiss={() => dismissMutation.mutate(suggestion.id)}
              disabled={acceptMutation.isPending || dismissMutation.isPending}
            />
          ))}
          {acceptedSuggestions.length > 0 && (
            <SuggestionGroup title="Accepted" suggestions={acceptedSuggestions} variant="success" />
          )}
          {dismissedSuggestions.length > 0 && (
            <SuggestionGroup title="Dismissed" suggestions={dismissedSuggestions} variant="secondary" />
          )}
        </TabsContent>

        <TabsContent value="all_rules">
          <Card>
            <CardHeader>
              <CardTitle>Screening rule directory</CardTitle>
              <CardDescription>Reference rules used to organize routine and targeted recommendations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {rules.map((rule) => (
                <div key={rule.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{rule.name}</p>
                    <Badge variant="outline">{rule.category.replace(/_/g, ' ')}</Badge>
                    {triggeredRuleIds.has(rule.id) && <Badge variant="warning">Flagged for V{activeVisit}</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{rule.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="rules">
            <Card>
              <CardHeader>
                <CardTitle>Screening rules</CardTitle>
                <CardDescription>Rules are evaluated against the selected patient and visit. Items that require clinical judgement remain available for manual review.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {editingRule ? (
                  <RuleForm
                    rule={editingRule}
                    onCancel={() => setEditingRule(null)}
                    onSave={(rule) => saveRuleMutation.mutate(rule)}
                  />
                ) : (
                  <>
                    <Button onClick={() => setEditingRule({
                      id: `custom_${Date.now()}`,
                      name: '',
                      description: '',
                      category: 'targeted',
                      planSection: 'targeted',
                      trigger: { type: 'risk_factor', condition: {} },
                      action: { type: 'recommend_referral', details: {} },
                      priority: 'routine',
                      editableByAdmin: true,
                    })}>
                      Add rule
                    </Button>
                    {rules.map((rule) => (
                      <div key={rule.id} className="flex items-start justify-between gap-3 rounded-md border p-3">
                        <div>
                          <p className="font-medium">{rule.name}</p>
                          <p className="text-sm text-muted-foreground">{rule.description}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{rule.category.replace(/_/g, ' ')} · {rule.trigger.type}</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setEditingRule(rule)}>Edit</Button>
                      </div>
                    ))}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function SuggestionCard({
  suggestion,
  onAccept,
  onDismiss,
  disabled,
}: {
  suggestion: ScreeningSuggestion;
  onAccept: () => void;
  onDismiss: () => void;
  disabled: boolean;
}) {
  const recommendation = suggestion.suggestedAction.details.recommendation;
  return (
    <Card className="border-amber-200">
      <CardContent className="flex flex-wrap items-start justify-between gap-4 pt-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">{suggestion.ruleName}</h3>
            <Badge variant={suggestion.priority === 'critical' ? 'destructive' : suggestion.priority === 'urgent' ? 'warning' : 'info'}>
              {suggestion.priority}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {typeof recommendation === 'string' ? recommendation : suggestion.suggestedAction.type.replace(/_/g, ' ')}
          </p>
        </div>
        <div className="no-print flex gap-2">
          <Button size="sm" onClick={onAccept} disabled={disabled}>Accept</Button>
          <Button size="sm" variant="outline" onClick={onDismiss} disabled={disabled}>Dismiss</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SuggestionGroup({
  title,
  suggestions,
  variant,
}: {
  title: string;
  suggestions: ScreeningSuggestion[];
  variant: 'success' | 'secondary';
}) {
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      {suggestions.map((suggestion) => (
        <Card key={suggestion.id}>
          <CardContent className="flex flex-wrap items-center gap-2 py-4">
            <span className="font-medium">{suggestion.ruleName}</span>
            <Badge variant={variant}>{title}</Badge>
            <span className="ml-auto text-xs text-muted-foreground">
              {suggestion.status === 'accepted' ? `By ${suggestion.acceptedBy || 'user'} · ${suggestion.acceptedAt ? new Date(suggestion.acceptedAt).toLocaleDateString() : ''}` : ''}
            </span>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

function RuleForm({
  rule,
  onCancel,
  onSave,
}: {
  rule: ScreeningRule;
  onCancel: () => void;
  onSave: (rule: ScreeningRule) => void;
}) {
  const [formData, setFormData] = useState<ScreeningRule>(() => ({ ...rule }));
  const [conditionText, setConditionText] = useState(() => JSON.stringify(rule.trigger.condition, null, 2));
  const [actionText, setActionText] = useState(() => JSON.stringify(rule.action.details, null, 2));
  const [formError, setFormError] = useState('');

  const save = () => {
    try {
      const condition: unknown = JSON.parse(conditionText);
      const details: unknown = JSON.parse(actionText);
      if (!isJsonObject(condition) || !isJsonObject(details)) {
        throw new Error('Trigger condition and action details must be JSON objects.');
      }
      onSave({
        ...formData,
        trigger: { ...formData.trigger, condition },
        action: { ...formData.action, details },
      });
      setFormError('');
    } catch (error) {
      setFormError(errorMessage(error));
    }
  };

  return (
    <div className="space-y-4 rounded-md border p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Rule name" value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
        <SelectField
          label="Priority"
          value={formData.priority}
          options={[
            { value: 'routine', label: 'Routine' },
            { value: 'urgent', label: 'Urgent' },
            { value: 'critical', label: 'Critical' },
          ]}
          onChange={(event) => setFormData({ ...formData, priority: event.target.value as ScreeningRule['priority'] })}
        />
      </div>
      <Textarea label="Description" value={formData.description} onChange={(event) => setFormData({ ...formData, description: event.target.value })} rows={2} />
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField
          label="Category"
          value={formData.category}
          options={[
            { value: 'to_all_services', label: 'To all - services' },
            { value: 'to_all_tests', label: 'To all - tests/vaccines' },
            { value: 'context_specific', label: 'Context specific' },
            { value: 'targeted', label: 'Targeted screening' },
          ]}
          onChange={(event) => setFormData({ ...formData, category: event.target.value as ScreeningRule['category'] })}
        />
        <SelectField
          label="Trigger type"
          value={formData.trigger.type}
          options={['always', 'trimester', 'risk_factor', 'ros', 'pe_finding', 'lab_result', 'age', 'custom'].map((value) => ({ value, label: value.replace(/_/g, ' ') }))}
          onChange={(event) => setFormData({ ...formData, trigger: { ...formData.trigger, type: event.target.value as ScreeningRule['trigger']['type'] } })}
        />
        <SelectField
          label="Action type"
          value={formData.action.type}
          options={['recommend_lab', 'recommend_referral', 'recommend_medication', 'recommend_counseling', 'alert_doctor'].map((value) => ({ value, label: value.replace(/_/g, ' ') }))}
          onChange={(event) => setFormData({ ...formData, action: { ...formData.action, type: event.target.value as ScreeningRule['action']['type'] } })}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Textarea label="Trigger condition (JSON)" value={conditionText} onChange={(event) => setConditionText(event.target.value)} rows={5} />
        <Textarea label="Action details (JSON)" value={actionText} onChange={(event) => setActionText(event.target.value)} rows={5} />
      </div>
      {formError && <p className="text-sm text-destructive">{formError}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button onClick={save}>Save rule</Button>
      </div>
    </div>
  );
}
