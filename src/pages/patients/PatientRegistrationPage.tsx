// Patient Registration Page

import * as React from 'react';
import { useParams } from 'react-router-dom';
import { useForm, useFieldArray, type FieldErrors } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Save, UserPlus, UserCheck, Calendar, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { SelectField } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Separator } from '../../components/ui/separator';
import { Label } from '../../components/ui/label';
import { patientService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import { ROUTES } from '../../constants';
import { Link } from 'react-router-dom';
import {
  RELIGION_OPTIONS,
  CIVIL_STATUS_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  SCHOOL_STATUS_OPTIONS,
  PHILHEALTH_STATUS_OPTIONS,
  BLOOD_TYPE_OPTIONS,
  RELATIONSHIP_TYPE_OPTIONS,
} from '../../constants';
import type { PersonInfo, SpousePartnerInfo, Address } from '../../types';
import { Stepper } from '../../components/ui/stepper';
import { FormField, FormInput, FormSelect, FormCheckbox, FormTextarea } from '../../components/ui/form-field';
import { DatePicker } from '../../components/ui/date-picker';
import { format } from 'date-fns';
import { cn } from '../../lib/utils';
import lagunaBarangays from '../../constants/lagunaBarangays.json';

// Address Schema
const addressSchema = z.object({
  street: z.string().min(1, 'Street is required'),
  barangay: z.string().min(1, 'Barangay is required'),
  city: z.string().min(1, 'City is required'),
  province: z.string().min(1, 'Province is required'),
  zipCode: z.string().min(1, 'ZIP code is required'),
});

// Person Info Schema
const personInfoSchema = z.object({
  surname: z.string().min(1, 'Surname is required'),
  firstName: z.string().min(1, 'First name is required'),
  middleName: z.string().optional(),
  suffix: z.string().optional(),
  age: z.number().min(10, 'Age must be at least 10').max(60, 'Age must not exceed 60'),
  birthday: z.string().min(1, 'Birthday is required'),
  sexAtBirth: z.enum(['male', 'female']).optional(),
  civilStatus: z.enum(['single', 'married', 'living_together', 'widowed', 'separated']).optional(),
  contactNumber: z.string().regex(/^09\d{2} \d{3} \d{4}$/, 'Use Philippine mobile format 0917 123 4567'),
  currentAddress: addressSchema,
  permanentAddress: addressSchema,
  religion: z.enum(['roman_catholic', 'islam', 'iglesia_ni_cristo', 'seventh_day_adventist', 'aglipay', 'jehovahs_witness', 'others']),
  religionOther: z.string().optional(),
  employmentStatus: z.enum(['employed', 'unemployed', 'self_employed']),
  occupation: z.string().optional(),
  schoolStatus: z.enum(['currently_enrolled', 'graduated', 'stopped', 'never_attended']),
  educationLevel: z.enum(['no_formal', 'elementary', 'high_school', 'vocational', 'college', 'post_graduate']),
  philHealthStatus: z.enum(['member', 'dependent', 'none']),
  philHealthId: z.string().optional(),
  pwdId: z.string().optional(),
  is4Ps: z.boolean(),
  isIndigenous: z.boolean(),
  ethnicity: z.string().optional(),
  hasKonsultaProvider: z.boolean(),
  bloodType: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'not_known']).optional(),
  obstetric: z.array(z.object({
    id: z.string(),
    year: z.number(),
    placeOfDelivery: z.string(),
    typeOfDelivery: z.enum(['nsd', 'cs', 'vbac', 'forceps', 'vacuum', 'breech', 'other']),
    typeOfDeliveryOther: z.string().optional(),
    birthAttendant: z.enum(['doctor', 'nurse', 'midwife', 'hilot', 'other']),
    birthAttendantOther: z.string().optional(),
    birthWeight: z.number().optional(),
    complicationsDetails: z.string().optional(),
  })).optional(),
});

const spousePartnerSchema = personInfoSchema.extend({
  relationshipToPatient: z.enum(['spouse', 'partner', 'parent', 'guardian', 'legal_representative']),
});

const registrationSchema = z.object({
  info: personInfoSchema,
  spousePartner: spousePartnerSchema.optional(),
  consentGiven: z.boolean().refine(val => val === true, 'Consent is required'),
}).superRefine((data, context) => {
  if (
    (data.info.philHealthStatus === 'member' || data.info.philHealthStatus === 'dependent') &&
    !data.info.philHealthId?.trim()
  ) {
    context.addIssue({
      code: 'custom',
      message: 'PhilHealth ID is required for members and dependents',
      path: ['info', 'philHealthId'],
    });
  }
});

