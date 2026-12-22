// Birth Plan Page (Annex C)

import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Controller, useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Trash2 } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { DatePickerInput } from '../../components/ui/date-picker';
import { SelectField } from '../../components/ui/select';
import { Checkbox } from '../../components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Separator } from '../../components/ui/separator';
import { birthPlanService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import { BLOOD_TYPE_OPTIONS } from '../../constants';

const bloodDonorSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  contact: z.string().min(1, 'Contact is required'),
  address: z.string().min(1, 'Address is required'),
  bloodType: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'not_known']),
});

const birthPlanSchema = z.object({
  // Acknowledgments
  ackComplicationsCanDevelop: z.boolean().refine(val => val === true, 'Required'),
  ackBestToDeliverInFacility: z.boolean().refine(val => val === true, 'Required'),
  ackAgreeToTransfer: z.boolean().refine(val => val === true, 'Required'),
  transferHospital: z.string().optional(),
  transferTransport: z.string().optional(),
  
  // Birth Details
  birthAttendant: z.string().min(1, 'Birth attendant is required'),
  placeOfDelivery: z.string().min(1, 'Place of delivery is required'),
  placeOfDeliveryLocation: z.string().min(1, 'Location is required'),
  distanceFromResidence: z.string().optional(),
  isPhilhealthAccredited: z.boolean(),
  plannedDeliveryType: z.enum(['nsd', 'vbac', 'elective_cs']),
  estimatedCost: z.number().min(0),
  modeOfPayment: z.string().min(1, 'Mode of payment is required'),
  
  // Support System
  transportPersonName: z.string().min(1, 'Transport person name is required'),
  transportPersonAddress: z.string().min(1, 'Transport person address is required'),
  transportPersonContact: z.string().min(1, 'Transport person contact is required'),
  transportMeans: z.string().optional(),
  accompaniedBy: z.string().min(1, 'Accompanied by is required'),
  accompaniedByRelationship: z.string().optional(),
  accompaniedByAddress: z.string().optional(),
  accompaniedByContact: z.string().optional(),
  caretakerForChildren: z.string().min(1, 'Caretaker for children is required'),
  caretakerRelationship: z.string().optional(),
  emergencyContactName: z.string().min(1, 'Emergency contact name is required'),
  emergencyContactNumber: z.string().min(1, 'Emergency contact number is required'),
  emergencyContactAddress: z.string().optional(),
  nearestCemoncFacility: z.string().min(1, 'Nearest CEmONC facility is required'),
  nearestCemoncFacilityAddress: z.string().optional(),
  
  // Blood Info
  patientBloodType: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'not_known']),
  possibleDonors: z.array(bloodDonorSchema),
  
  // Conforme
  conformeSignature: z.string().min(1, 'Signature is required'),
  conformeDate: z.string().min(1, 'Date is required'),
  conformeName: z.string().min(1, 'Name is required'),
});

type BirthPlanFormData = z.infer<typeof birthPlanSchema>;

