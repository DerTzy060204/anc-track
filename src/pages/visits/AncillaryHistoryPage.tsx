// Ancillary History Page

import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Eye, EyeOff, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { DatePickerInput } from '../../components/ui/date-picker';
import { SelectField } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { patientService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import { cn } from '../../lib/utils';
import { ROUTES } from '../../constants';
import type { AncillaryHistory } from '../../types';

// Add smoking/alcohol/substance options to constants
const SMOKING_OPTIONS = [
  { value: 'never', label: 'Never' },
  { value: 'secondhand', label: 'Secondhand smoke exposure' },
  { value: 'prior_pregnancy', label: 'Prior to pregnancy (quit)' },
  { value: 'current', label: 'Current smoker' },
  { value: 'vape', label: 'Vape user' },
] as const;

const ALCOHOL_OPTIONS = [
  { value: 'never', label: 'Never' },
  { value: 'prior', label: 'Prior to pregnancy' },
  { value: 'current', label: 'Current drinker' },
] as const;

const SUBSTANCE_OPTIONS = [
  { value: 'never', label: 'Never' },
  { value: 'history', label: 'History of use' },
  { value: 'current', label: 'Current user' },
] as const;

// Schemas
const oralHealthSchema = z.object({
  lastDentistVisit: z.string().optional(),
  proceduresLast6Months: z.string().optional(),
  procedures: z.object({
    oralProphylaxis: z.boolean(),
    cariesControlSdf: z.boolean(),
    fillingsResinGi: z.boolean(),
    none: z.boolean(),
  }).optional(),
});

const dietaryIntakeSchema = z.object({
  highSugar: z.boolean(),
  highFat: z.boolean(),
  highSalt: z.boolean(),
  lowFiber: z.boolean(),
  balancedDiet: z.boolean(),
});

const smokingSchema = z.object({
  status: z.enum(['never', 'secondhand', 'prior_pregnancy', 'current', 'vape']),
  dateStopped: z.string().optional(),
  vapeUser: z.boolean().optional(),
});

const alcoholSchema = z.object({
  status: z.enum(['never', 'prior', 'current']),
  details: z.string().optional(),
});

const substanceSchema = z.object({
  status: z.enum(['never', 'history', 'current']),
  substance: z.string().optional(),
  mode: z.string().optional(),
  amount: z.string().optional(),
  frequency: z.string().optional(),
});

const mentalHealthSchema = z.object({
  historyIpv: z.boolean(),
  currentIpv: z.boolean(),
  historyPsychologicalDisturbance: z.boolean(),
  details: z.string().optional(),
});

const personalSocialSchema = z.object({
  oralHealth: oralHealthSchema,
  dietaryIntake: dietaryIntakeSchema,
  smoking: smokingSchema,
  alcohol: alcoholSchema,
  substanceUse: substanceSchema,
  mentalHealthTrauma: mentalHealthSchema,
});

const familyHistorySchema = z.object({
  birthDefects: z.boolean(),
  birthDefectsDetails: z.string().optional(),
  infectiousContacts: z.object({
    tb: z.boolean(),
    leprosy: z.boolean(),
    others: z.string().optional(),
  }),
  conditions: z.object({
    hypertension: z.boolean(),
    stroke: z.boolean(),
    heartDisease: z.boolean(),
    highCholesterol: z.boolean(),
    earlyHeartAttack: z.boolean(),
    diabetes: z.boolean(),
    mentalNeurologicalSubstance: z.boolean(),
    cancer: z.boolean(),
    cancerDetails: z.string().optional(),
  }),
});

const pastMedicalConditionSchema = z.object({
  condition: z.string(),
  hasCondition: z.boolean(),
  details: z.string().optional(),
});

const pastMedicalHistorySchema = z.record(z.string(), pastMedicalConditionSchema);

const ancillaryHistorySchema = z.object({
  personalSocial: personalSocialSchema,
  familyHistory: familyHistorySchema,
  pastMedicalHistory: pastMedicalHistorySchema,
});

type AncillaryHistoryFormData = z.infer<typeof ancillaryHistorySchema>;

const defaultPastMedicalConditions = {
  allergies: { condition: 'Allergies', hasCondition: false, details: '' },
  anemia: { condition: 'Anemia', hasCondition: false, details: '' },
  asthma: { condition: 'Asthma', hasCondition: false, details: '' },
  autoimmune: { condition: 'Autoimmune Disease', hasCondition: false, details: '' },
  hepatitisB: { condition: 'Hepatitis B', hasCondition: false, details: '' },
  bleedingDisorders: { condition: 'Bleeding Disorders', hasCondition: false, details: '' },
  bloodTransfusion: { condition: 'Blood Transfusion', hasCondition: false, details: '' },
  cancer: { condition: 'Cancer', hasCondition: false, details: '' },
  copd: { condition: 'COPD', hasCondition: false, details: '' },
  diabetes: { condition: 'Diabetes', hasCondition: false, details: '' },
  gallbladderStones: { condition: 'Gallbladder Stones', hasCondition: false, details: '' },
  abdominalSurgery: { condition: 'Abdominal Surgery', hasCondition: false, details: '' },
  heartDisease: { condition: 'Heart Disease', hasCondition: false, details: '' },
  hypertension: { condition: 'Hypertension', hasCondition: false, details: '' },
  kidneyUti: { condition: 'Kidney/UTI', hasCondition: false, details: '' },
  malaria: { condition: 'Malaria', hasCondition: false, details: '' },
  mentalNeurological: { condition: 'Mental/Neurological/Substance Use', hasCondition: false, details: '' },
  thyroid: { condition: 'Thyroid Disorder', hasCondition: false, details: '' },
  tuberculosis: { condition: 'Tuberculosis', hasCondition: false, details: '' },
  others: { condition: 'Others', hasCondition: false, details: '' },
};

const EMPTY_ANCILLARY_VALUES: AncillaryHistoryFormData = {
  personalSocial: {
    oralHealth: {
      lastDentistVisit: '',
      proceduresLast6Months: '',
      procedures: {
        oralProphylaxis: false,
        cariesControlSdf: false,
        fillingsResinGi: false,
        none: false,
      },
    },
    dietaryIntake: { highSugar: false, highFat: false, highSalt: false, lowFiber: false, balancedDiet: true },
    smoking: { status: 'never', vapeUser: false },
    alcohol: { status: 'never' },
    substanceUse: { status: 'never' },
    mentalHealthTrauma: { historyIpv: false, currentIpv: false, historyPsychologicalDisturbance: false },
  },
  familyHistory: {
    birthDefects: false,
    infectiousContacts: { tb: false, leprosy: false, others: '' },
    conditions: {
      hypertension: false,
      stroke: false,
      heartDisease: false,
      highCholesterol: false,
      earlyHeartAttack: false,
      diabetes: false,
      mentalNeurologicalSubstance: false,
      cancer: false,
      cancerDetails: '',
    },
  },
  pastMedicalHistory: defaultPastMedicalConditions,
};

function mergeAncillaryValues(history?: AncillaryHistory): AncillaryHistoryFormData {
  return {
    personalSocial: {
      ...EMPTY_ANCILLARY_VALUES.personalSocial,
      ...history?.personalSocial,
      oralHealth: {
        ...EMPTY_ANCILLARY_VALUES.personalSocial.oralHealth,
        ...history?.personalSocial?.oralHealth,
        procedures: {
          ...EMPTY_ANCILLARY_VALUES.personalSocial.oralHealth.procedures,
          ...history?.personalSocial?.oralHealth?.procedures,
        },
      },
      dietaryIntake: {
        ...EMPTY_ANCILLARY_VALUES.personalSocial.dietaryIntake,
        ...history?.personalSocial?.dietaryIntake,
      },
      smoking: {
        ...EMPTY_ANCILLARY_VALUES.personalSocial.smoking,
        ...history?.personalSocial?.smoking,
      },
      alcohol: {
        ...EMPTY_ANCILLARY_VALUES.personalSocial.alcohol,
        ...history?.personalSocial?.alcohol,
      },
      substanceUse: {
        ...EMPTY_ANCILLARY_VALUES.personalSocial.substanceUse,
        ...history?.personalSocial?.substanceUse,
      },
      mentalHealthTrauma: {
        ...EMPTY_ANCILLARY_VALUES.personalSocial.mentalHealthTrauma,
        ...history?.personalSocial?.mentalHealthTrauma,
      },
    },
    familyHistory: {
      ...EMPTY_ANCILLARY_VALUES.familyHistory,
      ...history?.familyHistory,
      infectiousContacts: {
        ...EMPTY_ANCILLARY_VALUES.familyHistory.infectiousContacts,
        ...history?.familyHistory?.infectiousContacts,
        others: typeof history?.familyHistory?.infectiousContacts?.others === 'string'
          ? history.familyHistory.infectiousContacts.others
          : '',
      },
      conditions: {
        ...EMPTY_ANCILLARY_VALUES.familyHistory.conditions,
        ...history?.familyHistory?.conditions,
      },
    },
    pastMedicalHistory: {
      ...EMPTY_ANCILLARY_VALUES.pastMedicalHistory,
      ...history?.pastMedicalHistory,
    },
  };
}

export function AncillaryHistoryPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isRole } = useAuthStore();
  const isPatient = isRole('patient');
  const [showSensitive, setShowSensitive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const patientQuery = useQuery({
    queryKey: ['patient', 'detail', patientId],
    queryFn: async () => {
      if (!patientId) throw new Error('Patient ID is missing.');
      const response = await patientService.getById(patientId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Patient not found.');
      }
      return response.data;
    },
    enabled: !!patientId,
  });
  
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
  } = useForm<AncillaryHistoryFormData>({
    resolver: zodResolver(ancillaryHistorySchema),
    defaultValues: EMPTY_ANCILLARY_VALUES,
    mode: 'onChange',
  });

  useEffect(() => {
    if (patientQuery.data) reset(mergeAncillaryValues(patientQuery.data.ancillaryHistory));
  }, [patientQuery.data, reset]);
  
  const onSubmit = async (data: AncillaryHistoryFormData) => {
    setIsSubmitting(true);
    try {
      if (!patientId) throw new Error('Patient ID is missing.');
      if (!user?.id) throw new Error('Your user session is unavailable. Please sign in again.');
      const result = await patientService.update(
        patientId,
        { ancillaryHistory: data },
        user.id,
      );
      if (!result.success || !result.data) {
        throw new Error(result.error || 'Unable to save ancillary history.');
      }
      await queryClient.invalidateQueries({ queryKey: ['patient', 'detail', patientId] });
      await queryClient.invalidateQueries({ queryKey: ['patient', patientId] });
      toast({ title: 'Ancillary history saved successfully' });
      navigate(`/patients/${patientId}`);
    } catch (error) {
      toast({
        title: 'Failed to save ancillary history',
        description: error instanceof Error ? error.message : 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const sensitiveFields = ['mentalHealthTrauma', 'substanceUse', 'alcohol', 'smoking'];
  const isSensitiveField = (fieldName: string) => sensitiveFields.some(f => fieldName.includes(f));
  
  const shouldMask = (fieldName: string) => {
    if (!isPatient) return false;
    return isSensitiveField(fieldName) && !showSensitive;
  };

  if (patientQuery.isLoading) {
    return <div className="p-6 text-sm text-muted-foreground">Loading ancillary history...</div>;
  }
  if (patientQuery.isError || !patientQuery.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unable to load ancillary history</CardTitle>
          <CardDescription>
            {patientQuery.error instanceof Error
              ? patientQuery.error.message
              : 'Patient information is unavailable.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Ancillary History</h1>
          <p className="text-muted-foreground">Personal, family, and past medical history</p>
        </div>
        <div className="flex items-center gap-2">
          {patientId && !isPatient && (
            <Button asChild type="button" variant="outline" size="sm">
              <Link to={ROUTES.REGISTRATION_ANCILLARY_PRINT.replace(':patientId', patientId)}>
                <Printer className="mr-2 h-4 w-4" />
                Print Forms
              </Link>
            </Button>
          )}
          {isPatient && (
            <Button type="button" variant="outline" size="sm" onClick={() => setShowSensitive(!showSensitive)}>
              {showSensitive ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
              {showSensitive ? 'Hide Sensitive' : 'Show Sensitive'}
            </Button>
          )}
          <Button type="submit" form="ancillary-form" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save History'}
          </Button>
        </div>
      </div>
      
      {isPatient && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="font-medium text-yellow-800">Sensitive Information Protection</p>
                <p className="text-sm text-yellow-700">
                  Mental health, IPV, substance use, and alcohol fields are masked by default.
                  Click "Show Sensitive" to view/edit them. Your privacy is protected.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      <form id="ancillary-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Tabs defaultValue="personal" className="space-y-4">
          <TabsList>
            <TabsTrigger value="personal">Personal/Social</TabsTrigger>
            <TabsTrigger value="family">Family History</TabsTrigger>
            <TabsTrigger value="medical">Past Medical History</TabsTrigger>
          </TabsList>
          
          {/* Personal/Social History */}
          <TabsContent value="personal">
            <Card>
              <CardHeader>
                <CardTitle>Personal & Social History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Oral Health */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-3">Oral Health</h4>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Controller
                      name="personalSocial.oralHealth.lastDentistVisit"
                      control={control}
                      render={({ field }) => (
                        <DatePickerInput
                          label="Last Dentist Visit"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          name={field.name}
                          maxDate={new Date()}
                        />
                      )}
                    />
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Received any of the following in the last 6 months</p>
                      {([
                        { key: 'oralProphylaxis', label: 'Oral prophylaxis' },
                        { key: 'cariesControlSdf', label: 'Caries control (SDF)' },
                        { key: 'fillingsResinGi', label: 'Fillings (resin / GI)' },
                        { key: 'none', label: 'None of the above' },
                      ] as const).map((item) => (
                        <Checkbox
                          key={item.key}
                          label={item.label}
                          checked={watch(`personalSocial.oralHealth.procedures.${item.key}`) || false}
                          onCheckedChange={(checked) => {
                            const selected = checked === true;
                            setValue(`personalSocial.oralHealth.procedures.${item.key}`, selected);
                            if (selected && item.key === 'none') {
                              setValue('personalSocial.oralHealth.procedures.oralProphylaxis', false);
                              setValue('personalSocial.oralHealth.procedures.cariesControlSdf', false);
                              setValue('personalSocial.oralHealth.procedures.fillingsResinGi', false);
                            } else if (selected) {
                              setValue('personalSocial.oralHealth.procedures.none', false);
                            }
                          }}
                        />
                      ))}
                      <Input
                        label="Other procedure (specify)"
                        {...register('personalSocial.oralHealth.proceduresLast6Months')}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Dietary Intake */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-3">Dietary Intake</h4>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    <Checkbox
                      label="High Sugar"
                      checked={watch('personalSocial.dietaryIntake.highSugar') || false}
                      onCheckedChange={(checked) => setValue('personalSocial.dietaryIntake.highSugar', checked === true)}
                    />
                    <Checkbox
                      label="High Fat"
                      checked={watch('personalSocial.dietaryIntake.highFat') || false}
                      onCheckedChange={(checked) => setValue('personalSocial.dietaryIntake.highFat', checked === true)}
                    />
                    <Checkbox
                      label="High Salt"
                      checked={watch('personalSocial.dietaryIntake.highSalt') || false}
                      onCheckedChange={(checked) => setValue('personalSocial.dietaryIntake.highSalt', checked === true)}
                    />
                    <Checkbox
                      label="Low Fiber"
                      checked={watch('personalSocial.dietaryIntake.lowFiber') || false}
                      onCheckedChange={(checked) => setValue('personalSocial.dietaryIntake.lowFiber', checked === true)}
                    />
                    <Checkbox
                      label="Balanced Diet (Pinggang Pinoy)"
                      checked={watch('personalSocial.dietaryIntake.balancedDiet') ?? false}
                      onCheckedChange={(checked) => setValue('personalSocial.dietaryIntake.balancedDiet', checked === true)}
                    />
                  </div>
                </div>
                
                {/* Smoking */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-3">Smoking</h4>
                  <SelectField
                    label="Status"
                    options={SMOKING_OPTIONS}
                    {...register('personalSocial.smoking.status')}
                  />
                  {watch('personalSocial.smoking.status') === 'prior_pregnancy' && (
                    <Controller
                      name="personalSocial.smoking.dateStopped"
                      control={control}
                      render={({ field }) => (
                        <DatePickerInput
                          label="Date Stopped"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          name={field.name}
                          maxDate={new Date()}
                        />
                      )}
                    />
                  )}
                  <Checkbox
                    label="Vape User"
                    checked={watch('personalSocial.smoking.vapeUser') || false}
                    onCheckedChange={(checked) => setValue('personalSocial.smoking.vapeUser', checked === true)}
                  />
                </div>
                
                {/* Alcohol */}
                <div className={cn('p-4 bg-gray-50 rounded-lg', shouldMask('alcohol') && 'opacity-50')}>
                  <h4 className="font-medium mb-3">Alcohol</h4>
                  {shouldMask('alcohol') ? (
                    <div className="flex items-center gap-4 p-4 bg-gray-100 rounded">
                      <EyeOff className="h-5 w-5 text-muted-foreground" />
                      <span className="text-muted-foreground">This field is masked for privacy. Click "Show Sensitive" to view.</span>
                    </div>
                  ) : (
                    <>
                      <SelectField
                        label="Status"
                        options={ALCOHOL_OPTIONS}
                        {...register('personalSocial.alcohol.status')}
                      />
                      <Textarea
                        label="Details"
                        {...register('personalSocial.alcohol.details')}
                        rows={2}
                      />
                    </>
                  )}
                </div>
                
                {/* Substance Use */}
                <div className={cn('p-4 bg-gray-50 rounded-lg', shouldMask('substanceUse') && 'opacity-50')}>
                  <h4 className="font-medium mb-3">Substance Use</h4>
                  {shouldMask('substanceUse') ? (
                    <div className="flex items-center gap-4 p-4 bg-gray-100 rounded">
                      <EyeOff className="h-5 w-5 text-muted-foreground" />
                      <span className="text-muted-foreground">This field is masked for privacy. Click "Show Sensitive" to view.</span>
                    </div>
                  ) : (
                    <>
                      <SelectField
                        label="Status"
                        options={SUBSTANCE_OPTIONS}
                        {...register('personalSocial.substanceUse.status')}
                      />
                      <div className="grid gap-4 sm:grid-cols-4">
                        <Input label="Substance" {...register('personalSocial.substanceUse.substance')} />
                        <Input label="Mode of Use" {...register('personalSocial.substanceUse.mode')} />
                        <Input label="Amount" {...register('personalSocial.substanceUse.amount')} />
                        <Input label="Frequency" {...register('personalSocial.substanceUse.frequency')} />
                      </div>
                    </>
                  )}
                </div>
                
                {/* Mental Health / Trauma */}
                <div className={cn('p-4 bg-gray-50 rounded-lg', shouldMask('mentalHealthTrauma') && 'opacity-50')}>
                  <h4 className="font-medium mb-3">Mental Health & Traumatic Events</h4>
                  {shouldMask('mentalHealthTrauma') ? (
                    <div className="flex items-center gap-4 p-4 bg-gray-100 rounded">
                      <EyeOff className="h-5 w-5 text-muted-foreground" />
                      <span className="text-muted-foreground">This field is masked for privacy. Click "Show Sensitive" to view.</span>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <Checkbox
                          label="History of IPV / Gender-based Violence"
                          checked={watch('personalSocial.mentalHealthTrauma.historyIpv') || false}
                          onCheckedChange={(checked) => setValue('personalSocial.mentalHealthTrauma.historyIpv', checked === true)}
                        />
                        <Checkbox
                          label="Current IPV"
                          checked={watch('personalSocial.mentalHealthTrauma.currentIpv') || false}
                          onCheckedChange={(checked) => setValue('personalSocial.mentalHealthTrauma.currentIpv', checked === true)}
                        />
                        <Checkbox
                          label="History of Psychological or Mood Disturbance"
                          checked={watch('personalSocial.mentalHealthTrauma.historyPsychologicalDisturbance') || false}
                          onCheckedChange={(checked) => setValue('personalSocial.mentalHealthTrauma.historyPsychologicalDisturbance', checked === true)}
                        />
                      </div>
                      <Textarea
                        label="Details"
                        {...register('personalSocial.mentalHealthTrauma.details')}
                        rows={2}
                      />
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Family History */}
          <TabsContent value="family">
            <Card>
              <CardHeader>
                <CardTitle>Family History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-3">Birth Defects</h4>
                  <Checkbox
                    label="History of birth defects in family"
                    checked={watch('familyHistory.birthDefects') || false}
                    onCheckedChange={(checked) => setValue('familyHistory.birthDefects', checked === true)}
                  />
                  {watch('familyHistory.birthDefects') && (
                    <Textarea
                      label="Details"
                      {...register('familyHistory.birthDefectsDetails')}
                      rows={2}
                    />
                  )}
                </div>
                
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-3">Infectious Household Contacts</h4>
                  <div className="space-y-2">
                    <Checkbox
                      label="Tuberculosis (TB)"
                      checked={watch('familyHistory.infectiousContacts.tb') || false}
                      onCheckedChange={(checked) => setValue('familyHistory.infectiousContacts.tb', checked === true)}
                    />
                    <Checkbox
                      label="Leprosy"
                      checked={watch('familyHistory.infectiousContacts.leprosy') || false}
                      onCheckedChange={(checked) => setValue('familyHistory.infectiousContacts.leprosy', checked === true)}
                    />
                    <Input
                      label="Others (specify)"
                      {...register('familyHistory.infectiousContacts.others')}
                    />
                  </div>
                </div>
                
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-3">Conditions Among First-Degree Relatives</h4>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {([
                      { key: 'hypertension', label: 'Hypertension' },
                      { key: 'stroke', label: 'Stroke' },
                      { key: 'heartDisease', label: 'Heart Disease' },
                      { key: 'highCholesterol', label: 'High Cholesterol' },
                      { key: 'earlyHeartAttack', label: 'Heart attack (<55 M, <60 F)' },
                      { key: 'diabetes', label: 'Diabetes' },
                      { key: 'mentalNeurologicalSubstance', label: 'Mental/Neurological/Substance Use' },
                      { key: 'cancer', label: 'Cancer' },
                    ] as const).map((item) => (
                      <div key={item.key}>
                        <Checkbox
                          label={item.label}
                          checked={watch(`familyHistory.conditions.${item.key}`) || false}
                          onCheckedChange={(checked) => setValue(`familyHistory.conditions.${item.key}`, checked === true)}
                        />
                        {item.key === 'cancer' && watch('familyHistory.conditions.cancer') && (
                          <Input
                            label="Cancer, specify"
                            {...register('familyHistory.conditions.cancerDetails')}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Past Medical History */}
          <TabsContent value="medical">
            <Card>
              <CardHeader>
                <CardTitle>Past Medical History</CardTitle>
                <CardDescription>Check all that apply and provide details (medications, year of surgery/injury)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(defaultPastMedicalConditions).map(([key, condition]) => (
                    <div key={key} className="p-4 border rounded-lg">
                      <div className="flex items-start gap-2">
                        <Checkbox
                          checked={watch(`pastMedicalHistory.${key}.hasCondition`) || false}
                          onCheckedChange={(checked) => setValue(`pastMedicalHistory.${key}.hasCondition`, checked === true)}
                        />
                        <label className="font-medium cursor-pointer flex-1">{condition.condition}</label>
                      </div>
                      {watch(`pastMedicalHistory.${key}.hasCondition`) && (
                        <Textarea
                          label="Details (medications, year of surgery/injury)"
                          {...register(`pastMedicalHistory.${key}.details`)}
                          rows={2}
                          className="mt-2"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" form="ancillary-form" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Ancillary History'}
          </Button>
        </div>
      </form>
    </div>
  );
}