type RegistrationFormData = z.infer<typeof registrationSchema>;

const emptyAddress = (): Address => ({
  street: '',
  barangay: '',
  city: '',
  province: '',
  zipCode: '',
});

const defaultPersonInfo = (): PersonInfo => ({
  surname: '',
  firstName: '',
  middleName: '',
  suffix: '',
  age: 0,
  birthday: '',
  sexAtBirth: 'female',
  civilStatus: 'single',
  obstetric: [],
  contactNumber: '',
  currentAddress: emptyAddress(),
  permanentAddress: emptyAddress(),
  religion: 'roman_catholic',
  religionOther: '',
  employmentStatus: 'unemployed',
  occupation: '',
  schoolStatus: 'never_attended',
  educationLevel: 'no_formal',
  philHealthStatus: 'none',
  philHealthId: '',
  pwdId: '',
  is4Ps: false,
  isIndigenous: false,
  ethnicity: '',
  hasKonsultaProvider: false,
  bloodType: undefined,
});

const steps = [
  { label: 'Personal Info', description: 'Name, birthday, contact details' },
  { label: 'Addresses', description: 'Current and permanent address' },
  { label: 'Demographics', description: 'Religion, employment, education' },
  { label: 'Programs', description: 'PhilHealth, 4Ps, Indigenous, Blood type' },
  { label: 'Spouse/Partner', description: 'Optional spouse/partner/guardian info' },
  { label: 'Review & Submit', description: 'Review and consent' },
];

const LAGUNA_LOCATIONS = Object.keys(lagunaBarangays)
  .map((location) => ({ value: location, label: location }));

function formatPhilippineMobile(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}

function calculateAge(birthday: Date) {
  const years = new Date().getFullYear() - birthday.getFullYear();
  const monthDiff = new Date().getMonth() - birthday.getMonth();
  const dayDiff = new Date().getDate() - birthday.getDate();
  return monthDiff < 0 || (monthDiff === 0 && dayDiff < 0) ? years - 1 : years;
}

