// Annex B: Lab Flow Sheet Page

import { useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Edit, FileText, Download, AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { DatePickerInput } from '../../components/ui/date-picker';
import { SelectField } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { labService, patientService, visitService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import { ROUTES } from '../../constants';
import { LAB_FLOW_SHEET_CONFIG } from '../../constants';
import { formatShortDate } from '../../lib/utils';
import { getAccessToken } from '../../services/serverApi';
import type { LabResult, VisitNumber } from '../../types';

type LabEntryFormData = Pick<LabResult, 'testType' | 'testName' | 'isAbnormal' | 'dateDone' | 'visitNumber'> &
  Partial<Pick<LabResult, 'id' | 'value' | 'unit' | 'referenceRange' | 'attachmentUrl' | 'notes'>>;

export function AnnexBPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [editingLab, setEditingLab] = useState<LabResult | null>(null);
  const [showLabForm, setShowLabForm] = useState(false);
  const [activeVisit, setActiveVisit] = useState<VisitNumber>(1);
  const canEditLabs = user?.role === 'lab_staff';
  
  const { data: patient } = useQuery({
    queryKey: ['patient', 'detail', patientId],
    queryFn: () => patientService.getById(patientId!),
    enabled: !!patientId,
  });
  
  const { data: visits } = useQuery({
    queryKey: ['patient', 'visits', patientId],
    queryFn: () => visitService.getAll({ patientId: patientId || '' }),
    enabled: !!patientId,
  });
  
  const { data: labs } = useQuery({
    queryKey: ['patient', 'labs', patientId],
    queryFn: () => labService.getAll({ patientId: patientId || '' }),
    enabled: !!patientId,
  });
  
  const saveLabMutation = useMutation({
    mutationFn: (data: Partial<LabResult> & { id?: string; attachmentFile?: File }) => {
      if (!canEditLabs) throw new Error('Only laboratory staff can add or edit lab results.');
      const { attachmentFile, ...labData } = data;
      if (labData.id) {
        return labService.update(labData.id, labData, user?.id || '').then(async (response) => {
          if (response.success && response.data && attachmentFile) {
            await labService.uploadAttachment(response.data.id, attachmentFile);
          }
          return response;
        });
      }
      if (!patientId) throw new Error('Patient ID is required to add a lab result');
      return labService.create({
        patientId: patientId || '',
        visitNumber: labData.visitNumber || 1,
        testType: labData.testType || 'other',
        testName: labData.testName || '',
        value: labData.value,
        unit: labData.unit,
        referenceRange: labData.referenceRange,
        isAbnormal: labData.isAbnormal || false,
        dateDone: labData.dateDone || new Date().toISOString().split('T')[0],
        performedBy: user?.id || '',
        attachmentUrl: labData.attachmentUrl,
        notes: labData.notes,
      }).then(async (response) => {
        if (response.success && response.data && attachmentFile) {
          await labService.uploadAttachment(response.data.id, attachmentFile);
        }
        return response;
      });
    },
    onSuccess: (response) => {
      if (!response.success) {
        toast({
          title: 'Unable to save lab result',
          description: response.error || 'Please try again.',
          variant: 'destructive',
        });
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['patient', 'labs', patientId] });
      setShowLabForm(false);
      setEditingLab(null);
      toast({ title: 'Lab result saved' });
    },
    onError: (error) => {
      toast({
        title: 'Unable to save lab result',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    },
  });
  
  const p = patient?.data;
  const visitData = visits?.data || [];
  
  // Get labs for current active visit
  const visitLabs = labs?.filter(l => l.visitNumber === activeVisit) || [];
  const missingRequiredLabs = LAB_FLOW_SHEET_CONFIG.tests.filter((test) =>
    test.requiredVisits.includes(activeVisit) &&
    !labs?.some((lab) => lab.visitNumber === activeVisit && lab.testType === test.type),
  );
  
  // Create a map of lab results by test type for the active visit
  const labMap = new Map(visitLabs.map(l => [l.testType, l]));
  
  return (
    <div className="printable-page max-w-full mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          className="no-print"
          onClick={() => navigate(patientId ? `/patients/${patientId}` : ROUTES.PATIENTS_LIST)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Annex B: Lab Flow Sheet</h1>
          <p className="text-muted-foreground">
            {p ? `Patient: ${p.info.firstName} ${p.info.surname} (${p.patientNumber})` : 'Patient'}
          </p>
        </div>
        <div className="no-print flex items-center gap-2">
          {canEditLabs && (
            <Button variant="outline" onClick={() => { setEditingLab(null); setShowLabForm(true); }}>
              <Plus className="mr-2 h-4 w-4" />
              Add Lab Result
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              const originalTitle = document.title;
              document.title = `Annex B - ${p ? `${p.info.firstName} ${p.info.surname}` : 'Lab Flow Sheet'}`;
              window.print();
              document.title = originalTitle;
            }}
          >
            <Download className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>
      
      {/* Patient Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <FileText className="h-5 w-5 text-primary-600" />
              <div>
                <p className="text-sm text-muted-foreground">Patient</p>
                <p className="font-semibold">{p?.info.firstName} {p?.info.surname}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-sm text-muted-foreground">Patient ID</p>
                <p className="font-semibold">{p?.patientNumber}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Visits</p>
                <p className="font-semibold">{visitData.length}/8</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm text-muted-foreground">Abnormal Results</p>
                <p className="font-semibold">{labs?.filter(l => l.isAbnormal).length || 0}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Visit Selector */}
      <Card className="no-print">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {[1,2,3,4,5,6,7,8].map((v) => (
              <Button
                key={v}
                variant={activeVisit === v ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveVisit(v as VisitNumber)}
                className="whitespace-nowrap"
              >
                V{v}
                {visitData.find(vd => vd.visitNumber === v) && (
                  <CheckCircle className="ml-1 h-3 w-3" />
                )}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {missingRequiredLabs.length > 0 && (
        <Card className="no-print border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6">
            <p className="font-semibold text-yellow-900">
              {missingRequiredLabs.length} required lab {missingRequiredLabs.length === 1 ? 'result' : 'results'} missing for Visit {activeVisit}
            </p>
            <p className="mt-1 text-sm text-yellow-800">
              {missingRequiredLabs.map((test) => test.name).join(', ')}
            </p>
          </CardContent>
        </Card>
      )}
      
      {/* Lab Flow Sheet Table */}
      <Card>
        <CardHeader>
          <CardTitle>Laboratory Results Grid</CardTitle>
          <CardDescription>
            White cells = required for this visit | Shaded cells = not routinely required but can be filled
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-48">Test</TableHead>
                  <TableHead className="w-24">Unit</TableHead>
                  <TableHead className="w-36">Ref Range</TableHead>
                  {[1,2,3,4,5,6,7,8].map((v) => (
                    <TableHead key={v} className="w-32 text-center">
                      V{v}
                      {v === activeVisit && <span className="text-primary-600">▼</span>}
                    </TableHead>
                  ))}
                  <TableHead className="no-print w-32">Actions</TableHead>
                </TableRow>
                <TableRow>
                  <TableHead colSpan={3} className="font-semibold">Recommended AOG</TableHead>
                  {[1,2,3,4,5,6,7,8].map((v) => (
                    <TableHead key={v} className="text-center text-xs font-medium">
                      {LAB_FLOW_SHEET_CONFIG.visitLabels[v as VisitNumber].aogLabel}
                    </TableHead>
                  ))}
                  <TableHead className="no-print" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {LAB_FLOW_SHEET_CONFIG.tests.map((test) => {
                  const lab = labMap.get(test.type);
                  
                  return (
                    <TableRow key={test.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {lab?.isAbnormal && <AlertCircle className="h-4 w-4 text-red-500" />}
                          {lab && !lab.isAbnormal && <CheckCircle className="h-4 w-4 text-green-500" />}
                          <span>{test.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>{'unit' in test ? test.unit : '-'}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {'refRange' in test ? test.refRange : '-'}
                      </TableCell>
                      {[1,2,3,4,5,6,7,8].map((v) => {
                        const visitLab = labs?.find(l => l.testType === test.type && l.visitNumber === v);
                        const isReq = test.requiredVisits.some((requiredVisit) => requiredVisit === v);
                        const hasResult = !!visitLab;
                        
                        return (
                          <TableCell
                            key={v}
                            className={`lab-flow-sheet-cell text-center p-2 ${isReq ? 'lab-required-cell bg-white' : 'lab-not-required-cell bg-gray-200'} ${hasResult ? 'border-l-2 border-green-500' : ''}`}
                          >
                            {hasResult ? (
                              <div className="text-xs">
                                <div className={`font-medium ${visitLab!.isAbnormal ? 'text-red-600' : 'text-green-600'}`}>
                                  {visitLab!.value}
                                </div>
                                <div className="text-muted-foreground">{formatShortDate(visitLab!.dateDone)}</div>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-xs">—</span>
                            )}
                          </TableCell>
                        );
                      })}
                      <TableCell className="no-print">
                        {lab && canEditLabs && (
                          <div className="flex items-center justify-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => { setEditingLab(lab); setShowLabForm(true); }}>
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      {/* Lab Entry Form */}
      {showLabForm && (
        <div className="no-print">
          <LabEntryForm
            key={`${editingLab?.id || 'new'}-${activeVisit}`}
            editingLab={editingLab}
            activeVisit={activeVisit}
            onCancel={() => { setShowLabForm(false); setEditingLab(null); }}
            onSave={saveLabMutation.mutate}
            isLoading={saveLabMutation.isPending}
          />
        </div>
      )}
      
      {/* Legend */}
      <Card>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-white border rounded" />
              <span className="text-sm">White: Required for this visit</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-200 border rounded" />
              <span className="text-sm">Shaded: Not routinely required</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">Green: Normal result</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <span className="text-sm">Red: Abnormal result</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Lab Entry Form Component
function LabEntryForm({ editingLab, activeVisit, onCancel, onSave, isLoading }: {
  editingLab: LabResult | null;
  activeVisit: VisitNumber;
  onCancel: () => void;
  onSave: (data: LabEntryFormData & { attachmentFile?: File }) => void;
  isLoading: boolean;
}) {
  const initialTest = LAB_FLOW_SHEET_CONFIG.tests.find((test) => test.type === editingLab?.testType) ??
    LAB_FLOW_SHEET_CONFIG.tests.find((test) => test.requiredVisits.some((visit) => visit === activeVisit)) ??
    LAB_FLOW_SHEET_CONFIG.tests[0];
  const [formData, setFormData] = useState({
    id: editingLab?.id,
    testType: editingLab?.testType || initialTest.type,
    testName: editingLab?.testName || initialTest.name,
    value: editingLab?.value || '',
    unit: editingLab?.unit ?? ('unit' in initialTest ? initialTest.unit : ''),
    referenceRange: editingLab?.referenceRange ?? ('refRange' in initialTest ? initialTest.refRange : ''),
    isAbnormal: editingLab?.isAbnormal || false,
    dateDone: editingLab?.dateDone || new Date().toISOString().split('T')[0],
    attachmentUrl: editingLab?.attachmentUrl || '',
    notes: editingLab?.notes || '',
    visitNumber: editingLab?.visitNumber || activeVisit,
  });
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  const updateValue = (value: string) => {
    const numericValue = Number(value);
    const test = LAB_FLOW_SHEET_CONFIG.tests.find((item) => item.type === formData.testType);
    let isAbnormal = false;
    if (test && Number.isFinite(numericValue) && 'refRange' in test) {
      const standardRange = String(test.refRange).match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/);
      if (standardRange) {
        isAbnormal = numericValue < Number(standardRange[1]) || numericValue > Number(standardRange[2]);
      } else if (test.type === 'ogtt_75g') {
        isAbnormal = numericValue >= 92;
      }
    }
    setFormData({ ...formData, value, isAbnormal });
  };

  const downloadAttachment = async () => {
    if (!editingLab?.attachmentUrl) return;
    const token = getAccessToken();
    const response = await fetch(editingLab.attachmentUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Unable to download the attachment.');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = editingLab.testName || 'lab-attachment';
    link.click();
    URL.revokeObjectURL(url);
  };
  
  return (
    <Card className="border-primary-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{editingLab ? 'Edit Lab Result' : 'Add Lab Result'}</CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>✕</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField
            label="Test Type"
            options={LAB_FLOW_SHEET_CONFIG.tests.map(t => ({ value: t.type, label: t.name }))}
            value={formData.testType}
            onChange={(e) => {
              const newType = e.target.value;
              const config = LAB_FLOW_SHEET_CONFIG.tests.find(t => t.type === newType);
              if (!config) return;
              setFormData({
                ...formData,
                testType: config.type,
                testName: config.name,
                value: '',
                unit: 'unit' in config ? config.unit || '' : '',
                referenceRange: 'refRange' in config ? config.refRange || '' : '',
                isAbnormal: false,
              });
            }}
          />
          <Input
            label="Test Name"
            value={formData.testName}
            onChange={(e) => setFormData({...formData, testName: e.target.value})}
          />
          <Input
            label="Visit Number"
            type="number"
            min="1"
            max="8"
            value={formData.visitNumber}
            onChange={(e) => {
              const nextVisit = Number(e.target.value);
              if (Number.isInteger(nextVisit) && nextVisit >= 1 && nextVisit <= 8) {
                setFormData({ ...formData, visitNumber: nextVisit as VisitNumber });
              }
            }}
          />
        </div>
        
        <div className="grid gap-4 sm:grid-cols-4">
          <Input
            label="Value"
            value={formData.value}
            onChange={(e) => updateValue(e.target.value)}
          />
          <Input
            label="Unit"
            value={formData.unit}
            onChange={(e) => setFormData({...formData, unit: e.target.value})}
          />
          <Input
            label="Reference Range"
            value={formData.referenceRange}
            onChange={(e) => setFormData({...formData, referenceRange: e.target.value})}
          />
          <Checkbox
            label="Abnormal"
            checked={formData.isAbnormal}
            onCheckedChange={(checked) => setFormData({...formData, isAbnormal: checked === true})}
          />
        </div>
        
        <div className="grid gap-4 sm:grid-cols-2">
          <DatePickerInput
            label="Date Done"
            value={formData.dateDone}
            onChange={(dateDone) => setFormData({...formData, dateDone})}
          />
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="lab-attachment">Attachment (PDF, JPEG, PNG, or WebP)</label>
            <input
              id="lab-attachment"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              className="block h-10 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              onChange={(event) => setAttachmentFile(event.target.files?.[0] || null)}
            />
            {editingLab?.attachmentUrl && (
              <Button type="button" variant="link" size="sm" onClick={() => void downloadAttachment()}>
                Download existing attachment
              </Button>
            )}
          </div>
        </div>
        
        <Textarea
          label="Notes"
          value={formData.notes}
          onChange={(e) => setFormData({...formData, notes: e.target.value})}
          rows={2}
        />
        
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button
            onClick={() => onSave({ ...formData, attachmentFile: attachmentFile || undefined })}
            disabled={isLoading || !formData.testName.trim() || !formData.value.trim() || !formData.dateDone}
          >
            {isLoading ? 'Saving...' : editingLab ? 'Update' : 'Add Result'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// import { navigate } from 'react-router-dom';
// import { useState } from 'react';