// Visit Wizard Page - Mobile-friendly step-by-step visit entry

import { useParams } from 'react-router-dom';
import { useState } from 'react';
import { useForm, type FieldPathByValue } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Save, Loader2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { SelectField } from '../../components/ui/select';
import { Checkbox } from '../../components/ui/checkbox';
import { Textarea } from '../../components/ui/textarea';
import { Progress } from '../../components/ui/progress';
import { Badge } from '../../components/ui/badge';
import { Separator } from '../../components/ui/separator';
import { visitService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import { ROUTES } from '../../constants';
import { calculateFundicHeightExpected, getFundicHeightStatus } from '../../lib/utils';
import { VITAL_SIGNS_RANGES } from '../../constants';

const STEPS = [
  { id: 'vitals', label: 'B.1 Vitals', icon: '💓' },
  { id: 'anthropometrics', label: 'B.2 Anthropometrics', icon: '⚖️' },
  { id: 'warning', label: 'B.3 Warning Signs', icon: '⚠️' },
  { id: 'ros', label: 'B.4 Review of Systems', icon: '🔍' },
];

const vitalsSchema = z.object({
  generalSurvey: z.object({
    conscious: z.boolean(),
    coherent: z.boolean(),
    notInCardiorespiratoryDistress: z.boolean(),
    others: z.string().optional(),
  }),
  vitalSigns: z.object({
    bpSystolic: z.number().min(50).max(250),
    bpDiastolic: z.number().min(30).max(150),
    heartRate: z.number().min(30).max(200),
    respiratoryRate: z.number().min(5).max(50),
    temperature: z.number().min(30).max(45),
    temperatureMethod: z.enum(['axillary', 'tympanic', 'infrared']),
    oxygenSaturation: z.number().min(50).max(100),
    oxygenRoomAir: z.boolean(),
  }),
});

const anthropometricsSchema = z.object({
  height: z.number().min(100).max(250),
  prePregnancyWeight: z.number().min(30).max(200),
  currentWeight: z.number().min(30).max(200),
});

const warningSignsSchema = z.object({
  poorFetalMovement: z.boolean(),
  convulsionSeizure: z.boolean(),
  lossOfConsciousness: z.boolean(),
  persistentHeadache: z.boolean(),
  blurredVision: z.boolean(),
  fastDifficultBreathing: z.boolean(),
  shortnessOfBreathChestPain: z.boolean(),
  abdominalPain: z.boolean(),
  contractions: z.boolean(),
  leakingBagOfWater: z.boolean(),
  painfulUrination: z.boolean(),
  vaginalBleedingSpotting: z.boolean(),
  passageOfClots: z.boolean(),
  foulSmellingDischarge: z.boolean(),
  calfPainRednessSwelling: z.boolean(),
  fever: z.boolean(),
});

const rosSchema = z.object({
  // General
  chillsNightSweats: z.boolean(),
  lymphNodes: z.boolean(),
  polydipsia: z.boolean(),
  polyphagia: z.boolean(),
  polyuria: z.boolean(),
  unintentionalWeightLoss: z.boolean(),
  rashes: z.boolean(),
  // HEENT
  eyeDischargePain: z.boolean(),
  visionProblems: z.boolean(),
  hearingProblems: z.boolean(),
  dryMouth: z.boolean(),
  toothPain: z.boolean(),
  neckMass: z.boolean(),
  // Breast
  breastMassLump: z.boolean(),
  breastChanges: z.boolean(),
  breastDischarge: z.boolean(),
  // Cardiorespiratory
  cough: z.boolean(),
  wheezing: z.boolean(),
  // Gastrointestinal
  abdominalMass: z.boolean(),
  constipation: z.boolean(),
  diarrhea: z.boolean(),
  vomiting: z.boolean(),
  // Genitourinary
  urinaryIncontinence: z.boolean(),
  urinaryStones: z.boolean(),
  // Neurologic/Psychiatric
  excessiveFearsGuiltSadnessAnger: z.boolean(),
  extremeMoodChanges: z.boolean(),
  hallucinations: z.boolean(),
  sleepDifficulties: z.boolean(),
  suicidalThoughts: z.boolean(),
  // Hematologic
  bleeding: z.boolean(),
  easyBruisability: z.boolean(),
  // Musculoskeletal
  jointPainStiffness: z.boolean(),
  others: z.string().optional(),
});

const wizardSchema = z.object({
  vitals: vitalsSchema,
  anthropometrics: anthropometricsSchema,
  warning: warningSignsSchema,
  ros: rosSchema,
});

type WizardFormData = z.infer<typeof wizardSchema>;
type ReviewOfSystemsFlag = Exclude<keyof WizardFormData['ros'], 'others'>;

export function VisitWizardPage() {
  const { patientId, visitId } = useParams<{ patientId: string; visitId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WizardFormData>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      vitals: {
        generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
        vitalSigns: {
          bpSystolic: 110,
          bpDiastolic: 70,
          heartRate: 80,
          respiratoryRate: 16,
          temperature: 36.8,
          temperatureMethod: 'axillary',
          oxygenSaturation: 98,
          oxygenRoomAir: true,
        },
      },
      anthropometrics: {
        height: 160,
        prePregnancyWeight: 55,
        currentWeight: 57,
      },
      warning: {
        poorFetalMovement: false,
        convulsionSeizure: false,
        lossOfConsciousness: false,
        persistentHeadache: false,
        blurredVision: false,
        fastDifficultBreathing: false,
        shortnessOfBreathChestPain: false,
        abdominalPain: false,
        contractions: false,
        leakingBagOfWater: false,
        painfulUrination: false,
        vaginalBleedingSpotting: false,
        passageOfClots: false,
        foulSmellingDischarge: false,
        calfPainRednessSwelling: false,
        fever: false,
      },
      ros: {
        chillsNightSweats: false,
        lymphNodes: false,
        polydipsia: false,
        polyphagia: false,
        polyuria: false,
        unintentionalWeightLoss: false,
        rashes: false,
        eyeDischargePain: false,
        visionProblems: false,
        hearingProblems: false,
        dryMouth: false,
        toothPain: false,
        neckMass: false,
        breastMassLump: false,
        breastChanges: false,
        breastDischarge: false,
        cough: false,
        wheezing: false,
        abdominalMass: false,
        constipation: false,
        diarrhea: false,
        vomiting: false,
        urinaryIncontinence: false,
        urinaryStones: false,
        excessiveFearsGuiltSadnessAnger: false,
        extremeMoodChanges: false,
        hallucinations: false,
        sleepDifficulties: false,
        suicidalThoughts: false,
        bleeding: false,
        easyBruisability: false,
        jointPainStiffness: false,
        others: '',
      },
    },
    mode: 'onChange',
  });
  
  const watchedValues = watch();
  const setBooleanValue = (path: FieldPathByValue<WizardFormData, boolean>, value: boolean) => {
    setValue(path, value);
  };
  
  const onSubmit = async (data: WizardFormData) => {
    setIsSubmitting(true);
    try {
      if (!user || !visitId || !patientId) {
        throw new Error('Visit and signed-in user are required to complete this visit.');
      }

      // Merge all step data
      const mergedData = {
        ...data.vitals,
        ...data.anthropometrics,
        ...data.warning,
        ...data.ros,
        updatedAt: new Date().toISOString(),
        updatedBy: user.id,
      };
      
      const updateResponse = await visitService.update(visitId, mergedData, user.id, user.name, user.role);
      if (!updateResponse.success || !updateResponse.data) {
        throw new Error(updateResponse.error || 'Unable to save visit details.');
      }

      if (user.role === 'healthcare_worker') {
        const signatureResponse = await visitService.addHcwSignature(visitId, user.id, user.name, user.name);
        if (!signatureResponse.success) {
          throw new Error(signatureResponse.error || 'Unable to record the healthcare worker signature.');
        }
      }

      const completeResponse = await visitService.complete(visitId, user.id, user.name, user.role);
      if (!completeResponse.success || !completeResponse.data) {
        throw new Error(completeResponse.error || 'Unable to complete the visit.');
      }
      
      toast({ title: 'Visit saved successfully' });
      navigate(`/patients/${patientId}/visits/${visitId}`);
    } catch (error) {
      toast({
        title: 'Failed to save visit',
        description: error instanceof Error ? error.message : 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const nextStep = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit(onSubmit)();
    }
  };
  
  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  const getVitalSignColor = (key: string, value: number) => {
    const normal = (VITAL_SIGNS_RANGES as any)[key];
    if (!normal) return '';
    if (value < normal.min || value > normal.max) return 'text-red-600';
    return 'text-green-600';
  };
  
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <h1 className="text-xl font-bold">ANC Visit Wizard</h1>
        <div className="w-20" />
      </div>
      
      {/* Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Step {currentStep + 1} of {STEPS.length}</span>
              <span>{STEPS[currentStep].label}</span>
            </div>
            <Progress value={((currentStep + 1) / STEPS.length) * 100} className="h-2" />
            <div className="flex items-center justify-between">
              {STEPS.map((step, index) => (
                <div key={step.id} className="flex items-center gap-1">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    index < currentStep ? 'bg-green-100 text-green-700' :
                    index === currentStep ? 'bg-primary-100 text-primary-700' :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {index < currentStep ? <Check className="h-4 w-4" /> : index + 1}
                  </div>
                  {index < STEPS.length - 1 && (
                    <div className={`w-12 h-1 ${index < currentStep ? 'bg-green-100' : 'bg-gray-100'}`} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Step Content */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">{STEPS[currentStep].icon}</span>
              {STEPS[currentStep].label}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {currentStep === 0 && (
              // B.1 Vitals
              <>
                <Separator />
                <h4 className="font-medium">General Survey</h4>
                <div className="space-y-2">
                  {([
                    { key: 'conscious', label: 'Conscious' },
                    { key: 'coherent', label: 'Coherent' },
                    { key: 'notInCardiorespiratoryDistress', label: 'Not in Cardiorespiratory Distress' },
                  ] as const).map((item) => (
                    <Checkbox
                      key={item.key}
                      label={item.label}
                      checked={watchedValues.vitals.generalSurvey[item.key]}
                      onCheckedChange={(checked) => setBooleanValue(`vitals.generalSurvey.${item.key}`, checked === true)}
                    />
                  ))}
                  <Input label="Others" {...register('vitals.generalSurvey.others')} />
                </div>
                
                <Separator />
                <h4 className="font-medium">Vital Signs</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="BP Systolic (mmHg)"
                    type="number"
                    min="50"
                    max="250"
                    {...register('vitals.vitalSigns.bpSystolic', { valueAsNumber: true })}
                    error={errors.vitals?.vitalSigns?.bpSystolic?.message}
                  />
                  <Input
                    label="BP Diastolic (mmHg)"
                    type="number"
                    min="30"
                    max="150"
                    {...register('vitals.vitalSigns.bpDiastolic', { valueAsNumber: true })}
                    error={errors.vitals?.vitalSigns?.bpDiastolic?.message}
                  />
                  <Input
                    label="Heart Rate (bpm)"
                    type="number"
                    min="30"
                    max="200"
                    {...register('vitals.vitalSigns.heartRate', { valueAsNumber: true })}
                    error={errors.vitals?.vitalSigns?.heartRate?.message}
                  />
                  <Input
                    label="Respiratory Rate (/min)"
                    type="number"
                    min="5"
                    max="50"
                    {...register('vitals.vitalSigns.respiratoryRate', { valueAsNumber: true })}
                    error={errors.vitals?.vitalSigns?.respiratoryRate?.message}
                  />
                  <Input
                    label="Temperature (°C)"
                    type="number"
                    step="0.1"
                    min="30"
                    max="45"
                    {...register('vitals.vitalSigns.temperature', { valueAsNumber: true })}
                    error={errors.vitals?.vitalSigns?.temperature?.message}
                  />
                  <SelectField
                    label="Temperature Method"
                    options={[
                      { value: 'axillary', label: 'Axillary' },
                      { value: 'tympanic', label: 'Tympanic' },
                      { value: 'infrared', label: 'Infrared' },
                    ]}
                    {...register('vitals.vitalSigns.temperatureMethod')}
                  />
                  <Input
                    label="O₂ Saturation (%)"
                    type="number"
                    min="50"
                    max="100"
                    {...register('vitals.vitalSigns.oxygenSaturation', { valueAsNumber: true })}
                    error={errors.vitals?.vitalSigns?.oxygenSaturation?.message}
                  />
                  <Checkbox
                    label="On Room Air"
                    checked={watchedValues.vitals.vitalSigns.oxygenRoomAir}
                    onCheckedChange={(checked) => setBooleanValue('vitals.vitalSigns.oxygenRoomAir', checked === true)}
                  />
                </div>
              </>
            )}
            
            {currentStep === 1 && (
              // B.2 Anthropometrics
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Height (cm)"
                    type="number"
                    min="100"
                    max="250"
                    {...register('anthropometrics.height', { valueAsNumber: true })}
                    error={errors.anthropometrics?.height?.message}
                  />
                  <Input
                    label="Pre-pregnancy Weight (kg)"
                    type="number"
                    step="0.1"
                    min="30"
                    max="200"
                    {...register('anthropometrics.prePregnancyWeight', { valueAsNumber: true })}
                    error={errors.anthropometrics?.prePregnancyWeight?.message}
                  />
                  <Input
                    label="Current Weight (kg)"
                    type="number"
                    step="0.1"
                    min="30"
                    max="200"
                    {...register('anthropometrics.currentWeight', { valueAsNumber: true })}
                    error={errors.anthropometrics?.currentWeight?.message}
                  />
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-muted-foreground">Auto-calculated values will be updated on save</p>
                </div>
              </>
            )}
            
            {currentStep === 2 && (
              // B.3 Warning Signs
              <>
                <div className="space-y-2">
                  {([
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
                  ] as const).map((item) => (
                    <Checkbox
                      key={item.key}
                      label={item.label}
                      checked={watchedValues.warning[item.key]}
                      onCheckedChange={(checked) => setBooleanValue(`warning.${item.key}`, checked === true)}
                    />
                  ))}
                </div>
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 font-medium">⚠ If ANY warning sign is present: Manage and consider referring to a Specialist</p>
                </div>
              </>
            )}
            
            {currentStep === 3 && (
              // B.4 Review of Systems
              <>
                <div className="space-y-6">
                  {([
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
                      { key: 'suicidalThoughts', label: 'Suicidal Thoughts (CRITICAL)' },
                    ]},
                    { group: 'Hematologic', items: [
                      { key: 'bleeding', label: 'Bleeding' },
                      { key: 'easyBruisability', label: 'Easy Bruisability' },
                    ]},
                    { group: 'Musculoskeletal', items: [
                      { key: 'jointPainStiffness', label: 'Joint Pain/Stiffness' },
                    ]},
                  ] as const).map((section) => (
                    <div key={section.group} className="p-4 rounded-lg border">
                      <h4 className="font-medium mb-3">{section.group}</h4>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {section.items.map((item) => {
                          const key = item.key as ReviewOfSystemsFlag;
                          return (
                          <Checkbox
                            key={key}
                            label={item.label}
                            checked={watchedValues.ros[key]}
                            onCheckedChange={(checked) => setBooleanValue(`ros.${key}`, checked === true)}
                          />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  <Textarea label="Others" {...register('ros.others')} rows={2} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
        
        {/* Navigation */}
        <div className="flex justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={prevStep}
            disabled={currentStep === 0}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>
          <div className="flex gap-2">
            {currentStep < STEPS.length - 1 ? (
              <Button type="button" onClick={nextStep}>
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button type="submit" loading={isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Complete Visit
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}