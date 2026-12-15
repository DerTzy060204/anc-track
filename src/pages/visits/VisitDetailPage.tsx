// Visit Detail Page

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit, Calendar, FileText, Heart, Shield, Printer, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Separator } from '../../components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { SelectField } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import { patientService, visitService } from '../../services/api';
import { formatDate, formatShortDate, getFullName, getVisitStatus, calculateFundicHeightExpected, getFundicHeightStatus, getColorForVitalSign } from '../../lib/utils';
import { Link, useNavigate } from 'react-router-dom';
import { VITAL_SIGNS_RANGES } from '../../constants';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import type { ANCVisit, RiskClassification } from '../../types';

type ClinicalSectionUpdate = {
  section: 'diagnosis' | 'plans';
  data: Pick<Partial<ANCVisit>, 'diagnosis' | 'plansReferrals'>;
  wasEndorsed: boolean;
};

const parseLines = (value: string) => value.split('\n').map((line) => line.trim()).filter(Boolean);

export function VisitDetailPage() {
  const { patientId, visitId } = useParams<{ patientId: string; visitId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [endorseDialogOpen, setEndorseDialogOpen] = useState(false);
  const [signature, setSignature] = useState(user?.name ?? '');
  const [riskClassification, setRiskClassification] = useState<RiskClassification | ''>('');
  const [diagnosisText, setDiagnosisText] = useState('');
  const [highRiskFactorsText, setHighRiskFactorsText] = useState('');
  const [labsNeededText, setLabsNeededText] = useState('');
  const [medicationsText, setMedicationsText] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [referralsText, setReferralsText] = useState('');
  const [followUpSchedule, setFollowUpSchedule] = useState('');
  const initializedVisitId = useRef<string | null>(null);
  
  const { data: patient } = useQuery({
    queryKey: ['patient', 'detail', patientId],
    queryFn: () => patientService.getById(patientId!),
    enabled: !!patientId,
  });
  
  const { data: visitResponse, isLoading } = useQuery({
    queryKey: ['visit', 'detail', visitId],
    queryFn: () => visitService.getById(visitId!),
    enabled: !!visitId,
  });
  const visit = visitResponse?.data;

  useEffect(() => {
    if (!visit || initializedVisitId.current === visit.id) return;
    initializedVisitId.current = visit.id;
    setRiskClassification(visit.diagnosis?.riskClassification || '');
    setDiagnosisText(visit.diagnosis?.diagnosisText || '');
    setHighRiskFactorsText(visit.diagnosis?.highRiskFactors.join('\n') || '');
    setLabsNeededText(visit.plansReferrals?.labsNeeded.join('\n') || '');
    setMedicationsText(visit.plansReferrals?.medications.join('\n') || '');
    setSpecialInstructions(visit.plansReferrals?.specialInstructions || '');
    setReferralsText(visit.plansReferrals?.referrals.join('\n') || '');
    setFollowUpSchedule(visit.plansReferrals?.followUpSchedule || '');
  }, [visit]);

  const clinicalSectionsMutation = useMutation({
    mutationFn: async (update: ClinicalSectionUpdate) => {
      if (!user || user.role !== 'doctor' || !visitId) {
        throw new Error('Only a signed-in doctor can update diagnosis and plans/referrals.');
      }
      const response = await visitService.updateClinicalSections(
        visitId,
        update.data,
        user.id,
        user.name,
        user.role
      );
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Unable to save clinical details.');
      }
      return response.data;
    },
    onSuccess: async (_updatedVisit, update) => {
      await queryClient.invalidateQueries({ queryKey: ['visit', 'detail', visitId] });
      await queryClient.invalidateQueries({ queryKey: ['doctor', 'visits'] });
      await queryClient.invalidateQueries({ queryKey: ['patient', 'visits', patientId] });
      toast({
        title: update.wasEndorsed ? 'Clinical details updated; endorsement cleared' : 'Clinical details saved',
        description: update.wasEndorsed ? 'The visit must be endorsed again after this correction.' : undefined,
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to save clinical details',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    },
  });
  
  const endorseMutation = useMutation({
    mutationFn: (typedSignature: string) => {
      if (!user || user.role !== 'doctor' || !visitId) {
        throw new Error('Only a signed-in doctor can endorse this visit.');
      }
      const licensePtrNumber = [user.licenseNumber, user.ptrNumber].filter(Boolean).join(' / ');
      return visitService.endorse(
        visitId,
        user.id,
        user.name,
        user.role,
        typedSignature,
        licensePtrNumber
      );
    },
    onSuccess: async (response) => {
      if (!response.success) {
        toast({ title: 'Unable to endorse visit', description: response.error || 'Please try again.', variant: 'destructive' });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['visit', 'detail', visitId] });
      await queryClient.invalidateQueries({ queryKey: ['doctor', 'visits'] });
      setEndorseDialogOpen(false);
      toast({ title: 'Visit endorsed successfully' });
    },
    onError: (error) => {
      toast({
        title: 'Unable to endorse visit',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    },
  });
  
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }
  
  if (!visit) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Visit not found</p>
        <Button asChild className="mt-4">
          <Link to={`/patients/${patientId}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Patient
          </Link>
        </Button>
      </div>
    );
  }
  
  const v = visit;
  const p = patient?.data;
  const visitTarget = {
    1: { min: 0, max: 12 },
    2: { min: 18, max: 22 },
    3: { min: 24, max: 28 },
    4: { min: 28, max: 32 },
    5: { min: 32, max: 36 },
    6: { min: 34, max: 38 },
    7: { min: 36, max: 40 },
    8: { min: 38, max: 42 },
  }[v.visitNumber];
  
  const visitStatus = visitTarget ? getVisitStatus(v.visitNumber, v.aogByLmp) : 'on_time';
  const canEditClinicalSections = user?.role === 'doctor';

  const saveDiagnosis = () => {
    if (!riskClassification || !diagnosisText.trim()) {
      toast({
        title: 'Diagnosis is incomplete',
        description: 'Select a risk classification and enter a diagnosis before saving.',
        variant: 'destructive',
      });
      return;
    }
    clinicalSectionsMutation.mutate({
      section: 'diagnosis',
      wasEndorsed: v.status === 'endorsed',
      data: {
        diagnosis: {
          riskClassification,
          diagnosisText: diagnosisText.trim(),
          highRiskFactors: parseLines(highRiskFactorsText),
          doctorOverride: v.diagnosis?.doctorOverride,
        },
      },
    });
  };

  const savePlans = () => {
    clinicalSectionsMutation.mutate({
      section: 'plans',
      wasEndorsed: v.status === 'endorsed',
      data: {
        plansReferrals: {
          labsNeeded: parseLines(labsNeededText),
          medications: parseLines(medicationsText),
          specialInstructions: specialInstructions.trim(),
          referrals: parseLines(referralsText),
          followUpSchedule: followUpSchedule.trim(),
        },
      },
    });
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link to={`/patients/${patientId}/visits/${visitId}/edit`}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
          <Button variant="outline">
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
        </div>
      </div>
      
      {/* Visit Header Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-6 lg:grid-cols-4">
            <div className="lg:col-span-3 space-y-4">
              <div className="flex items-start gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold">ANC Visit {v.visitNumber}</h1>
                    <Badge variant={v.status === 'completed' ? 'success' : v.status === 'endorsed' ? 'info' : 'outline'}>
                      {v.status.toUpperCase()}
                    </Badge>
                    {visitStatus !== 'on_time' && (
                      <Badge variant={visitStatus === 'early' ? 'info' : visitStatus === 'late' ? 'warning' : 'destructive'}>
                        {visitStatus === 'early' ? 'Early' : visitStatus === 'late' ? 'Late' : 'Overdue'}
                      </Badge>
                    )}
                  </div>
                  <p className="text-muted-foreground">
                    {p ? getFullName(p.info) : 'Patient'} • {p?.patientNumber}
                  </p>
                </div>
              </div>
              
              <div className="grid gap-4 md:grid-cols-4">
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="h-5 w-5 text-primary-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Date of Consult</p>
                    <p className="font-semibold">{formatShortDate(v.dateOfConsult)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Heart className="h-5 w-5 text-primary-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">AOG by LMP</p>
                    <p className="font-semibold">{v.aogByLmp} weeks</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="h-5 w-5 text-primary-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">AOG by UTZ</p>
                    <p className="font-semibold">{v.aogByUtz ? `${v.aogByUtz} weeks` : 'Not done'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Shield className="h-5 w-5 text-primary-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Target Window</p>
                    <p className="font-semibold">{visitTarget?.min}-{visitTarget?.max} weeks</p>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>Recorded by: {v.recordedByName}</span>
                <span>•</span>
                <span>{formatDate(v.recordedAt)}</span>
                {v.updatedBy && <>• Updated: {formatDate(v.updatedAt)}</>}
              </div>
            </div>
            
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button asChild variant="outline" className="w-full justify-start">
                    <Link to={`/patients/${patientId}/visits/${visitId}/wizard`}>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit Visit (Wizard)
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full justify-start">
                    <Link to={`/patients/${patientId}/annex-b`}>
                      <FileText className="mr-2 h-4 w-4" />
                      Lab Results (Annex B)
                    </Link>
                  </Button>
                  {user?.role === 'doctor' && v.status === 'completed' && (
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => setEndorseDialogOpen(true)}
                    >
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Endorse Visit
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Clinical Sections Tabs */}
      <Tabs defaultValue="vitals" className="space-y-4">
        <TabsList>
          <TabsTrigger value="vitals">B.1 Vitals</TabsTrigger>
          <TabsTrigger value="anthropometrics">B.2 Anthropometrics</TabsTrigger>
          <TabsTrigger value="warning">B.3 Warning Signs</TabsTrigger>
          <TabsTrigger value="ros">B.4 Review of Systems</TabsTrigger>
          <TabsTrigger value="abdominal">C. Abdominal</TabsTrigger>
          <TabsTrigger value="pe">C. Physical Exam</TabsTrigger>
          <TabsTrigger value="diagnosis">D. Diagnosis</TabsTrigger>
          <TabsTrigger value="plans">E. Plans</TabsTrigger>
        </TabsList>
        
        {/* B.1 Vitals */}
        <TabsContent value="vitals">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>General Survey</CardTitle>
              </CardHeader>
              <CardContent>
                {v.generalSurvey ? (
                  <div className="space-y-2">
                    {[
                      { key: 'conscious', label: 'Conscious' },
                      { key: 'coherent', label: 'Coherent' },
                      { key: 'notInCardiorespiratoryDistress', label: 'Not in Cardiorespiratory Distress' },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center gap-2">
                        <span className={v.generalSurvey[item.key as keyof typeof v.generalSurvey] ? 'text-green-600' : 'text-red-600'}>
                          {v.generalSurvey[item.key as keyof typeof v.generalSurvey] ? '✓' : '✗'}
                        </span>
                        <span>{item.label}</span>
                      </div>
                    ))}
                    {v.generalSurvey.others && (
                      <div className="text-sm text-muted-foreground">Others: {v.generalSurvey.others}</div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Not recorded</p>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Vital Signs</CardTitle>
              </CardHeader>
              <CardContent>
                {v.vitalSigns ? (
                  <div className="space-y-3">
                    {[
                      { key: 'bpSystolic', label: 'BP Systolic', value: v.vitalSigns.bpSystolic, unit: 'mmHg', normal: VITAL_SIGNS_RANGES.bpSystolic },
                      { key: 'bpDiastolic', label: 'BP Diastolic', value: v.vitalSigns.bpDiastolic, unit: 'mmHg', normal: VITAL_SIGNS_RANGES.bpDiastolic },
                      { key: 'heartRate', label: 'Heart Rate', value: v.vitalSigns.heartRate, unit: 'bpm', normal: VITAL_SIGNS_RANGES.heartRate },
                      { key: 'respiratoryRate', label: 'Respiratory Rate', value: v.vitalSigns.respiratoryRate, unit: '/min', normal: VITAL_SIGNS_RANGES.respiratoryRate },
                      { key: 'temperature', label: `Temperature (${v.vitalSigns.temperatureMethod})`, value: v.vitalSigns.temperature, unit: '°C', normal: VITAL_SIGNS_RANGES.temperature[v.vitalSigns.temperatureMethod] },
                      { key: 'oxygenSaturation', label: 'O₂ Saturation', value: v.vitalSigns.oxygenSaturation, unit: '%', normal: VITAL_SIGNS_RANGES.oxygenSaturation },
                    ].map((vs) => (
                      <div key={vs.key} className="flex items-center justify-between p-3 rounded-lg border">
                        <div>
                          <p className="text-sm text-muted-foreground">{vs.label}</p>
                          <p className="font-semibold">{vs.value} {vs.unit}</p>
                        </div>
                        <Badge variant="outline" className={getColorForVitalSign(vs.key, vs.value)}>
                          {vs.value < (vs.normal as any).min || vs.value > (vs.normal as any).max ? 'Abnormal' : 'Normal'}
                        </Badge>
                      </div>
                    ))}
                    {v.vitalSigns.oxygenRoomAir && <p className="text-sm text-muted-foreground">On Room Air</p>}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Not recorded</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        {/* B.2 Anthropometrics */}
        <TabsContent value="anthropometrics">
          <Card>
            <CardContent>
              {v.anthropometrics ? (
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Height</p>
                    <p className="text-2xl font-bold">{v.anthropometrics.height} cm</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Pre-pregnancy Weight</p>
                    <p className="text-2xl font-bold">{v.anthropometrics.prePregnancyWeight} kg</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Current Weight</p>
                    <p className="text-2xl font-bold">{v.anthropometrics.currentWeight} kg</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Pre-pregnancy BMI</p>
                    <p className="text-2xl font-bold">{v.anthropometrics.prePregnancyBmi}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Current BMI</p>
                    <p className="text-2xl font-bold">{v.anthropometrics.currentBmi}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Gestational Weight Gain</p>
                    <p className="text-2xl font-bold">{v.anthropometrics.gestationalWeightGain} kg</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">BMI Category</p>
                    <p className="text-2xl font-bold capitalize">{v.anthropometrics.bmiCategory}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg md:col-span-2">
                    <p className="text-sm text-muted-foreground">Recommended Total Gain</p>
                    <p className="text-2xl font-bold">{v.anthropometrics.recommendedGainMin}-{v.anthropometrics.recommendedGainMax} kg</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Not recorded</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* B.3 Warning Signs */}
        <TabsContent value="warning">
          <Card>
            <CardHeader>
              <CardTitle>OB Warning Signs</CardTitle>
            </CardHeader>
            <CardContent>
              {v.obWarningSigns ? (
                <div className="space-y-3">
                  {v.obWarningSigns.anyPresent && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <AlertCircle className="h-5 w-5 text-red-600" />
                      <span className="ml-2 font-medium text-red-800">WARNING: One or more warning signs present - Manage and consider referring to a Specialist</span>
                    </div>
                  )}
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      { key: 'poorFetalMovement', label: 'Poor/Decreased Fetal Movement' },
                      { key: 'convulsionSeizure', label: 'Convulsion/Seizure' },
                      { key: 'lossOfConsciousness', label: 'Loss of Consciousness' },
                      { key: 'persistentHeadache', label: 'Persistent Headache' },
                      { key: 'blurredVision', label: 'Blurred Vision' },
                      { key: 'fastDifficultBreathing', label: 'Fast/Difficult Breathing' },
                      { key: 'shortnessOfBreathChestPain', label: 'SOB/Chest Pain/Palpitations' },
                      { key: 'abdominalPain', label: 'Abdominal Pain' },
                      { key: 'contractions', label: 'Contractions' },
                      { key: 'leakingBagOfWater', label: 'Leaking Bag of Water/PROM' },
                      { key: 'painfulUrination', label: 'Painful Urination' },
                      { key: 'vaginalBleedingSpotting', label: 'Vaginal Bleeding/Spotting' },
                      { key: 'passageOfClots', label: 'Passage of Clots/Meaty Material' },
                      { key: 'foulSmellingDischarge', label: 'Foul-smelling Vaginal Discharge' },
                      { key: 'calfPainRednessSwelling', label: 'Calf Pain/Redness/Swelling' },
                      { key: 'fever', label: 'Fever' },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center gap-2 p-2 rounded-lg border">
                        <span className={v.obWarningSigns[item.key as keyof typeof v.obWarningSigns] ? 'text-red-600' : 'text-gray-400'}>
                          {v.obWarningSigns[item.key as keyof typeof v.obWarningSigns] ? '⚠' : '○'}
                        </span>
                        <span className={v.obWarningSigns[item.key as keyof typeof v.obWarningSigns] ? 'font-medium text-red-700' : 'text-gray-600'}>
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Not recorded</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* B.4 Review of Systems */}
        <TabsContent value="ros">
          <Card>
            <CardContent>
              {v.reviewOfSystems ? (
                <div className="space-y-4">
                  {[
                    { group: 'General', items: [
                      { key: 'chillsNightSweats', label: 'Chills/Night Sweats' },
                      { key: 'lymphNodes', label: 'Lymph Nodes' },
                      { key: 'polydipsia', label: 'Polydipsia' },
                      { key: 'polyphagia', label: 'Polyphagia' },
                      { key: 'polyuria', label: 'Polyuria' },
                      { key: 'unintentionalWeightLoss', label: 'Unintentional Weight Loss' },
                      { key: 'rashes', label: 'Rashes' },
                    ]},
                    { group: 'HEENT', items: [
                      { key: 'eyeDischargePain', label: 'Eye Discharge/Pain' },
                      { key: 'visionProblems', label: 'Vision Problems' },
                      { key: 'hearingProblems', label: 'Hearing Problems' },
                      { key: 'dryMouth', label: 'Dry Mouth' },
                      { key: 'toothPain', label: 'Tooth Pain' },
                      { key: 'neckMass', label: 'Neck Mass' },
                    ]},
                    { group: 'Breast', items: [
                      { key: 'breastMassLump', label: 'Breast Mass/Lump' },
                      { key: 'breastChanges', label: 'Breast Changes' },
                      { key: 'breastDischarge', label: 'Breast Discharge' },
                    ]},
                    { group: 'Cardiorespiratory', items: [
                      { key: 'cough', label: 'Cough' },
                      { key: 'wheezing', label: 'Wheezing' },
                    ]},
                    { group: 'Gastrointestinal', items: [
                      { key: 'abdominalMass', label: 'Abdominal Mass' },
                      { key: 'constipation', label: 'Constipation' },
                      { key: 'diarrhea', label: 'Diarrhea' },
                      { key: 'vomiting', label: 'Vomiting' },
                    ]},
                    { group: 'Genitourinary', items: [
                      { key: 'urinaryIncontinence', label: 'Urinary Incontinence' },
                      { key: 'urinaryStones', label: 'Urinary Stones' },
                    ]},
                    { group: 'Neurologic/Psychiatric', items: [
                      { key: 'excessiveFearsGuiltSadnessAnger', label: 'Excessive Fears/Guilt/Sadness/Anger' },
                      { key: 'extremeMoodChanges', label: 'Extreme Mood Changes' },
                      { key: 'hallucinations', label: 'Hallucinations' },
                      { key: 'sleepDifficulties', label: 'Sleep Difficulties' },
                      { key: 'suicidalThoughts', label: 'Suicidal Thoughts' },
                    ]},
                    { group: 'Hematologic', items: [
                      { key: 'bleeding', label: 'Bleeding' },
                      { key: 'easyBruisability', label: 'Easy Bruisability' },
                    ]},
                    { group: 'Musculoskeletal', items: [
                      { key: 'jointPainStiffness', label: 'Joint Pain/Stiffness' },
                    ]},
                  ].map((section) => (
                    <div key={section.group} className="p-3 rounded-lg border">
                      <h4 className="font-medium mb-2">{section.group}</h4>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {section.items.map((item) => (
                          <div key={item.key} className="flex items-center gap-2">
                            <span className={v.reviewOfSystems[item.key as keyof typeof v.reviewOfSystems] ? 'text-red-600' : 'text-gray-400'}>
                              {v.reviewOfSystems[item.key as keyof typeof v.reviewOfSystems] ? '✓' : '○'}
                            </span>
                            <span className={v.reviewOfSystems[item.key as keyof typeof v.reviewOfSystems] ? 'font-medium' : ''}>
                              {item.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {v.reviewOfSystems.others && (
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm text-muted-foreground">Others: {v.reviewOfSystems.others}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">Not recorded</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* C. Abdominal */}
        <TabsContent value="abdominal">
          <Card>
            <CardContent>
              {v.abdominalExam ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Fundic Height</p>
                    <p className="text-2xl font-bold">{v.abdominalExam.fundicHeight} cm</p>
                    <p className="text-sm">
                      Expected: {calculateFundicHeightExpected(v.aogByLmp)} cm • 
                      Status: <span className={`font-medium ${getFundicHeightStatus(v.abdominalExam.fundicHeight, v.aogByLmp) === 'normal' ? 'text-green-600' : 'text-red-600'}`}>
                        {getFundicHeightStatus(v.abdominalExam.fundicHeight, v.aogByLmp)}
                      </span>
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Fetal Heart Tones</p>
                    <p className="text-2xl font-bold">{v.abdominalExam.fetalHeartTones} bpm</p>
                    <p className="text-sm">
                      {v.abdominalExam.fetalHeartTones >= 110 && v.abdominalExam.fetalHeartTones <= 160 ? 'Normal' : 'Abnormal'}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Leopold's Maneuvers</p>
                    <div className="space-y-1 text-sm">
                      <p>L1: {v.abdominalExam.leopoldsManeuvers.l1}</p>
                      <p>L2: {v.abdominalExam.leopoldsManeuvers.l2}</p>
                      <p>L3: {v.abdominalExam.leopoldsManeuvers.l3Presentation} ({v.abdominalExam.leopoldsManeuvers.l3Ballotable})</p>
                      <p>L4: {v.abdominalExam.leopoldsManeuvers.l4}</p>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Uterine Activity</p>
                    <p>{v.abdominalExam.uterineActivity || 'None'}</p>
                  </div>
                  {v.abdominalExam.cervicalDilation !== undefined && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-muted-foreground">Cervical Dilation</p>
                      <p>{v.abdominalExam.cervicalDilation} cm</p>
                    </div>
                  )}
                  {v.abdominalExam.cervicalEffacement !== undefined && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-muted-foreground">Cervical Effacement</p>
                      <p>{v.abdominalExam.cervicalEffacement}%</p>
                    </div>
                  )}
                  {v.abdominalExam.otherFindings && (
                    <div className="p-4 bg-gray-50 rounded-lg md:col-span-2">
                      <p className="text-sm text-muted-foreground">Other Findings</p>
                      <p>{v.abdominalExam.otherFindings}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">Not recorded (Doctor only)</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* C. Physical Exam */}
        <TabsContent value="pe">
          <Card>
            <CardContent>
              {v.otherPhysicalExam ? (
                <div className="space-y-3">
                  {[
                    { key: 'skinAndNails', label: 'Skin and Nails' },
                    { key: 'heent', label: 'HEENT' },
                    { key: 'cardiovascular', label: 'Cardiovascular' },
                    { key: 'chestAndLungs', label: 'Chest and Lungs' },
                    { key: 'pelvic', label: 'Pelvic' },
                    { key: 'extremities', label: 'Extremities' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border">
                      <span className="font-medium">{item.label}</span>
                      <Badge variant={v.otherPhysicalExam[item.key as keyof typeof v.otherPhysicalExam] === 'unremarkable' ? 'success' : 'warning'}>
                        {v.otherPhysicalExam[item.key as keyof typeof v.otherPhysicalExam] === 'unremarkable' ? 'Unremarkable' : 'With Findings'}
                      </Badge>
                    </div>
                  ))}
                  {v.otherPhysicalExam.skinAndNailsDetails && <p className="text-sm text-muted-foreground">Skin: {v.otherPhysicalExam.skinAndNailsDetails}</p>}
                  {v.otherPhysicalExam.heentDetails && <p className="text-sm text-muted-foreground">HEENT: {v.otherPhysicalExam.heentDetails}</p>}
                  {v.otherPhysicalExam.cardiovascularDetails && <p className="text-sm text-muted-foreground">CV: {v.otherPhysicalExam.cardiovascularDetails}</p>}
                  {v.otherPhysicalExam.chestAndLungsDetails && <p className="text-sm text-muted-foreground">Chest: {v.otherPhysicalExam.chestAndLungsDetails}</p>}
                  {v.otherPhysicalExam.pelvicDetails && <p className="text-sm text-muted-foreground">Pelvic: {v.otherPhysicalExam.pelvicDetails}</p>}
                  {v.otherPhysicalExam.extremitiesDetails && <p className="text-sm text-muted-foreground">Extremities: {v.otherPhysicalExam.extremitiesDetails}</p>}
                </div>
              ) : (
                <p className="text-muted-foreground">Not recorded (Doctor only)</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* D. Diagnosis */}
        <TabsContent value="diagnosis">
          <Card>
            <CardHeader>
              <CardTitle>Section D. Diagnosis and Risk Classification</CardTitle>
            </CardHeader>
            <CardContent>
              {canEditClinicalSections ? (
                <div className="space-y-4">
                  {v.status === 'endorsed' && (
                    <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                      Saving a correction will clear the current physician endorsement and require re-endorsement.
                    </p>
                  )}
                  <SelectField
                    label="Risk classification *"
                    placeholder="Select risk classification"
                    options={[
                      { value: 'low_risk', label: 'Low Risk' },
                      { value: 'high_risk', label: 'High Risk' },
                    ]}
                    value={riskClassification}
                    onChange={(event) => {
                      const value = event.target.value;
                      setRiskClassification(value === 'high_risk' ? 'high_risk' : value === 'low_risk' ? 'low_risk' : '');
                    }}
                  />
                  <Textarea
                    label="Diagnosis *"
                    value={diagnosisText}
                    onChange={(event) => setDiagnosisText(event.target.value)}
                    rows={4}
                  />
                  <Textarea
                    label="High-risk factors (one per line)"
                    value={highRiskFactorsText}
                    onChange={(event) => setHighRiskFactorsText(event.target.value)}
                    rows={3}
                  />
                  <Button
                    onClick={saveDiagnosis}
                    disabled={clinicalSectionsMutation.isPending}
                    loading={clinicalSectionsMutation.isPending}
                  >
                    Save Section D
                  </Button>
                </div>
              ) : v.diagnosis ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-4 rounded-lg border">
                    <Badge variant={v.diagnosis.riskClassification === 'high_risk' ? 'destructive' : 'success'} className="text-lg px-4 py-2">
                      {v.diagnosis.riskClassification === 'high_risk' ? 'HIGH RISK' : 'LOW RISK'}
                    </Badge>
                    {v.diagnosis.doctorOverride && <Badge variant="warning">Doctor Override</Badge>}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Diagnosis</p>
                    <p className="font-medium">{v.diagnosis.diagnosisText || 'Not specified'}</p>
                  </div>
                  {v.diagnosis.highRiskFactors.length > 0 && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">High Risk Factors Identified</p>
                      <div className="flex flex-wrap gap-2">
                        {v.diagnosis.highRiskFactors.map((factor, i) => (
                          <Badge key={i} variant="destructive">{factor}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">Not recorded (Doctor only)</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* E. Plans */}
        <TabsContent value="plans">
          <Card>
            <CardHeader>
              <CardTitle>Section E. Plans and/or Referrals</CardTitle>
            </CardHeader>
            <CardContent>
              {canEditClinicalSections ? (
                <div className="space-y-4">
                  {v.status === 'endorsed' && (
                    <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                      Saving a correction will clear the current physician endorsement and require re-endorsement.
                    </p>
                  )}
                  <div className="grid gap-4 md:grid-cols-2">
                    <Textarea
                      label="Labs needed (one per line)"
                      value={labsNeededText}
                      onChange={(event) => setLabsNeededText(event.target.value)}
                      rows={4}
                    />
                    <Textarea
                      label="Medications (one per line)"
                      value={medicationsText}
                      onChange={(event) => setMedicationsText(event.target.value)}
                      rows={4}
                    />
                    <Textarea
                      label="Special instructions"
                      value={specialInstructions}
                      onChange={(event) => setSpecialInstructions(event.target.value)}
                      rows={4}
                    />
                    <Textarea
                      label="Referrals (one per line)"
                      value={referralsText}
                      onChange={(event) => setReferralsText(event.target.value)}
                      rows={4}
                    />
                  </div>
                  <Input
                    label="Follow-up schedule"
                    value={followUpSchedule}
                    onChange={(event) => setFollowUpSchedule(event.target.value)}
                  />
                  <Button
                    onClick={savePlans}
                    disabled={clinicalSectionsMutation.isPending}
                    loading={clinicalSectionsMutation.isPending}
                  >
                    Save Section E
                  </Button>
                </div>
              ) : v.plansReferrals ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Labs Needed</p>
                    <div className="flex flex-wrap gap-2">
                      {v.plansReferrals.labsNeeded.map((lab, i) => (
                        <Badge key={i} variant="outline">{lab}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Medications</p>
                    <p>{v.plansReferrals.medications.join(', ') || 'None'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Special Instructions</p>
                    <p>{v.plansReferrals.specialInstructions || 'None'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Referrals</p>
                    <p>{v.plansReferrals.referrals.join(', ') || 'None'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Follow-up Schedule</p>
                    <p>{v.plansReferrals.followUpSchedule || 'Not specified'}</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Not recorded (Doctor only)</p>
              )}
              
              {/* Signatures */}
              <Separator />
              <div className="grid gap-4 md:grid-cols-2">
                {v.seenByHcw && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-700 font-medium">Seen by Healthcare Worker</p>
                    <p className="font-medium">{v.seenByHcw.name}</p>
                    <p className="text-sm text-green-600">{formatDate(v.seenByHcw.timestamp)}</p>
                    {v.seenByHcw.signature && <div className="mt-2 border-t border-green-300 pt-2 text-xs text-green-500">Signature captured</div>}
                  </div>
                )}
                {v.endorsedByDoctor && (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-700 font-medium">Duly Endorsed by Physician</p>
                    <p className="font-medium">{v.endorsedByDoctor.name}</p>
                    {v.endorsedByDoctor.licensePtrNumber && <p className="text-sm text-blue-600">License/PTR: {v.endorsedByDoctor.licensePtrNumber}</p>}
                    <p className="text-sm text-blue-600">{formatDate(v.endorsedByDoctor.timestamp)}</p>
                    {v.endorsedByDoctor.signature && <div className="mt-2 border-t border-blue-300 pt-2 text-xs text-blue-500">Signature captured</div>}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <Dialog open={endorseDialogOpen} onOpenChange={setEndorseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Endorse ANC Visit {v.visitNumber}</DialogTitle>
            <DialogDescription>
              Confirm your review by typing your name as your electronic signature. This endorsement will be saved to the visit record.
            </DialogDescription>
          </DialogHeader>
          <Input
            label="Doctor's electronic signature"
            value={signature}
            onChange={(event) => setSignature(event.target.value)}
            autoComplete="name"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEndorseDialogOpen(false)} disabled={endorseMutation.isPending}>
              Cancel
            </Button>
            <Button
              onClick={() => endorseMutation.mutate(signature.trim())}
              disabled={!signature.trim() || endorseMutation.isPending}
              loading={endorseMutation.isPending}
            >
              Endorse Visit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}