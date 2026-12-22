// Section A: OB-Gyne History Page

import { Link, useParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Controller, useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, AlertTriangle, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { DatePickerInput } from '../../components/ui/date-picker';
import { SelectField } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Separator } from '../../components/ui/separator';
import { patientService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import type { OBGyneHistory } from '../../types';
import {
  PAP_SMEAR_METHOD_OPTIONS,
  DELIVERY_TYPE_OPTIONS,
  BIRTH_ATTENDANT_OPTIONS,
  CONTRACEPTIVE_METHODS,
  BLOOD_TYPE_OPTIONS,
  ROUTES,
} from '../../constants';

// Schemas
const pregnancyTestSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  result: z.enum(['positive', 'negative']),
});

const bloodTypingSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  result: z.string().min(1, 'Result is required'),
});

const menstrualSchema = z.object({
  menarcheAge: z.number().min(8).max(20).optional(),
  menarcheYear: z.number().min(1950).max(2030).optional(),
  lmp: z.string().min(1, 'LMP is required'),
  duration: z.enum(['leq_7', 'gt_7']),
  cycle: z.enum(['lt_21', '21_35', 'gt_35']),
  flowPadsPerDay: z.number().min(1).max(20).optional(),
  flowSoakingMoreThanUsual: z.boolean(),
  pastMenstrualPeriod: z.string().optional(),
  dysmenorrhea: z.enum(['none', 'mild_moderate', 'severe']),
});

const gynecologicSchema = z.object({
  lastPapSmearDate: z.string().optional(),
  papSmearMethod: z.enum(['papsmear', 'via', 'hpv_dna', 'other']).optional(),
  papSmearMethodOther: z.string().optional(),
  findings: z.enum(['normal', 'abnormal']),
  findingsDetails: z.string().optional(),
  otherGynecologicDisease: z.string().optional(),
});

const obstetricEntrySchema = z.object({
  id: z.string(),
  year: z.number().min(1950).max(2030),
  placeOfDelivery: z.string().min(1, 'Place is required'),
  typeOfDelivery: z.enum(['nsd', 'cs', 'vbac', 'forceps', 'vacuum', 'breech', 'other']),
  typeOfDeliveryOther: z.string().optional(),
  birthAttendant: z.enum(['doctor', 'nurse', 'midwife', 'hilot', 'other']),
  birthAttendantOther: z.string().optional(),
  birthWeight: z.number().min(500).max(6000).optional(),
  complicationsDetails: z.string().optional(),
});

const immunizationSchema = z.object({
  hepB: z.string().optional(),
  hpv: z.string().optional(),
  covid19: z.string().optional(),
  tetanusToxoid: z.string().optional(),
  inactivatedInfluenza: z.string().optional(),
  others: z.string().optional(),
});

const sexualSchema = z.object({
  ageAtFirstContact: z.number().min(10).max(50).optional(),
  riskBehaviors: z.object({
    noCondom: z.boolean(),
    analSex: z.boolean(),
    multiplePartners: z.boolean(),
    highRiskPartner: z.boolean(),
    partnerInjectsDrugs: z.boolean(),
    earlyCoitarche: z.boolean(),
    none: z.boolean(),
  }),
  stiHistory: z.enum(['none', 'sti', 'hiv_aids']),
  stiDetails: z.string().optional(),
});

const contraceptiveMethodsSchema = z.object({
  pills: z.boolean(),
  implants: z.boolean(),
  injectables: z.boolean(),
  iud: z.boolean(),
  condoms: z.boolean(),
  tubalLigation: z.boolean(),
  vasectomy: z.boolean(),
  others: z.boolean(),
  othersDetails: z.string().optional(),
});

const contraceptiveSchema = z.object({
  noContraceptiveUse: z.boolean(),
  wantsToStartAfterBirth: z.boolean(),
  doesNotWantContraceptive: z.boolean(),
  withContraceptiveUse: z.boolean(),
  preferredMethods: contraceptiveMethodsSchema.optional(),
  methods: contraceptiveMethodsSchema.optional(),
});