export function PatientRegistrationPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = !!id;
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const [currentStep, setCurrentStep] = React.useState(0);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [showSensitiveFields, setShowSensitiveFields] = React.useState(false);
  const [sameAddress, setSameAddress] = React.useState(false);
  const [sameSpouseAddress, setSameSpouseAddress] = React.useState(false);

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || ROUTES.PATIENTS_LIST;

  const { data: patientResponse, isLoading: isLoadingPatient } = useQuery({
    queryKey: ['patient', 'detail', id],
    queryFn: () => patientService.getById(id!),
    enabled: isEditing,
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    control,
    formState: { errors, isSubmitting: isFormSubmitting, isDirty },
  } = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      info: defaultPersonInfo(),
      spousePartner: undefined,
      consentGiven: false,
    },
    mode: 'onChange',
  });

  React.useEffect(() => {
    const patient = patientResponse?.data;
    if (!patient) return;

    reset({
      info: {
        ...defaultPersonInfo(),
        ...patient.info,
        contactNumber: formatPhilippineMobile(patient.info.contactNumber),
        currentAddress: { ...emptyAddress(), ...patient.info.currentAddress },
        permanentAddress: { ...emptyAddress(), ...patient.info.permanentAddress },
      },
      spousePartner: patient.spousePartner
        ? {
            ...patient.spousePartner,
            contactNumber: formatPhilippineMobile(patient.spousePartner.contactNumber),
          }
        : undefined,
      consentGiven: patient.consentGiven,
    });
    setSameAddress(
      JSON.stringify(patient.info.currentAddress) === JSON.stringify(patient.info.permanentAddress)
    );
    setSameSpouseAddress(
      !!patient.spousePartner &&
      JSON.stringify(patient.spousePartner.currentAddress) === JSON.stringify(patient.spousePartner.permanentAddress)
    );
  }, [patientResponse, reset]);

  const { fields: obstetricEntries, append: addObstetricEntry, remove: removeObstetricEntry } = useFieldArray({
    control,
    name: 'info.obstetric',
  });

  const watchedValues = watch();
  const infoCurrentStreet = watch('info.currentAddress.street');
  const infoCurrentBarangay = watch('info.currentAddress.barangay');
  const infoCurrentCity = watch('info.currentAddress.city');
  const infoCurrentProvince = watch('info.currentAddress.province');
  const infoCurrentZipCode = watch('info.currentAddress.zipCode');
  const spouseCurrentStreet = watch('spousePartner.currentAddress.street');
  const spouseCurrentBarangay = watch('spousePartner.currentAddress.barangay');
  const spouseCurrentCity = watch('spousePartner.currentAddress.city');
  const spouseCurrentProvince = watch('spousePartner.currentAddress.province');
  const spouseCurrentZipCode = watch('spousePartner.currentAddress.zipCode');
  const religion = watch('info.religion');
  const philHealthStatus = watch('info.philHealthStatus');
  const employmentStatus = watch('info.employmentStatus');
  const schoolStatus = watch('info.schoolStatus');
  const hasSpousePartner = watch('spousePartner') !== undefined;

  React.useEffect(() => {
    if (!sameAddress) return;
    setValue('info.permanentAddress', {
      street: infoCurrentStreet,
      barangay: infoCurrentBarangay,
      city: infoCurrentCity,
      province: infoCurrentProvince,
      zipCode: infoCurrentZipCode,
    }, { shouldDirty: true });
  }, [
    sameAddress,
    infoCurrentStreet,
    infoCurrentBarangay,
    infoCurrentCity,
    infoCurrentProvince,
    infoCurrentZipCode,
    setValue,
  ]);

  React.useEffect(() => {
    if (!sameSpouseAddress) return;
    setValue('spousePartner.permanentAddress', {
      street: spouseCurrentStreet || '',
      barangay: spouseCurrentBarangay || '',
      city: spouseCurrentCity || '',
      province: spouseCurrentProvince || '',
      zipCode: spouseCurrentZipCode || '',
    }, { shouldDirty: true });
  }, [
    sameSpouseAddress,
    spouseCurrentStreet,
    spouseCurrentBarangay,
    spouseCurrentCity,
    spouseCurrentProvince,
    spouseCurrentZipCode,
    setValue,
  ]);

  const handleBirthdayChange = (date: Date | null) => {
    if (!date) {
      setValue('info.birthday', '', { shouldValidate: true });
      setValue('info.age', 0, { shouldValidate: true });
      return;
    }

    setValue('info.birthday', format(date, 'yyyy-MM-dd'), { shouldValidate: true });
    setValue('info.age', calculateAge(date), { shouldValidate: true });
  };

  const onSubmit = async (data: RegistrationFormData) => {
    setIsSubmitting(true);
    try {
      if (isEditing) {
        const response = await patientService.update(
          id!,
          {
            info: data.info,
            spousePartner: data.spousePartner as SpousePartnerInfo | undefined,
            consentGiven: data.consentGiven,
            consentDate: data.consentGiven ? new Date().toISOString() : '',
          },
          user?.id || ''
        );
        if (!response.success) throw new Error(response.error || 'Failed to update patient');
        toast({ title: 'Patient updated successfully' });
      } else {
        const result = await patientService.create({
          ...data,
          consentDate: data.consentGiven ? new Date().toISOString() : '',
          createdBy: user?.id || '',
        });
        if (result.success) {
          toast({ title: 'Patient registered successfully' });
          navigate(`/patients/${result.data?.id}`);
          return;
        }
        throw new Error(result.error || 'Failed to register patient');
      }
      navigate(from);
    } catch (error) {
      toast({
        title: 'Failed to save patient',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onInvalid = (formErrors: FieldErrors<RegistrationFormData>) => {
    const infoErrors = formErrors.info;
    const step = infoErrors?.surname ||
      infoErrors?.firstName ||
      infoErrors?.age ||
      infoErrors?.birthday ||
      infoErrors?.sexAtBirth ||
      infoErrors?.contactNumber
      ? 0
      : infoErrors?.currentAddress || infoErrors?.permanentAddress
        ? 1
        : infoErrors?.religion ||
            infoErrors?.religionOther ||
            infoErrors?.civilStatus ||
            infoErrors?.employmentStatus ||
            infoErrors?.occupation ||
            infoErrors?.schoolStatus ||
            infoErrors?.educationLevel ||
            infoErrors?.philHealthStatus ||
            infoErrors?.philHealthId
          ? 2
          : infoErrors?.obstetric ||
              infoErrors?.pwdId ||
              infoErrors?.ethnicity ||
              infoErrors?.bloodType
            ? 3
            : formErrors.spousePartner
              ? 4
              : formErrors.consentGiven
                ? 5
                : 0;

    setCurrentStep(step);
    toast({
      title: 'Patient information needs attention',
      description: 'Review the highlighted fields before registering.',
      variant: 'destructive',
    });
    window.setTimeout(() => {
      const firstInvalidField = document.querySelector<HTMLElement>(
        '#registration-form [aria-invalid="true"]',
      );
      firstInvalidField?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstInvalidField?.focus({ preventScroll: true });
    }, 0);
  };

  const nextStep = () => setCurrentStep(s => Math.min(s + 1, steps.length - 1));
  const prevStep = () => setCurrentStep(s => Math.max(s - 1, 0));

  const addressFields = [
    { name: 'street', label: 'Street/Block/Lot' },
    { name: 'barangay', label: 'Barangay' },
    { name: 'city', label: 'City/Municipality' },
    { name: 'province', label: 'Province' },
    { name: 'zipCode', label: 'ZIP Code' },
  ] as const;

  const renderAddressFields = (
    prefix: 'info.currentAddress' | 'info.permanentAddress' | 'spousePartner.currentAddress' | 'spousePartner.permanentAddress',
    label: string,
    disabled = false,
  ) => {
    const provincePath = `${prefix}.province` as const;
    const cityPath = `${prefix}.city` as const;
    const barangayPath = `${prefix}.barangay` as const;
    const province = watch(provincePath);
    const city = watch(cityPath);
    const barangay = watch(barangayPath);
    const provinceOptions = [
      { value: 'Laguna', label: 'Laguna' },
      ...(province && province.toLowerCase() !== 'laguna'
        ? [{ value: province, label: province }]
        : []),
    ];
    const cityOptions = [
      ...LAGUNA_LOCATIONS,
      ...(city && !LAGUNA_LOCATIONS.some((location) => location.value === city)
        ? [{ value: city, label: city }]
        : []),
    ];
    const barangayOptions = [
      ...(city && Object.hasOwn(lagunaBarangays, city)
        ? lagunaBarangays[city as keyof typeof lagunaBarangays].map((name) => ({ value: name, label: name }))
        : []),
      ...(barangay && !lagunaBarangays[city as keyof typeof lagunaBarangays]?.includes(barangay)
        ? [{ value: barangay, label: barangay }]
        : []),
    ];

    return (
      <div className="space-y-4">
        <h4 className="font-medium text-neutral-700">{label}</h4>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {addressFields.map((field) => {
            const error = errors.info?.currentAddress?.[field.name] ||
              errors.info?.permanentAddress?.[field.name] ||
              errors.spousePartner?.currentAddress?.[field.name] ||
              errors.spousePartner?.permanentAddress?.[field.name];

            if (field.name === 'province') {
              return (
                <FormSelect
                  key={field.name}
                  label={field.label}
                  options={provinceOptions}
                  placeholder="Select province"
                  value={province}
                  disabled={disabled}
                  onChange={(event) => {
                    const nextProvince = event.target.value;
                    setValue(provincePath, nextProvince, { shouldDirty: true, shouldValidate: true });
                    if (nextProvince !== province) {
                      setValue(cityPath, '', { shouldDirty: true, shouldValidate: true });
                      setValue(barangayPath, '', { shouldDirty: true, shouldValidate: true });
                    }
                  }}
                  error={error}
                />
              );
            }

            if (field.name === 'city' && province?.toLowerCase() === 'laguna') {
              return (
                <FormSelect
                  key={field.name}
                  label={field.label}
                  options={cityOptions}
                  placeholder="Select city/municipality"
                  value={city}
                  disabled={disabled}
                  onChange={(event) => {
                    const nextCity = event.target.value;
                    setValue(cityPath, nextCity, { shouldDirty: true, shouldValidate: true });
                    if (nextCity !== city) {
                      setValue(barangayPath, '', { shouldDirty: true, shouldValidate: true });
                    }
                  }}
                  error={error}
                />
              );
            }

            if (field.name === 'barangay' && province?.toLowerCase() === 'laguna' && city) {
              return (
                <FormSelect
                  key={field.name}
                  label={field.label}
                  options={barangayOptions}
                  placeholder="Select barangay"
                  value={barangay}
                  disabled={disabled}
                  onChange={(event) => setValue(barangayPath, event.target.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })}
                  error={error}
                />
              );
            }

            return (
              <FormInput
                key={field.name}
                label={field.label}
                {...register(`${prefix}.${field.name}`)}
                disabled={disabled ||
                  (field.name === 'city' && !province) ||
                  (field.name === 'barangay' && province?.toLowerCase() === 'laguna' && !city)}
                placeholder={
                  field.name === 'city' && !province
                    ? 'Select a province first'
                    : field.name === 'barangay' && province?.toLowerCase() === 'laguna' && !city
                      ? 'Select a city/municipality first'
                      : undefined
                }
                error={error}
              />
            );
          })}
        </div>
      </div>
    );
  };

  const obstetricEntryFields = (index: number) => (
    <div key={index} className="p-4 border rounded-lg space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Pregnancy {index + 1}</h4>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-red-600 hover:text-red-700"
          onClick={() => removeObstetricEntry(index)}
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormInput
          label="Year *"
          type="number"
          min="1950"
          max={new Date().getFullYear()}
          {...register(`info.obstetric.${index}.year`, { valueAsNumber: true })}
          error={errors.info?.obstetric?.[index]?.year}
        />
        <FormInput
          label="Place of Delivery *"
          {...register(`info.obstetric.${index}.placeOfDelivery`)}
          error={errors.info?.obstetric?.[index]?.placeOfDelivery}
        />
        <FormSelect
          label="Type of Delivery *"
          options={[
            { value: 'nsd', label: 'NSD (Normal Spontaneous Delivery)' },
            { value: 'cs', label: 'CS (Cesarean Section)' },
            { value: 'vbac', label: 'VBAC (Vaginal Birth After Cesarean)' },
            { value: 'forceps', label: 'Forceps Delivery' },
            { value: 'vacuum', label: 'Vacuum Extraction' },
            { value: 'breech', label: 'Breech Delivery' },
            { value: 'other', label: 'Other' },
          ]}
          {...register(`info.obstetric.${index}.typeOfDelivery`)}
          error={errors.info?.obstetric?.[index]?.typeOfDelivery}
        />
        {watch(`info.obstetric.${index}.typeOfDelivery`) === 'other' && (
          <FormInput label="Specify" {...register(`info.obstetric.${index}.typeOfDeliveryOther`)} />
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <FormSelect
          label="Birth Attendant *"
          options={[
            { value: 'doctor', label: 'Doctor' },
            { value: 'nurse', label: 'Nurse' },
            { value: 'midwife', label: 'Midwife' },
            { value: 'hilot', label: 'Hilot (Traditional Birth Attendant)' },
            { value: 'other', label: 'Other' },
          ]}
          {...register(`info.obstetric.${index}.birthAttendant`)}
          error={errors.info?.obstetric?.[index]?.birthAttendant}
        />
        {watch(`info.obstetric.${index}.birthAttendant`) === 'other' && (
          <FormInput label="Specify" {...register(`info.obstetric.${index}.birthAttendantOther`)} />
        )}
        <FormInput
          label="Birth Weight (grams)"
          type="number"
          min="500"
          max="6000"
          {...register(`info.obstetric.${index}.birthWeight`, { valueAsNumber: true })}
          error={errors.info?.obstetric?.[index]?.birthWeight}
        />
      </div>
      <FormTextarea
        label="Complications / Important Details"
        {...register(`info.obstetric.${index}.complicationsDetails`)}
        rows={2}
      />
    </div>
  );

  const renderObstetricHistory = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Obstetric History</h4>
        <Button type="button" variant="outline" size="sm" onClick={() => addObstetricEntry({
          id: `ob_${Date.now()}`,
          year: new Date().getFullYear(),
          placeOfDelivery: '',
          typeOfDelivery: 'nsd',
          birthAttendant: 'midwife',
          birthWeight: undefined,
          complicationsDetails: '',
        })}>
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add Pregnancy
        </Button>
      </div>
      {obstetricEntries.map((entry, index) => obstetricEntryFields(index))}
    </div>
  );

  if (isEditing && isLoadingPatient) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (isEditing && (!patientResponse?.success || !patientResponse.data)) {
    return (
      <div className="space-y-4 py-12 text-center">
        <p role="alert" className="text-muted-foreground">Patient record could not be loaded.</p>
        <Button variant="outline" onClick={() => navigate(from)}>Back to Patients</Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate(from)} className="no-print">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
            {isEditing ? 'Edit Patient' : 'Register New Patient'}
          </h1>
          <p className="text-muted-foreground">
            {isEditing ? 'Update patient information' : 'Enter patient demographic and contact information'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isEditing && id && (
            <Button asChild type="button" variant="outline">
              <Link to={ROUTES.REGISTRATION_ANCILLARY_PRINT.replace(':patientId', id)}>
                <Printer className="mr-2 h-4 w-4" />
                Print Forms
              </Link>
            </Button>
          )}
          <Button type="submit" form="registration-form" disabled={isSubmitting || isFormSubmitting}>
            {isSubmitting || isFormSubmitting ? (
              <>
                <Save className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                {isEditing ? <UserCheck className="mr-2 h-4 w-4" /> : <UserPlus className="mr-2 h-4 w-4" />}
                {isEditing ? 'Update' : 'Register'}
              </>
            )}
          </Button>
        </div>
      </div>

      <form id="registration-form" onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
        <>
          {/* Stepper */}
          <Card>
            <CardContent className="pt-6">
              <Stepper steps={steps} currentStep={currentStep} onStepChange={setCurrentStep} />
            </CardContent>
          </Card>

          {/* Step 1: Personal Information */}
          {currentStep === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Required fields marked with *</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Name */}
              <div className="grid gap-4 sm:grid-cols-4">
                <FormInput label="Surname *" {...register('info.surname')} error={errors.info?.surname} />
                <FormInput label="First Name *" {...register('info.firstName')} error={errors.info?.firstName} />
                <FormInput label="Middle Name" {...register('info.middleName')} />
                <FormInput label="Suffix" {...register('info.suffix')} placeholder="Jr., Sr., III" />
              </div>

              {/* Age & Birthday */}
              <div className="grid gap-4 sm:grid-cols-3">
                <FormInput
                  label="Age *"
                  type="number"
                  min="10"
                  max="60"
                  readOnly
                  placeholder="Auto"
                  {...register('info.age', { valueAsNumber: true })}
                  error={errors.info?.age}
                />
                <DatePicker
                  label="Birthday"
                  value={watchedValues.info?.birthday ? new Date(watchedValues.info.birthday) : undefined}
                  onChange={handleBirthdayChange}
                  maxDate={new Date()}
                  error={errors.info?.birthday?.message}
                  required
                />
                <FormSelect
                  label="Sex at Birth *"
                  options={[
                    { value: 'female', label: 'Female' },
                    { value: 'male', label: 'Male' },
                  ]}
                  {...register('info.sexAtBirth')}
                  error={errors.info?.sexAtBirth}
                />
              </div>

              {/* Contact */}
              <FormInput
                label="Contact Number *"
                type="tel"
                placeholder="0917 123 4567"
                {...register('info.contactNumber')}
                onChange={(event) => setValue('info.contactNumber', formatPhilippineMobile(event.target.value))}
                error={errors.info?.contactNumber}
              />
              {watchedValues.info?.age < 18 && watchedValues.info?.birthday && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Patient is under 18. A parent or guardian is required.
                </div>
              )}
              {watchedValues.info?.age >= 35 && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  Patient is 35 or older; this may be a high-risk indicator.
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 2: Addresses */}
        {currentStep === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Addresses</CardTitle>
              <CardDescription>Current and permanent address details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                {renderAddressFields('info.currentAddress', 'Current Address *')}
                {renderAddressFields('info.permanentAddress', 'Permanent Address *', sameAddress)}
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={sameAddress}
                  onCheckedChange={(checked) => setSameAddress(checked === true)}
                />
                <Label className="cursor-pointer">Permanent address is the same as current address</Label>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Demographics */}
        {currentStep === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Social & Demographic Information</CardTitle>
              <CardDescription>Religion, employment, education, civil status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormSelect
                  label="Religion *"
                  options={RELIGION_OPTIONS}
                  {...register('info.religion')}
                  error={errors.info?.religion}
                />
                {religion === 'others' && (
                  <FormInput label="Specify Religion" {...register('info.religionOther')} />
                )}
                <FormSelect
                  label="Civil Status *"
                  options={CIVIL_STATUS_OPTIONS}
                  {...register('info.civilStatus')}
                  error={errors.info?.civilStatus}
                />
                <FormSelect
                  label="Employment Status *"
                  options={EMPLOYMENT_STATUS_OPTIONS}
                  {...register('info.employmentStatus')}
                  error={errors.info?.employmentStatus}
                />
              </div>

              {employmentStatus !== 'unemployed' && (
                <FormInput label="Occupation" {...register('info.occupation')} />
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormSelect
                  label="School Status *"
                  options={SCHOOL_STATUS_OPTIONS}
                  {...register('info.schoolStatus')}
                  error={errors.info?.schoolStatus}
                />
                <FormSelect
                  label="Educational Attainment *"
                  options={EDUCATION_LEVEL_OPTIONS}
                  {...register('info.educationLevel')}
                  error={errors.info?.educationLevel}
                />
                <FormSelect
                  label="PhilHealth Status *"
                  options={PHILHEALTH_STATUS_OPTIONS}
                  {...register('info.philHealthStatus')}
                  error={errors.info?.philHealthStatus}
                />
                {philHealthStatus !== 'none' && (
                  <FormInput
                    label="PhilHealth ID Number"
                    placeholder="XX-XXXXXXXXX-X"
                    {...register('info.philHealthId')}
                  />
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Programs */}
        {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Programs & Additional Information</CardTitle>
              <CardDescription>PhilHealth, 4Ps, Indigenous, Blood type</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormInput label="PWD ID Number" {...register('info.pwdId')} />
                <FormInput label="Ethnicity" {...register('info.ethnicity')} placeholder="e.g., Tagalog, Ilocano" />
                <FormCheckbox
                  label="4Ps Beneficiary"
                  checked={watchedValues.info?.is4Ps || false}
                  onCheckedChange={(checked) => setValue('info.is4Ps', checked as boolean)}
                />
                <FormCheckbox
                  label="Indigenous Population"
                  checked={watchedValues.info?.isIndigenous || false}
                  onCheckedChange={(checked) => setValue('info.isIndigenous', checked as boolean)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormCheckbox
                  label="Has Konsulta Provider"
                  checked={watchedValues.info?.hasKonsultaProvider || false}
                  onCheckedChange={(checked) => setValue('info.hasKonsultaProvider', checked as boolean)}
                />
                <FormSelect
                  label="Blood Type"
                  options={BLOOD_TYPE_OPTIONS.map(v => ({ value: v, label: v === 'not_known' ? 'Not known' : v }))}
                  placeholder="Select blood type"
                  {...register('info.bloodType')}
                />
              </div>

              {renderObstetricHistory()}
            </CardContent>
          </Card>
        )}

        {/* Step 5: Spouse/Partner */}
        {currentStep === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>Spouse / Partner / Guardian Information</CardTitle>
              <CardDescription>Optional but recommended for emergency contact and birth planning</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormCheckbox
                label="Add Spouse/Partner/Guardian Information"
                checked={hasSpousePartner}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSameSpouseAddress(false);
                    setValue('spousePartner', defaultPersonInfo() as SpousePartnerInfo);
                  } else {
                    setSameSpouseAddress(false);
                    setValue('spousePartner', undefined);
                  }
                }}
              />

              {hasSpousePartner && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-4">
                    <FormInput label="Surname *" {...register('spousePartner.surname')} error={errors.spousePartner?.surname} />
                    <FormInput label="First Name *" {...register('spousePartner.firstName')} error={errors.spousePartner?.firstName} />
                    <FormInput label="Middle Name" {...register('spousePartner.middleName')} />
                    <FormInput label="Suffix" {...register('spousePartner.suffix')} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormInput
                      label="Age *"
                      type="number"
                      min="15"
                      max="100"
                      readOnly
                      placeholder="Auto"
                      {...register('spousePartner.age', { valueAsNumber: true })}
                      error={errors.spousePartner?.age}
                    />
                    <DatePicker
                      label="Birthday"
                      value={watchedValues.spousePartner?.birthday ? new Date(watchedValues.spousePartner.birthday) : undefined}
                      onChange={(date) => {
                        setValue('spousePartner.birthday', date ? format(date, 'yyyy-MM-dd') : '', { shouldValidate: true });
                        setValue('spousePartner.age', date ? calculateAge(date) : 0, { shouldValidate: true });
                      }}
                      maxDate={new Date()}
                      error={errors.spousePartner?.birthday?.message}
                      required
                    />
                    <FormSelect
                      label="Sex at Birth *"
                      options={[
                        { value: 'female', label: 'Female' },
                        { value: 'male', label: 'Male' },
                      ]}
                      {...register('spousePartner.sexAtBirth')}
                      error={errors.spousePartner?.sexAtBirth}
                    />
                  </div>

                  <FormInput
                    label="Contact Number *"
                    type="tel"
                    {...register('spousePartner.contactNumber')}
                    error={errors.spousePartner?.contactNumber}
                  />

                  <Separator />
                  <div className="grid gap-6 lg:grid-cols-2">
                    {renderAddressFields('spousePartner.currentAddress', 'Current Address *')}
                    {renderAddressFields('spousePartner.permanentAddress', 'Permanent Address *', sameSpouseAddress)}
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={sameSpouseAddress}
                      onCheckedChange={(checked) => setSameSpouseAddress(checked === true)}
                    />
                    <Label className="cursor-pointer">Permanent address is the same as current address</Label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <FormSelect
                      label="Relationship to Patient *"
                      options={[
                        { value: 'spouse', label: 'Spouse' },
                        { value: 'partner', label: 'Partner' },
                        { value: 'parent', label: 'Parent' },
                        { value: 'guardian', label: 'Guardian' },
                        { value: 'legal_representative', label: 'Legal Representative' },
                      ]}
                      {...register('spousePartner.relationshipToPatient')}
                      error={errors.spousePartner?.relationshipToPatient}
                    />
                    <FormSelect
                      label="Religion"
                      options={RELIGION_OPTIONS}
                      {...register('spousePartner.religion')}
                    />
                    <FormSelect
                      label="Employment Status"
                      options={EMPLOYMENT_STATUS_OPTIONS}
                      {...register('spousePartner.employmentStatus')}
                    />
                    <FormSelect
                      label="Blood Type"
                      options={BLOOD_TYPE_OPTIONS.map(v => ({ value: v, label: v === 'not_known' ? 'Not known' : v }))}
                      placeholder="Select blood type"
                      {...register('spousePartner.bloodType')}
                    />
                  </div>

                  {watch('spousePartner.employmentStatus') !== 'unemployed' && (
                    <FormInput label="Occupation" {...register('spousePartner.occupation')} />
                  )}

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <FormSelect
                      label="School Status"
                      options={SCHOOL_STATUS_OPTIONS}
                      {...register('spousePartner.schoolStatus')}
                    />
                    <FormSelect
                      label="Educational Attainment"
                      options={EDUCATION_LEVEL_OPTIONS}
                      {...register('spousePartner.educationLevel')}
                    />
                  </div>
                </div>
              )}
              </CardContent>
            </Card>
          )}

        {/* Step 6: Review & Submit */}
        {currentStep === 5 && (
          <Card>
            <CardHeader>
              <CardTitle>Review & Submit</CardTitle>
              <CardDescription>Please review all information and provide consent</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="prose max-w-none text-sm text-neutral-700 dark:text-neutral-300 space-y-4">
                <h4 className="font-semibold">Data Privacy Notice (RA 10173)</h4>
                <p>
                  The information collected in this form will be used for:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Provision of antenatal care services and monitoring</li>
                  <li>Maintenance of electronic health records for continuity of care</li>
                  <li>Generation of reports for public health monitoring</li>
                  <li>Referral and coordination with other healthcare facilities</li>
                  <li>PhilHealth claims processing</li>
                </ul>

                <h4 className="font-semibold">Your Rights</h4>
                <p>Under RA 10173, you have the right to:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Access your personal data</li>
                  <li>Correct inaccurate data</li>
                  <li>Object to processing</li>
                  <li>Data portability</li>
                  <li>Be informed of data breaches</li>
                  <li>File a complaint with the National Privacy Commission</li>
                </ul>

                <h4 className="font-semibold">Data Retention</h4>
                <p>
                  Your data will be retained for the duration required by Philippine health regulations
                  and hospital policies, typically 10 years after the last encounter or as mandated by law.
                </p>
              </div>

              <div className="space-y-4 border-t pt-6">
                <FormCheckbox
                  label="I consent to the collection, processing, and storage of my personal health information under the Data Privacy Act of 2012 (RA 10173)"
                  checked={watchedValues.consentGiven === true}
                  onCheckedChange={(checked) => setValue('consentGiven', checked === true, { shouldValidate: true })}
                  error={typeof errors.consentGiven?.message === 'string' ? errors.consentGiven.message : undefined}
                />
              </div>
            </CardContent>
          </Card>
        )}
      </>
        {/* Navigation Footer */}
        <div className="flex justify-between sticky bottom-0 z-30 bg-white/95 backdrop-blur-sm border-t border-neutral-200 py-4 px-4">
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
            {currentStep < steps.length - 1 ? (
              <Button type="button" onClick={nextStep}>
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button type="submit" form="registration-form" disabled={isSubmitting || isFormSubmitting}>
                {isSubmitting || isFormSubmitting ? (
                  <>
                    <Save className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    {isEditing ? <UserCheck className="mr-2 h-4 w-4" /> : <UserPlus className="mr-2 h-4 w-4" />}
                    {isEditing ? 'Update Patient' : 'Register Patient'}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}