export function BirthPlanPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signaturePad, setSignaturePad] = useState<HTMLCanvasElement | null>(null);
  const [signatureImage, setSignatureImage] = useState<string>('');
  const [signatureHasInk, setSignatureHasInk] = useState(false);
  const isDrawing = useRef(false);

  const {
    data: existingPlan,
    isLoading: isLoadingPlan,
    isError: isPlanError,
    refetch: refetchPlan,
  } = useQuery({
    queryKey: ['birthplan', patientId],
    queryFn: () => birthPlanService.getByPatient(patientId!),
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
  } = useForm<BirthPlanFormData>({
    resolver: zodResolver(birthPlanSchema),
    defaultValues: {
      ackComplicationsCanDevelop: false,
      ackBestToDeliverInFacility: false,
      ackAgreeToTransfer: false,
      transferHospital: '',
      transferTransport: '',
      birthAttendant: '',
      placeOfDelivery: '',
      placeOfDeliveryLocation: '',
      distanceFromResidence: '',
      isPhilhealthAccredited: false,
      plannedDeliveryType: 'nsd',
      estimatedCost: 0,
      modeOfPayment: '',
      transportPersonName: '',
      transportPersonAddress: '',
      transportPersonContact: '',
      transportMeans: '',
      accompaniedBy: '',
      accompaniedByRelationship: '',
      accompaniedByAddress: '',
      accompaniedByContact: '',
      caretakerForChildren: '',
      caretakerRelationship: '',
      emergencyContactName: '',
      emergencyContactNumber: '',
      emergencyContactAddress: '',
      nearestCemoncFacility: '',
      nearestCemoncFacilityAddress: '',
      patientBloodType: 'not_known',
      possibleDonors: [],
      conformeSignature: '',
      conformeDate: new Date().toISOString().split('T')[0],
      conformeName: '',
    },
    mode: 'onChange',
  });

  useEffect(() => {
    if (!existingPlan) return;

    reset({
      ackComplicationsCanDevelop: existingPlan.ackComplicationsCanDevelop,
      ackBestToDeliverInFacility: existingPlan.ackBestToDeliverInFacility,
      ackAgreeToTransfer: existingPlan.ackAgreeToTransfer,
      transferHospital: existingPlan.transferHospital || '',
      transferTransport: existingPlan.transferTransport || '',
      birthAttendant: existingPlan.birthAttendant,
      placeOfDelivery: existingPlan.placeOfDelivery,
      placeOfDeliveryLocation: existingPlan.placeOfDeliveryLocation,
      distanceFromResidence: existingPlan.distanceFromResidence || '',
      isPhilhealthAccredited: existingPlan.isPhilhealthAccredited,
      plannedDeliveryType: existingPlan.plannedDeliveryType,
      estimatedCost: existingPlan.estimatedCost,
      modeOfPayment: existingPlan.modeOfPayment,
      transportPersonName: existingPlan.transportPersonName,
      transportPersonAddress: existingPlan.transportPersonAddress,
      transportPersonContact: existingPlan.transportPersonContact,
      transportMeans: existingPlan.transportMeans || '',
      accompaniedBy: existingPlan.accompaniedBy,
      accompaniedByRelationship: existingPlan.accompaniedByRelationship || '',
      accompaniedByAddress: existingPlan.accompaniedByAddress || '',
      accompaniedByContact: existingPlan.accompaniedByContact || '',
      caretakerForChildren: existingPlan.caretakerForChildren,
      caretakerRelationship: existingPlan.caretakerRelationship || '',
      emergencyContactName: existingPlan.emergencyContactName,
      emergencyContactNumber: existingPlan.emergencyContactNumber,
      emergencyContactAddress: existingPlan.emergencyContactAddress || '',
      nearestCemoncFacility: existingPlan.nearestCemoncFacility,
      nearestCemoncFacilityAddress: existingPlan.nearestCemoncFacilityAddress || '',
      patientBloodType: existingPlan.patientBloodType || 'not_known',
      possibleDonors: existingPlan.possibleDonors || [],
      conformeSignature: existingPlan.conformeSignature,
      conformeDate: existingPlan.conformeDate,
      conformeName: existingPlan.conformeName,
    });
    setSignatureImage(existingPlan.conformeSignature);
    setSignatureHasInk(false);
  }, [existingPlan, reset]);
  
  const { fields: donors, append: addDonor, remove: removeDonor } = useFieldArray({
    control,
    name: 'possibleDonors',
  });
  
  const onSubmit = async (data: BirthPlanFormData) => {
    if (!patientId) {
      toast({ title: 'Unable to save birth plan', description: 'Patient ID is missing.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      const submitData = {
        ...data,
        conformeSignature: signatureImage || data.conformeSignature,
        conformeName: data.conformeName || user?.name || '',
        patientId,
        updatedBy: user?.id || '',
      };

      const response = existingPlan
        ? await birthPlanService.update(existingPlan.id, submitData, user?.id || '')
        : await birthPlanService.create(submitData);

      if (!response.success) {
        throw new Error(response.error || 'Birth plan could not be saved.');
      }

      await queryClient.invalidateQueries({ queryKey: ['birthplan', patientId] });
      toast({ title: 'Birth plan saved successfully' });
      navigate(`/patients/${patientId}/annex-c`);
    } catch (error) {
      toast({
        title: 'Failed to save birth plan',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const addDonorEntry = () => {
    addDonor({ name: '', contact: '', address: '', bloodType: 'not_known' });
  };
  
  const handleSignatureSave = () => {
    if (signaturePad && signatureHasInk) {
      const dataUrl = signaturePad.toDataURL('image/png');
      setSignatureImage(dataUrl);
      setValue('conformeSignature', dataUrl, { shouldValidate: true });
    }
  };
  
  const clearSignature = () => {
    if (signaturePad) {
      const ctx = signaturePad.getContext('2d');
      ctx?.clearRect(0, 0, signaturePad.width, signaturePad.height);
      setSignatureImage('');
      setSignatureHasInk(false);
      setValue('conformeSignature', '', { shouldValidate: true });
    }
  };

  const getCanvasPoint = (event: PointerEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * (event.currentTarget.width / bounds.width),
      y: (event.clientY - bounds.top) * (event.currentTarget.height / bounds.height),
    };
  };

  const handleSignaturePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const context = canvas.getContext('2d');
    if (!context) return;

    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    if (signatureImage) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      setSignatureImage('');
    }
    const point = getCanvasPoint(event);
    context.beginPath();
    context.moveTo(point.x, point.y);
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = '#111827';
    isDrawing.current = true;
    setSignatureHasInk(true);
    setValue('conformeSignature', '', { shouldValidate: true });
  };

  const handleSignaturePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const context = event.currentTarget.getContext('2d');
    if (!context) return;
    event.preventDefault();
    const point = getCanvasPoint(event);
    context.lineTo(point.x, point.y);
    context.stroke();
  };

  const handleSignaturePointerEnd = () => {
    isDrawing.current = false;
  };

  if (isLoadingPlan) {
    return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>;
  }

  if (isPlanError) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="space-y-4 pt-6">
          <p role="alert">Unable to load the patient&apos;s birth plan. Please try again.</p>
          <Button type="button" onClick={() => refetchPlan()}>Retry</Button>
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
          <h1 className="text-3xl font-bold text-gray-900">Birth Plan (Annex C)</h1>
          <p className="text-muted-foreground">Prepare for your delivery and emergency referral</p>
        </div>
        <Button type="submit" form="birth-plan-form" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : existingPlan ? 'Update Birth Plan' : 'Save Birth Plan'}
        </Button>
      </div>
      
      <form id="birth-plan-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Tabs defaultValue="acknowledgments" className="space-y-4">
          <TabsList>
            <TabsTrigger value="acknowledgments">Acknowledgments</TabsTrigger>
            <TabsTrigger value="details">Birth Details</TabsTrigger>
            <TabsTrigger value="support">Support System</TabsTrigger>
            <TabsTrigger value="blood">Blood Info</TabsTrigger>
            <TabsTrigger value="conforme">Conforme</TabsTrigger>
          </TabsList>
          
          {/* Acknowledgments */}
          <TabsContent value="acknowledgments">
            <Card>
              <CardHeader>
                <CardTitle>Acknowledgments</CardTitle>
                <CardDescription>Please read and acknowledge each statement</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <Checkbox
                    label="I understand that complications can develop at any time during pregnancy, labor, and delivery."
                    checked={watch('ackComplicationsCanDevelop') || false}
                    onCheckedChange={(checked) => setValue('ackComplicationsCanDevelop', checked === true)}
                    error={errors.ackComplicationsCanDevelop?.message}
                  />
                  <Checkbox
                    label="I understand that it is best to deliver in a health facility with a skilled birth attendant."
                    checked={watch('ackBestToDeliverInFacility') || false}
                    onCheckedChange={(checked) => setValue('ackBestToDeliverInFacility', checked === true)}
                    error={errors.ackBestToDeliverInFacility?.message}
                  />
                  <Checkbox
                    label="I agree to be transferred to a higher-level facility if my condition requires it."
                    checked={watch('ackAgreeToTransfer') || false}
                    onCheckedChange={(checked) => setValue('ackAgreeToTransfer', checked === true)}
                    error={errors.ackAgreeToTransfer?.message}
                  />
                </div>
                
                {watch('ackAgreeToTransfer') && (
                  <div className="grid gap-4 sm:grid-cols-2 border-t pt-4">
                    <Input
                      label="Transfer Hospital"
                      {...register('transferHospital')}
                      error={errors.transferHospital?.message}
                    />
                    <Input
                      label="Transport Method"
                      {...register('transferTransport')}
                      error={errors.transferTransport?.message}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Birth Details */}
          <TabsContent value="details">
            <Card>
              <CardHeader>
                <CardTitle>Birth Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Birth Attendant *"
                    {...register('birthAttendant')}
                    error={errors.birthAttendant?.message}
                  />
                  <Input
                    label="Place of Delivery *"
                    {...register('placeOfDelivery')}
                    error={errors.placeOfDelivery?.message}
                  />
                </div>
                
                <Input
                  label="Location of Delivery Facility *"
                  {...register('placeOfDeliveryLocation')}
                  error={errors.placeOfDeliveryLocation?.message}
                />
                
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Distance from Residence"
                    {...register('distanceFromResidence')}
                    placeholder="e.g., 15 km or 30 min"
                  />
                  <Checkbox
                    label="PhilHealth Accredited"
                    checked={watch('isPhilhealthAccredited') || false}
                    onCheckedChange={(checked) => setValue('isPhilhealthAccredited', checked === true)}
                  />
                  <SelectField
                    label="Planned Type of Delivery *"
                    options={[
                      { value: 'nsd', label: 'NSD (Normal Spontaneous Delivery)' },
                      { value: 'vbac', label: 'VBAC (Vaginal Birth After Cesarean)' },
                      { value: 'elective_cs', label: 'Elective CS' },
                    ]}
                    {...register('plannedDeliveryType')}
                    error={errors.plannedDeliveryType?.message}
                  />
                </div>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Estimated Cost (PHP) *"
                    type="number"
                    min="0"
                    step="100"
                    {...register('estimatedCost', { valueAsNumber: true })}
                    error={errors.estimatedCost?.message}
                  />
                  <Input
                    label="Mode of Payment *"
                    {...register('modeOfPayment')}
                    error={errors.modeOfPayment?.message}
                    placeholder="e.g., PhilHealth, Cash, HMO"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Support System */}
          <TabsContent value="support">
            <Card>
              <CardHeader>
                <CardTitle>Support System & Emergency Contacts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Who Will Bring Me (Name) *"
                    {...register('transportPersonName')}
                    error={errors.transportPersonName?.message}
                  />
                  <Input
                    label="Transport Person Contact *"
                    {...register('transportPersonContact')}
                    error={errors.transportPersonContact?.message}
                  />
                </div>
                
                <Input
                  label="Transport Person Address *"
                  {...register('transportPersonAddress')}
                  error={errors.transportPersonAddress?.message}
                />

                <Input
                  label="Available Means of Transportation"
                  {...register('transportMeans')}
                />
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Accompanied By *"
                    {...register('accompaniedBy')}
                    error={errors.accompaniedBy?.message}
                  />
                  <Input
                    label="Relationship to Patient"
                    {...register('accompaniedByRelationship')}
                  />
                  <Input
                    label="Companion Address"
                    {...register('accompaniedByAddress')}
                  />
                  <Input
                    label="Companion Contact Number"
                    {...register('accompaniedByContact')}
                  />
                  <Input
                    label="Caretaker for Other Children/Home *"
                    {...register('caretakerForChildren')}
                    error={errors.caretakerForChildren?.message}
                  />
                  <Input
                    label="Caretaker Relationship to Patient"
                    {...register('caretakerRelationship')}
                  />
                </div>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Emergency Contact Name *"
                    {...register('emergencyContactName')}
                    error={errors.emergencyContactName?.message}
                  />
                  <Input
                    label="Emergency Contact Number *"
                    {...register('emergencyContactNumber')}
                    error={errors.emergencyContactNumber?.message}
                  />
                  <Input
                    label="Emergency Contact Address"
                    {...register('emergencyContactAddress')}
                  />
                </div>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Nearest CEmONC Facility *"
                    {...register('nearestCemoncFacility')}
                    error={errors.nearestCemoncFacility?.message}
                    placeholder="Comprehensive Emergency Obstetric and Newborn Care facility"
                  />
                  <Input
                    label="CEmONC Facility Address"
                    {...register('nearestCemoncFacilityAddress')}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Blood Info */}
          <TabsContent value="blood">
            <Card>
              <CardHeader>
                <CardTitle>Blood Type & Possible Donors</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <SelectField
                  label="Your Blood Type (ABO + Rh) *"
                  options={BLOOD_TYPE_OPTIONS.map(value => ({
                    value,
                    label: value === 'not_known' ? 'Not known' : value,
                  }))}
                  {...register('patientBloodType')}
                  error={errors.patientBloodType?.message}
                />
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Possible Blood Donors</h4>
                  <Button type="button" variant="outline" size="sm" onClick={addDonorEntry}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Donor
                  </Button>
                </div>
                
                {donors.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No donors added yet</p>
                ) : (
                  <div className="space-y-4">
                    {donors.map((donor, index) => (
                      <Card key={donor.id}>
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium">Donor {index + 1}</h4>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="text-red-600"
                              onClick={() => removeDonor(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-4 mt-4">
                            <Input
                              label="Name *"
                              {...register(`possibleDonors.${index}.name`)}
                              error={errors.possibleDonors?.[index]?.name?.message}
                            />
                            <Input
                              label="Contact *"
                              {...register(`possibleDonors.${index}.contact`)}
                              error={errors.possibleDonors?.[index]?.contact?.message}
                            />
                            <Input
                              label="Address *"
                              {...register(`possibleDonors.${index}.address`)}
                              error={errors.possibleDonors?.[index]?.address?.message}
                            />
                            <SelectField
                              label="Blood Type *"
                              options={BLOOD_TYPE_OPTIONS.map(value => ({
                                value,
                                label: value === 'not_known' ? 'Not known' : value,
                              }))}
                              {...register(`possibleDonors.${index}.bloodType`)}
                              error={errors.possibleDonors?.[index]?.bloodType?.message}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Conforme */}
          <TabsContent value="conforme">
            <Card>
              <CardHeader>
                <CardTitle>Conforme</CardTitle>
                <CardDescription>Please sign to confirm your agreement to this birth plan</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm">
                    By signing below, I confirm that I have read and understood this birth plan,
                    discussed it with my healthcare provider, and agree to the arrangements specified herein.
                    I understand that this plan may be modified based on clinical circumstances during labor and delivery.
                  </p>
                </div>
                
                <div className="space-y-4">
                  <Input
                    label="Full Name *"
                    {...register('conformeName')}
                    error={errors.conformeName?.message}
                    defaultValue={user?.name}
                  />
                  <Controller
                    name="conformeDate"
                    control={control}
                    render={({ field }) => (
                      <DatePickerInput
                        label="Date"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        maxDate={new Date()}
                        error={errors.conformeDate?.message}
                        required
                      />
                    )}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Signature</label>
                  <div className="border-2 border-dashed rounded-lg p-4">
                    <canvas
                      ref={setSignaturePad}
                      className="w-full h-32 bg-white cursor-crosshair touch-none"
                      width={600}
                      height={128}
                      onPointerDown={handleSignaturePointerDown}
                      onPointerMove={handleSignaturePointerMove}
                      onPointerUp={handleSignaturePointerEnd}
                      onPointerCancel={handleSignaturePointerEnd}
                    />
                  </div>
                  {signatureImage && !signatureHasInk && (
                    <img src={signatureImage} alt="Saved signature" className="mt-2 h-16 border rounded bg-white" />
                  )}
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={handleSignatureSave} disabled={!signatureHasInk}>
                      <Save className="mr-2 h-4 w-4" />
                      Save Signature
                    </Button>
                    <Button type="button" variant="ghost" onClick={clearSignature}>
                      Clear
                    </Button>
                  </div>
                  {signatureImage && (
                    <div className="p-2 bg-green-50 border border-green-200 rounded">
                      <p className="text-sm text-green-800">Signature captured ✓</p>
                    </div>
                  )}
                  {errors.conformeSignature && (
                    <p className="text-sm text-red-600">Signature is required</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" form="birth-plan-form" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : existingPlan ? 'Update Birth Plan' : 'Save Birth Plan'}
          </Button>
        </div>
      </form>
    </div>
  );
}