const sectionASchema = z.object({
  pregnancyTest: pregnancyTestSchema,
  bloodTyping: bloodTypingSchema,
  edd: z.string().min(1, 'EDD is required'),
  gravida: z.number().min(1).max(20),
  para: z.number().min(0).max(20),
  term: z.number().min(0).max(20),
  preterm: z.number().min(0).max(20),
  abortion: z.number().min(0).max(20),
  living: z.number().min(0).max(20),
  menstrual: menstrualSchema,
  gynecologic: gynecologicSchema,
  obstetric: z.array(obstetricEntrySchema),
  immunization: immunizationSchema,
  sexual: sexualSchema,
  contraceptive: contraceptiveSchema,
  riskFlags: z.array(z.string()).optional(),
});

type SectionAFormData = z.infer<typeof sectionASchema>;

const EMPTY_SECTION_A_VALUES: SectionAFormData = {
  pregnancyTest: { date: '', result: 'positive' },
  bloodTyping: { date: '', result: '' },
  edd: '',
  gravida: 1,
  para: 0,
  term: 0,
  preterm: 0,
  abortion: 0,
  living: 0,
  menstrual: {
    lmp: '',
    duration: 'leq_7',
    cycle: '21_35',
    flowSoakingMoreThanUsual: false,
    dysmenorrhea: 'none',
  },
  gynecologic: { findings: 'normal' },
  obstetric: [],
  immunization: {},
  sexual: {
    riskBehaviors: {
      noCondom: false,
      analSex: false,
      multiplePartners: false,
      highRiskPartner: false,
      partnerInjectsDrugs: false,
      earlyCoitarche: false,
      none: true,
    },
    stiHistory: 'none',
  },
  contraceptive: {
    noContraceptiveUse: true,
    wantsToStartAfterBirth: false,
    doesNotWantContraceptive: false,
    withContraceptiveUse: false,
    preferredMethods: {
      pills: false,
      implants: false,
      injectables: false,
      iud: false,
      condoms: false,
      tubalLigation: false,
      vasectomy: false,
      others: false,
    },
    methods: {
      pills: false,
      implants: false,
      injectables: false,
      iud: false,
      condoms: false,
      tubalLigation: false,
      vasectomy: false,
      others: false,
    },
  },
  riskFlags: [],
};

const SEXUAL_RISK_BEHAVIORS = [
  { key: 'noCondom', label: 'Sex without condom' },
  { key: 'analSex', label: 'Anal sex' },
  { key: 'multiplePartners', label: 'Multiple partners' },
  { key: 'highRiskPartner', label: 'High-risk partner' },
  { key: 'partnerInjectsDrugs', label: 'Partner who injects drugs' },
  { key: 'earlyCoitarche', label: 'Early coitarche' },
  { key: 'none', label: 'None of the above' },
] as const;

const CONTRACEPTIVE_METHOD_FIELDS = {
  pills: 'pills',
  implants: 'implants',
  injectables: 'injectables',
  iud: 'iud',
  condoms: 'condoms',
  tubal_ligation: 'tubalLigation',
  vasectomy: 'vasectomy',
  others: 'others',
} as const;

const parseOptionalNumber = (value: string) => (value === '' ? undefined : Number(value));

function calculateEddFromLmp(lmp: string): string {
  if (!lmp) return '';
  const date = new Date(`${lmp}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  date.setDate(date.getDate() + 280);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function mergeSectionAValues(values: Partial<SectionAFormData> | OBGyneHistory): SectionAFormData {
  return {
    ...EMPTY_SECTION_A_VALUES,
    ...values,
    pregnancyTest: { ...EMPTY_SECTION_A_VALUES.pregnancyTest, ...values.pregnancyTest },
    bloodTyping: { ...EMPTY_SECTION_A_VALUES.bloodTyping, ...values.bloodTyping },
    menstrual: { ...EMPTY_SECTION_A_VALUES.menstrual, ...values.menstrual },
    gynecologic: { ...EMPTY_SECTION_A_VALUES.gynecologic, ...values.gynecologic },
    immunization: { ...EMPTY_SECTION_A_VALUES.immunization, ...values.immunization },
    sexual: {
      ...EMPTY_SECTION_A_VALUES.sexual,
      ...values.sexual,
      riskBehaviors: {
        ...EMPTY_SECTION_A_VALUES.sexual.riskBehaviors,
        ...values.sexual?.riskBehaviors,
      },
    },
    contraceptive: {
      ...EMPTY_SECTION_A_VALUES.contraceptive,
      ...values.contraceptive,
      preferredMethods: {
        ...EMPTY_SECTION_A_VALUES.contraceptive.preferredMethods,
        ...values.contraceptive?.preferredMethods,
      },
      methods: {
        ...EMPTY_SECTION_A_VALUES.contraceptive.methods,
        ...values.contraceptive?.methods,
      },
    },
    obstetric: values.obstetric ?? EMPTY_SECTION_A_VALUES.obstetric,
    riskFlags: values.riskFlags ?? EMPTY_SECTION_A_VALUES.riskFlags,
  };
}

export function SectionAPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const patientQuery = useQuery({
    queryKey: ['patient', patientId],
    queryFn: async () => {
      if (!patientId) throw new Error('Patient ID is missing.');
      const result = await patientService.getById(patientId);
      if (!result.success || !result.data) throw new Error(result.error || 'Patient not found.');
      return result.data;
    },
    enabled: !!patientId,
  });
  
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<SectionAFormData>({
    resolver: zodResolver(sectionASchema),
    defaultValues: EMPTY_SECTION_A_VALUES,
    mode: 'onChange',
  });

  useEffect(() => {
    if (patientQuery.data?.obGyneHistory) {
      reset(mergeSectionAValues(patientQuery.data.obGyneHistory));
    }
  }, [patientQuery.data, reset]);
  
  const { fields: obstetricEntries, append: addObstetricEntry, remove: removeObstetricEntry } = useFieldArray({
    control,
    name: 'obstetric',
  });

  const lmp = watch('menstrual.lmp');
  useEffect(() => {
    if (lmp) setValue('edd', calculateEddFromLmp(lmp), { shouldValidate: true });
  }, [lmp, setValue]);

  const sectionAValues = watch();
  const riskFlags = useMemo(() => {
    const flags: string[] = [];
    const age = patientQuery.data?.info.age;
    if (typeof age === 'number' && age >= 35) flags.push('advanced_maternal_age');
    if (typeof age === 'number' && age <= 19) flags.push('adolescent_pregnancy');
    if (sectionAValues.sexual?.riskBehaviors) {
      if (sectionAValues.sexual.riskBehaviors.noCondom) flags.push('no_condom');
      if (sectionAValues.sexual.riskBehaviors.analSex) flags.push('anal_sex');
      if (sectionAValues.sexual.riskBehaviors.multiplePartners) flags.push('multiple_partners');
      if (sectionAValues.sexual.riskBehaviors.highRiskPartner) flags.push('high_risk_partner');
      if (sectionAValues.sexual.riskBehaviors.partnerInjectsDrugs) flags.push('partner_injects_drugs');
      if (sectionAValues.sexual.riskBehaviors.earlyCoitarche) flags.push('early_coitarche');
    }
    if (sectionAValues.sexual?.stiHistory && sectionAValues.sexual.stiHistory !== 'none') flags.push('sti_hiv_history');
    if (sectionAValues.gynecologic?.findings === 'abnormal') flags.push('abnormal_pap_finding');
    if (sectionAValues.abortion >= 3) flags.push('multiple_miscarriages');
    if (sectionAValues.term === 0 && sectionAValues.gravida >= 2) flags.push('previous_preterm_or_termination');
    return [...new Set(flags)];
  }, [patientQuery.data, sectionAValues]);
  
  const onSubmit = async (data: SectionAFormData) => {
    setIsSubmitting(true);
    try {
      if (!patientId) throw new Error('Patient ID is missing.');
      if (data.para !== data.term + data.preterm) {
        throw new Error('Para must equal Term plus Preterm.');
      }
      if (data.living > data.term + data.preterm) {
        throw new Error('Living children cannot exceed Term plus Preterm births.');
      }
      if (data.abortion > data.gravida) {
        throw new Error('Abortion count cannot exceed Gravida.');
      }
      const result = await patientService.update(patientId, {
        obGyneHistory: { ...data, riskFlags },
      }, user?.id || '');
      if (!result.success || !result.data) {
        throw new Error(result.error || 'Unable to save Section A history.');
      }
      toast({ title: 'Section A saved successfully' });
      navigate(`/patients/${patientId}`);
    } catch (error) {
      toast({
        title: 'Failed to save Section A',
        description: error instanceof Error ? error.message : 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const addObstetric = () => {
    addObstetricEntry({
      id: `ob_${Date.now()}`,
      year: new Date().getFullYear(),
      placeOfDelivery: '',
      typeOfDelivery: 'nsd',
      birthAttendant: 'midwife',
      birthWeight: undefined,
      complicationsDetails: '',
    });
  };

  if (patientQuery.isLoading) {
    return <div className="p-6 text-sm text-muted-foreground">Loading patient history...</div>;
  }

  if (patientQuery.isError || !patientQuery.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unable to load Section A</CardTitle>
          <CardDescription>
            {patientQuery.error instanceof Error ? patientQuery.error.message : 'Patient information is unavailable.'}
          </CardDescription>
        </CardHeader>
        <CardContent><Button variant="outline" onClick={() => navigate(-1)}>Back</Button></CardContent>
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
          <h1 className="text-3xl font-bold text-gray-900">Section A: OB-Gyne History</h1>
          <p className="text-muted-foreground">Complete obstetric and gynecologic history</p>
        </div>
        <div className="flex items-center gap-2">
          {patientId && (
            <Button asChild variant="outline">
              <Link to={ROUTES.SECTION_A_PRINT.replace(':patientId', patientId)}>
                <Printer className="mr-2 h-4 w-4" />
                Print saved Section A
              </Link>
            </Button>
          )}
          <Button type="submit" form="section-a-form" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Section A'}
          </Button>
        </div>
      </div>
      
      <form id="section-a-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Tabs defaultValue="pregnancy" className="space-y-4">
          <TabsList>
            <TabsTrigger value="pregnancy">Pregnancy Test & Blood Typing</TabsTrigger>
            <TabsTrigger value="menstrual">Menstrual History</TabsTrigger>
            <TabsTrigger value="gynecologic">Gynecologic History</TabsTrigger>
            <TabsTrigger value="obstetric">Obstetric History</TabsTrigger>
            <TabsTrigger value="immunization">Immunization</TabsTrigger>
            <TabsTrigger value="sexual">Sexual History</TabsTrigger>
            <TabsTrigger value="contraceptive">Contraceptive History</TabsTrigger>
          </TabsList>
          
          {/* Pregnancy Test & Blood Typing */}
          <TabsContent value="pregnancy">
            <Card>
              <CardHeader>
                <CardTitle>Pregnancy Test</CardTitle>
                <CardDescription>Date and result of pregnancy test</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Controller
                    name="pregnancyTest.date"
                    control={control}
                    render={({ field }) => (
                      <DatePickerInput
                        label="Date"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        maxDate={new Date()}
                        error={errors.pregnancyTest?.date?.message}
                        required
                      />
                    )}
                  />
                  <Controller
                    name="pregnancyTest.result"
                    control={control}
                    render={({ field }) => (
                      <SelectField
                        label="Result *"
                        options={[
                          { value: 'positive', label: 'Positive' },
                          { value: 'negative', label: 'Negative' },
                        ]}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        error={errors.pregnancyTest?.result?.message}
                      />
                    )}
                  />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Blood Typing and RH Group</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Controller
                    name="bloodTyping.date"
                    control={control}
                    render={({ field }) => (
                      <DatePickerInput
                        label="Date"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        maxDate={new Date()}
                        error={errors.bloodTyping?.date?.message}
                        required
                      />
                    )}
                  />
                  <Controller
                    name="bloodTyping.result"
                    control={control}
                    render={({ field }) => (
                      <SelectField
                        label="Result *"
                        options={BLOOD_TYPE_OPTIONS.map(v => ({ value: v, label: v }))}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        error={errors.bloodTyping?.result?.message}
                      />
                    )}
                  />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>OB Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Controller
                    name="edd"
                    control={control}
                    render={({ field }) => (
                      <DatePickerInput
                        label="Expected Date of Delivery"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        error={errors.edd?.message}
                        required
                      />
                    )}
                  />
                  <Input
                    label="Gravida (G) *"
                    type="number"
                    min="1"
                    max="20"
                    {...register('gravida', { valueAsNumber: true })}
                    error={errors.gravida?.message}
                  />
                  <Input
                    label="Para (P) *"
                    type="number"
                    min="0"
                    max="20"
                    {...register('para', { valueAsNumber: true })}
                    error={errors.para?.message}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Input label="Term (T)" type="number" min="0" max="20" {...register('term', { valueAsNumber: true })} />
                  <Input label="Preterm (P)" type="number" min="0" max="20" {...register('preterm', { valueAsNumber: true })} />
                  <Input label="Abortion (A)" type="number" min="0" max="20" {...register('abortion', { valueAsNumber: true })} />
                  <Input label="Living (L)" type="number" min="0" max="20" {...register('living', { valueAsNumber: true })} />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Menstrual History */}
          <TabsContent value="menstrual">
            <Card>
              <CardHeader>
                <CardTitle>Menstrual History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Menarche Age"
                    type="number"
                    min="8"
                    max="20"
                    {...register('menstrual.menarcheAge', { setValueAs: parseOptionalNumber })}
                  />
                  <Input
                    label="Menarche Year"
                    type="number"
                    min="1950"
                    max="2030"
                    {...register('menstrual.menarcheYear', { setValueAs: parseOptionalNumber })}
                  />
                </div>
                
                <Separator />
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <Controller
                    name="menstrual.lmp"
                    control={control}
                    render={({ field }) => (
                      <DatePickerInput
                        label="First Day of Last Menstrual Period"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        maxDate={new Date()}
                        error={errors.menstrual?.lmp?.message}
                        required
                      />
                    )}
                  />
                  <Controller
                    name="menstrual.duration"
                    control={control}
                    render={({ field }) => (
                      <SelectField
                        label="Duration *"
                        options={[
                          { value: 'leq_7', label: '≤7 days' },
                          { value: 'gt_7', label: '>7 days' },
                        ]}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        error={errors.menstrual?.duration?.message}
                      />
                    )}
                  />
                </div>
                
                <div className="grid gap-4 sm:grid-cols-3">
                  <Controller
                    name="menstrual.cycle"
                    control={control}
                    render={({ field }) => (
                      <SelectField
                        label="Cycle *"
                        options={[
                          { value: 'lt_21', label: '<21 days' },
                          { value: '21_35', label: '21-35 days' },
                          { value: 'gt_35', label: '>35 days' },
                        ]}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        error={errors.menstrual?.cycle?.message}
                      />
                    )}
                  />
                  <Input
                    label="Flow (pads per day)"
                    type="number"
                    min="1"
                    max="20"
                    {...register('menstrual.flowPadsPerDay', { setValueAs: parseOptionalNumber })}
                  />
                  <Checkbox
                    label="Flow soaking more than usual"
                    checked={watch('menstrual.flowSoakingMoreThanUsual') || false}
                    onCheckedChange={(checked) => setValue('menstrual.flowSoakingMoreThanUsual', checked === true)}
                  />
                </div>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <Controller
                    name="menstrual.pastMenstrualPeriod"
                    control={control}
                    render={({ field }) => (
                      <DatePickerInput
                        label="Past Menstrual Period"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                      />
                    )}
                  />
                  <Controller
                    name="menstrual.dysmenorrhea"
                    control={control}
                    render={({ field }) => (
                      <SelectField
                        label="Dysmenorrhea *"
                        options={[
                          { value: 'none', label: 'None' },
                          { value: 'mild_moderate', label: 'Yes, Mild-Moderate' },
                          { value: 'severe', label: 'Yes, Severe' },
                        ]}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        error={errors.menstrual?.dysmenorrhea?.message}
                      />
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Gynecologic History */}
          <TabsContent value="gynecologic">
            <Card>
              <CardHeader>
                <CardTitle>Gynecologic History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Controller
                    name="gynecologic.lastPapSmearDate"
                    control={control}
                    render={({ field }) => (
                      <DatePickerInput
                        label="Last Pap Smear Date"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        maxDate={new Date()}
                      />
                    )}
                  />
                  <Controller
                    name="gynecologic.papSmearMethod"
                    control={control}
                    render={({ field }) => (
                      <SelectField
                        label="Method"
                        options={PAP_SMEAR_METHOD_OPTIONS}
                        name={field.name}
                        value={field.value || ''}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
                
                {watch('gynecologic.papSmearMethod') === 'other' && (
                  <Input label="Other Method" {...register('gynecologic.papSmearMethodOther')} />
                )}
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <Controller
                    name="gynecologic.findings"
                    control={control}
                    render={({ field }) => (
                      <SelectField
                        label="Findings *"
                        options={[
                          { value: 'normal', label: 'Normal' },
                          { value: 'abnormal', label: 'Abnormal' },
                        ]}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        error={errors.gynecologic?.findings?.message}
                      />
                    )}
                  />
                  {watch('gynecologic.findings') === 'abnormal' && (
                    <Textarea
                      label="Specify Findings"
                      {...register('gynecologic.findingsDetails')}
                    />
                  )}
                </div>
                
                <Textarea
                  label="Other Gynecologic Disease"
                  {...register('gynecologic.otherGynecologicDisease')}
                  rows={3}
                />
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Obstetric History */}
          <TabsContent value="obstetric">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Obstetric History</CardTitle>
                  <Button type="button" variant="outline" size="sm" onClick={addObstetric}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Pregnancy
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {obstetricEntries.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No obstetric entries yet. Click "Add Pregnancy" to add.</p>
                ) : (
                  <div className="space-y-4">
                    {obstetricEntries.map((entry, index) => (
                      <div key={entry.id} className="p-4 border rounded-lg space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">Pregnancy {index + 1}</h4>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => removeObstetricEntry(index)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                          <Input
                            label="Year *"
                            type="number"
                            min="1950"
                            max="2030"
                            {...register(`obstetric.${index}.year`, { valueAsNumber: true })}
                            error={errors.obstetric?.[index]?.year?.message}
                          />
                          <Input
                            label="Place of Delivery *"
                            {...register(`obstetric.${index}.placeOfDelivery`)}
                            error={errors.obstetric?.[index]?.placeOfDelivery?.message}
                          />
                          <Controller
                            name={`obstetric.${index}.typeOfDelivery`}
                            control={control}
                            render={({ field }) => (
                              <SelectField
                                label="Type of Delivery *"
                                options={DELIVERY_TYPE_OPTIONS}
                                name={field.name}
                                value={field.value}
                                onChange={field.onChange}
                                error={errors.obstetric?.[index]?.typeOfDelivery?.message}
                              />
                            )}
                          />
                          {watch(`obstetric.${index}.typeOfDelivery`) === 'other' && (
                            <Input
                              label="Specify"
                              {...register(`obstetric.${index}.typeOfDeliveryOther`)}
                            />
                          )}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-4">
                          <Controller
                            name={`obstetric.${index}.birthAttendant`}
                            control={control}
                            render={({ field }) => (
                              <SelectField
                                label="Birth Attendant *"
                                options={BIRTH_ATTENDANT_OPTIONS}
                                name={field.name}
                                value={field.value}
                                onChange={field.onChange}
                                error={errors.obstetric?.[index]?.birthAttendant?.message}
                              />
                            )}
                          />
                          {watch(`obstetric.${index}.birthAttendant`) === 'other' && (
                            <Input
                              label="Specify"
                              {...register(`obstetric.${index}.birthAttendantOther`)}
                            />
                          )}
                          <Input
                            label="Birth Weight (grams)"
                            type="number"
                            min="500"
                            max="6000"
                            {...register(`obstetric.${index}.birthWeight`, { setValueAs: parseOptionalNumber })}
                            error={errors.obstetric?.[index]?.birthWeight?.message}
                          />
                        </div>
                        <Textarea
                          label="Complications / Important Details"
                          {...register(`obstetric.${index}.complicationsDetails`)}
                          rows={2}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Immunization */}
          <TabsContent value="immunization">
            <Card>
              <CardHeader>
                <CardTitle>Immunization History</CardTitle>
                <CardDescription>Date of last vaccination</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {([
                    ['hepB', 'Hepatitis B'],
                    ['hpv', 'HPV'],
                    ['covid19', 'COVID-19'],
                    ['tetanusToxoid', 'Tetanus Toxoid'],
                    ['inactivatedInfluenza', 'Inactivated Influenza'],
                    ['others', 'Others'],
                  ] as const).map(([fieldName, label]) => (
                    <Controller
                      key={fieldName}
                      name={`immunization.${fieldName}`}
                      control={control}
                      render={({ field }) => (
                        <DatePickerInput
                          label={label}
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          name={field.name}
                          maxDate={new Date()}
                        />
                      )}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Sexual History */}
          <TabsContent value="sexual">
            <Card>
              <CardHeader>
                <CardTitle>Sexual History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <Input
                  label="Age at First Sexual Contact"
                  type="number"
                  min="10"
                  max="50"
                  {...register('sexual.ageAtFirstContact', { setValueAs: parseOptionalNumber })}
                />
                
                <Separator />
                
                <h4 className="font-medium">Risk Behaviors</h4>
                <div className="space-y-2">
                  {SEXUAL_RISK_BEHAVIORS.map((item) => (
                    <Checkbox
                      key={item.key}
                      label={item.label}
                      checked={watch(`sexual.riskBehaviors.${item.key}`) || false}
                      onCheckedChange={(checked) => setValue(`sexual.riskBehaviors.${item.key}`, checked === true)}
                    />
                  ))}
                </div>
                
                <Separator />
                
                <Controller
                  name="sexual.stiHistory"
                  control={control}
                  render={({ field }) => (
                    <SelectField
                      label="STI/HIV/AIDS History *"
                      options={[
                        { value: 'none', label: 'None' },
                        { value: 'sti', label: 'STI' },
                        { value: 'hiv_aids', label: 'HIV/AIDS' },
                      ]}
                      name={field.name}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.sexual?.stiHistory?.message}
                    />
                  )}
                />
                
                {watch('sexual.stiHistory') !== 'none' && (
                  <Textarea
                    label="Details"
                    {...register('sexual.stiDetails')}
                    rows={2}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Contraceptive History */}
          <TabsContent value="contraceptive">
            <Card>
              <CardHeader>
                <CardTitle>Contraceptive / Family Planning History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Checkbox
                    label="Without contraceptive use before current pregnancy"
                    checked={watch('contraceptive.noContraceptiveUse') || false}
                    onCheckedChange={(checked) => setValue('contraceptive.noContraceptiveUse', checked === true)}
                  />
                  {watch('contraceptive.noContraceptiveUse') && (
                    <div className="ml-6 space-y-2">
                      <Checkbox
                        label="Wants to start after birth"
                        checked={watch('contraceptive.wantsToStartAfterBirth') || false}
                        onCheckedChange={(checked) => {
                          const wantsToStart = checked === true;
                          setValue('contraceptive.wantsToStartAfterBirth', wantsToStart);
                          if (wantsToStart) setValue('contraceptive.doesNotWantContraceptive', false);
                        }}
                      />
                      <Checkbox
                        label="Does not want contraceptive"
                        checked={watch('contraceptive.doesNotWantContraceptive') || false}
                        onCheckedChange={(checked) => {
                          const doesNotWant = checked === true;
                          setValue('contraceptive.doesNotWantContraceptive', doesNotWant);
                          if (doesNotWant) setValue('contraceptive.wantsToStartAfterBirth', false);
                        }}
                      />
                      {watch('contraceptive.wantsToStartAfterBirth') && (
                        <div className="ml-6 space-y-2">
                          <h4 className="font-medium">Preferred contraceptive method</h4>
                          {CONTRACEPTIVE_METHODS.map((method) => (
                            <Checkbox
                              key={method.value}
                              label={method.label}
                              checked={watch(`contraceptive.preferredMethods.${CONTRACEPTIVE_METHOD_FIELDS[method.value]}`) || false}
                              onCheckedChange={(checked) => setValue(`contraceptive.preferredMethods.${CONTRACEPTIVE_METHOD_FIELDS[method.value]}`, checked === true)}
                            />
                          ))}
                          {watch('contraceptive.preferredMethods.others') && (
                            <Input
                              label="Others (specify)"
                              {...register('contraceptive.preferredMethods.othersDetails')}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                
                <Separator />
                
                <Checkbox
                  label="With contraceptive use before current pregnancy"
                  checked={watch('contraceptive.withContraceptiveUse') || false}
                  onCheckedChange={(checked) => setValue('contraceptive.withContraceptiveUse', checked === true)}
                />
                
                {watch('contraceptive.withContraceptiveUse') && (
                  <div className="ml-6 space-y-2">
                    <h4 className="font-medium">Methods Used</h4>
                    {CONTRACEPTIVE_METHODS.map((method) => (
                      <Checkbox
                        key={method.value}
                        label={method.label}
                        checked={watch(`contraceptive.methods.${CONTRACEPTIVE_METHOD_FIELDS[method.value]}`) || false}
                        onCheckedChange={(checked) => setValue(`contraceptive.methods.${CONTRACEPTIVE_METHOD_FIELDS[method.value]}`, checked === true)}
                      />
                    ))}
                    {watch('contraceptive.methods.others') && (
                      <Input
                        label="Others (specify)"
                        {...register('contraceptive.methods.othersDetails')}
                      />
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        
        {/* Risk Factors Summary */}
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              Risk Factor Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {riskFlags.length ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-yellow-900">
                  {riskFlags.length} potential risk {riskFlags.length === 1 ? 'factor' : 'factors'} detected:
                </p>
                <ul className="list-disc pl-5 text-sm text-yellow-800">
                  {riskFlags.map((flag) => <li key={flag}>{flag.replaceAll('_', ' ')}</li>)}
                </ul>
              </div>
            ) : (
              <p className="text-sm text-yellow-800">
                No automatic risk factors detected from the fields entered so far.
              </p>
            )}
          </CardContent>
        </Card>
        
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" form="section-a-form" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Section A'}
          </Button>
        </div>
      </form>
    </div>
  );
}