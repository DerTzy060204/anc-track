// Application Constants & Configuration

import type { PermissionMatrix, ModuleKey, UserRole } from '../types';

// ============================================
// PERMISSION MATRIX
// ============================================

export const PERMISSION_MATRIX: PermissionMatrix = {
  admin: {
    patient_registration: ['view', 'create', 'edit', 'delete', 'print', 'export'],
    section_a_ob_gyne: ['view', 'print', 'export'],
    ancillary_history: ['view', 'print', 'export'],
    visit_engine: ['view', 'print', 'export'],
    section_b1_vitals: ['view', 'print', 'export'],
    section_b2_anthropometrics: ['view', 'print', 'export'],
    section_b3_warning_signs: ['view', 'print', 'export'],
    section_b4_ros: ['view', 'print', 'export'],
    section_c_abdominal: ['view', 'print', 'export'],
    section_c_pe: ['view', 'print', 'export'],
    section_d_diagnosis: ['view', 'print', 'export'],
    section_e_plans: ['view', 'print', 'export'],
    annex_a_screening: ['view', 'edit', 'print', 'export'],
    annex_b_labs: ['view', 'print', 'export'],
    annex_c_birth_plan: ['view', 'print', 'export'],
    dashboard_admin: ['view'],
    dashboard_doctor: ['view'],
    dashboard_hcw: ['view'],
    dashboard_lab: ['view'],
    dashboard_patient: ['view'],
    user_management: ['view', 'create', 'edit', 'delete'],
    audit_logs: ['view', 'export'],
    settings: ['view', 'edit'],
  },
  doctor: {
    patient_registration: ['view'],
    section_a_ob_gyne: ['view'],
    ancillary_history: ['view', 'edit'], // Can edit sensitive fields
    visit_engine: ['view', 'create', 'edit'],
    section_b1_vitals: ['view'],
    section_b2_anthropometrics: ['view'],
    section_b3_warning_signs: ['view'],
    section_b4_ros: ['view'],
    section_c_abdominal: ['view', 'create', 'edit'],
    section_c_pe: ['view', 'create', 'edit'],
    section_d_diagnosis: ['view', 'create', 'edit', 'endorse'],
    section_e_plans: ['view', 'create', 'edit', 'endorse', 'sign'],
    annex_a_screening: ['view', 'edit'],
    annex_b_labs: ['view', 'create', 'edit'],
    annex_c_birth_plan: ['view'],
    dashboard_doctor: ['view'],
    dashboard_hcw: ['view'],
    dashboard_lab: ['view'],
    dashboard_patient: ['view'],
  },
  healthcare_worker: {
    patient_registration: ['view', 'create', 'edit'],
    section_a_ob_gyne: ['view', 'create', 'edit'],
    ancillary_history: ['view', 'create', 'edit'], // Except sensitive fields (view only)
    visit_engine: ['view', 'create', 'edit'],
    section_b1_vitals: ['view', 'create', 'edit'],
    section_b2_anthropometrics: ['view', 'create', 'edit'],
    section_b3_warning_signs: ['view', 'create', 'edit'],
    section_b4_ros: ['view', 'create', 'edit'],
    section_c_abdominal: ['view'],
    section_c_pe: ['view'],
    section_d_diagnosis: ['view'],
    section_e_plans: ['view', 'sign'], // Can sign as "Seen by HCW"
    annex_a_screening: ['view', 'edit'], // Accept/dismiss suggestions
    annex_b_labs: ['view'],
    annex_c_birth_plan: ['view', 'edit'], // Can assist patient
    dashboard_hcw: ['view'],
    dashboard_patient: ['view'],
  },
  lab_staff: {
    patient_registration: ['view'], // Limited to name and ANC visit info
    section_a_ob_gyne: [],
    ancillary_history: [],
    visit_engine: ['view'], // Limited
    section_b1_vitals: [],
    section_b2_anthropometrics: [],
    section_b3_warning_signs: [],
    section_b4_ros: [],
    section_c_abdominal: [],
    section_c_pe: [],
    section_d_diagnosis: [],
    section_e_plans: [],
    annex_a_screening: [],
    annex_b_labs: ['view', 'create', 'edit'],
    annex_c_birth_plan: [],
    dashboard_lab: ['view'],
  },
  patient: {
    patient_registration: ['view', 'edit_own'], // Own data only
    section_a_ob_gyne: [],
    ancillary_history: ['view_own', 'edit_own'], // Masked sensitive fields
    visit_engine: ['view_own'],
    section_b1_vitals: ['view_own'],
    section_b2_anthropometrics: ['view_own'],
    section_b3_warning_signs: ['view_own'],
    section_b4_ros: ['view_own'],
    section_c_abdominal: ['view_own'],
    section_c_pe: ['view_own'],
    section_d_diagnosis: ['view_own'],
    section_e_plans: ['view_own'],
    annex_a_screening: ['view_own'],
    annex_b_labs: ['view_own'],
    annex_c_birth_plan: ['view_own', 'edit_own'],
    dashboard_patient: ['view'],
  },
};

// ============================================
// ROLE METADATA
// ============================================

export const ROLE_METADATA: Record<UserRole, { label: string; description: string; color: string; icon: string }> = {
  admin: {
    label: 'Administrator',
    description: 'System administration, user management, audit logs',
    color: 'bg-purple-100 text-purple-800',
    icon: 'shield',
  },
  doctor: {
    label: 'Doctor on Duty',
    description: 'Clinical diagnosis, abdominal exam, endorsements',
    color: 'bg-blue-100 text-blue-800',
    icon: 'stethoscope',
  },
  healthcare_worker: {
    label: 'Healthcare Worker',
    description: 'Nurse, Midwife, BHW - Patient registration, Sections A & B',
    color: 'bg-green-100 text-green-800',
    icon: 'heart-pulse',
  },
  lab_staff: {
    label: 'Laboratory Staff',
    description: 'Lab results entry (Annex B)',
    color: 'bg-orange-100 text-orange-800',
    icon: 'flask-conical',
  },
  patient: {
    label: 'Patient',
    description: 'Self-service portal - Personal info, birth plan, view records',
    color: 'bg-pink-100 text-pink-800',
    icon: 'user',
  },
};

// ============================================
// FORM SECTION METADATA
// ============================================

export const FORM_SECTIONS = {
  patient_info: {
    id: 'patient_info',
    label: 'Patient Information',
    page: 1,
    editableBy: ['admin', 'healthcare_worker', 'patient'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'lab_staff', 'patient'],
    icon: 'user',
  },
  spouse_partner: {
    id: 'spouse_partner',
    label: 'Spouse/Partner/Guardian Info',
    page: 1,
    editableBy: ['admin', 'healthcare_worker', 'patient'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: 'users',
  },
  section_a: {
    id: 'section_a',
    label: 'Section A: OB-Gyne History',
    page: 2,
    editableBy: ['admin', 'healthcare_worker'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: 'clipboard-list',
  },
  ancillary_history: {
    id: 'ancillary_history',
    label: 'Ancillary History',
    page: 3,
    editableBy: ['admin', 'healthcare_worker', 'patient'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: '📝',
    sensitiveFields: ['mentalHealthTrauma', 'substanceUse', 'alcohol', 'smoking'],
  },
  visit_engine: {
    id: 'visit_engine',
    label: 'ANC Visits Timeline',
    page: 4,
    editableBy: ['admin', 'doctor', 'healthcare_worker'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'lab_staff', 'patient'],
    icon: '📅',
  },
  section_b1: {
    id: 'section_b1',
    label: 'B.1: General Survey & Vitals',
    page: 5,
    editableBy: ['admin', 'healthcare_worker'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: '💓',
  },
  section_b2: {
    id: 'section_b2',
    label: 'B.2: Anthropometrics',
    page: 6,
    editableBy: ['admin', 'healthcare_worker'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: '⚖️',
  },
  section_b3: {
    id: 'section_b3',
    label: 'B.3: OB Warning Signs',
    page: 7,
    editableBy: ['admin', 'healthcare_worker'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: '⚠️',
    critical: true,
  },
  section_b4: {
    id: 'section_b4',
    label: 'B.4: Review of Systems',
    page: 8,
    editableBy: ['admin', 'healthcare_worker'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: '🔍',
  },
  section_c_abdominal: {
    id: 'section_c_abdominal',
    label: 'Section C: Abdominal Exam',
    page: 9,
    editableBy: ['admin', 'doctor'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: '🤰',
  },
  section_c_pe: {
    id: 'section_c_pe',
    label: 'Section C: Other Physical Exam',
    page: 10,
    editableBy: ['admin', 'doctor'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: 'stethoscope',
  },
  section_d: {
    id: 'section_d',
    label: 'Section D: Diagnosis & Risk Classification',
    page: 11,
    editableBy: ['admin', 'doctor'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: '📊',
  },
  section_e: {
    id: 'section_e',
    label: 'Section E: Plans & Referrals',
    page: 12,
    editableBy: ['admin', 'doctor'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    signableBy: ['healthcare_worker', 'doctor'],
    icon: '📝',
  },
  annex_a: {
    id: 'annex_a',
    label: 'Annex A: Recommended Plans & Targeted Screening',
    page: 13,
    editableBy: ['admin', 'doctor', 'healthcare_worker'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: '🎯',
  },
  annex_b: {
    id: 'annex_b',
    label: 'Annex B: Lab Flow Sheet',
    page: 14,
    editableBy: ['admin', 'lab_staff', 'doctor'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'lab_staff', 'patient'],
    icon: 'flask-conical',
  },
  annex_c: {
    id: 'annex_c',
    label: 'Annex C: Birth Plan',
    page: 15,
    editableBy: ['admin', 'healthcare_worker', 'patient'],
    viewableBy: ['admin', 'doctor', 'healthcare_worker', 'patient'],
    icon: '🎂',
  },
} as const;

// ============================================
// ANC VISIT CONFIGURATION
// ============================================

export const ANC_VISIT_CONFIG = {
  totalVisits: 8,
  targets: {
    1: { minWeeks: 0, maxWeeks: 12, label: 'V1 ≤12 wks', aogLabel: '≤12 wks', description: 'First trimester (≤12 weeks)' },
    2: { minWeeks: 18, maxWeeks: 22, label: 'V2 20 wks', aogLabel: '20 wks', description: '20 weeks AOG' },
    3: { minWeeks: 24, maxWeeks: 28, label: 'V3 26 wks', aogLabel: '26 wks', description: '26 weeks AOG' },
    4: { minWeeks: 28, maxWeeks: 32, label: 'V4 30 wks', aogLabel: '30 wks', description: '30 weeks AOG' },
    5: { minWeeks: 32, maxWeeks: 36, label: 'V5 34 wks', aogLabel: '34 wks', description: '34 weeks AOG' },
    6: { minWeeks: 34, maxWeeks: 38, label: 'V6 36 wks', aogLabel: '36 wks', description: '36 weeks AOG' },
    7: { minWeeks: 36, maxWeeks: 40, label: 'V7 38 wks', aogLabel: '38 wks', description: '38 weeks AOG' },
    8: { minWeeks: 38, maxWeeks: 42, label: 'V8 40 wks', aogLabel: '40 wks', description: '40 weeks AOG' },
  } as const,
} as const;

// ============================================
// VITAL SIGNS NORMAL RANGES
// ============================================

export const VITAL_SIGNS_RANGES = {
  bpSystolic: { normalMin: 90, normalMax: 119, elevatedMin: 120, elevatedMax: 129, highMin: 130 },
  bpDiastolic: { normalMin: 60, normalMax: 79, elevatedMin: 80, elevatedMax: 89, highMin: 90 },
  heartRate: { min: 60, max: 100 },
  respiratoryRate: { min: 12, max: 20 },
  temperature: {
    axillary: { min: 36.5, max: 37.5 },
    tympanic: { min: 36.5, max: 37.5 },
    infrared: { min: 36.5, max: 37.5 },
  },
  oxygenSaturation: { min: 95, max: 99 },
} as const;

// ============================================
// BMI CATEGORIES & WEIGHT GAIN RECOMMENDATIONS
// ============================================

export const BMI_CATEGORIES = {
  underweight: { min: 0, max: 18.4, label: 'Underweight', gainMin: 12.7, gainMax: 18.1, color: 'text-blue-600' },
  normal: { min: 18.5, max: 24.9, label: 'Normal', gainMin: 11.3, gainMax: 15.9, color: 'text-green-600' },
  overweight: { min: 25, max: 29.9, label: 'Overweight', gainMin: 6.8, gainMax: 11.3, color: 'text-yellow-600' },
  obese: { min: 30, max: 100, label: 'Obese', gainMin: 5, gainMax: 9, color: 'text-red-600' },
} as const;

// ============================================
// FETAL HEART TONES
// ============================================

export const FETAL_HEART_TONES = {
  normalMin: 110,
  normalMax: 160,
} as const;

// ============================================
// RELIGION OPTIONS
// ============================================

export const RELIGION_OPTIONS = [
  { value: 'roman_catholic', label: 'Roman Catholic' },
  { value: 'islam', label: 'Islam' },
  { value: 'iglesia_ni_cristo', label: 'Iglesia ni Cristo' },
  { value: 'seventh_day_adventist', label: 'Seventh-day Adventist' },
  { value: 'aglipay', label: 'Aglipay' },
  { value: 'jehovahs_witness', label: "Jehovah's Witness" },
  { value: 'others', label: 'Others' },
] as const;

// ============================================
// CIVIL STATUS OPTIONS
// ============================================

export const CIVIL_STATUS_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'living_together', label: 'Living Together' },
  { value: 'widowed', label: 'Widowed' },
  { value: 'separated', label: 'Separated' },
] as const;

// ============================================
// EMPLOYMENT STATUS OPTIONS
// ============================================

export const EMPLOYMENT_STATUS_OPTIONS = [
  { value: 'employed', label: 'Employed' },
  { value: 'unemployed', label: 'Unemployed' },
  { value: 'self_employed', label: 'Self-Employed' },
] as const;

// ============================================
// EDUCATION LEVEL OPTIONS
// ============================================

export const EDUCATION_LEVEL_OPTIONS = [
  { value: 'no_formal', label: 'No Formal Education' },
  { value: 'elementary', label: 'Elementary' },
  { value: 'high_school', label: 'High School' },
  { value: 'vocational', label: 'Vocational/Technical' },
  { value: 'college', label: 'College' },
  { value: 'post_graduate', label: 'Post Graduate' },
] as const;

// ============================================
// SCHOOL STATUS OPTIONS
// ============================================

export const SCHOOL_STATUS_OPTIONS = [
  { value: 'currently_enrolled', label: 'Yes, Currently Enrolled' },
  { value: 'graduated', label: 'No, Graduated' },
  { value: 'stopped', label: 'No, Stopped' },
  { value: 'never_attended', label: 'No, Never Attended' },
] as const;

// ============================================
// PHILHEALTH STATUS OPTIONS
// ============================================

export const PHILHEALTH_STATUS_OPTIONS = [
  { value: 'member', label: 'Member' },
  { value: 'dependent', label: 'Dependent' },
  { value: 'none', label: 'Not Registered' },
] as const;

// ============================================
// BLOOD TYPE OPTIONS
// ============================================

export const BLOOD_TYPE_OPTIONS = [
  'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'not_known',
] as const;

// ============================================
// RELATIONSHIP TYPE OPTIONS
// ============================================

export const RELATIONSHIP_TYPE_OPTIONS = [
  { value: 'spouse', label: 'Spouse' },
  { value: 'partner', label: 'Partner' },
  { value: 'parent', label: 'Parent' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'legal_representative', label: 'Legal Representative' },
] as const;

// ============================================
// DELIVERY TYPE OPTIONS
// ============================================

export const DELIVERY_TYPE_OPTIONS = [
  { value: 'nsd', label: 'NSD (Normal Spontaneous Delivery)' },
  { value: 'cs', label: 'CS (Cesarean Section)' },
  { value: 'vbac', label: 'VBAC (Vaginal Birth After Cesarean)' },
  { value: 'forceps', label: 'Forceps Delivery' },
  { value: 'vacuum', label: 'Vacuum Extraction' },
  { value: 'breech', label: 'Breech Delivery' },
  { value: 'other', label: 'Other' },
] as const;

// ============================================
// BIRTH ATTENDANT OPTIONS
// ============================================

export const BIRTH_ATTENDANT_OPTIONS = [
  { value: 'doctor', label: 'Doctor' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'midwife', label: 'Midwife' },
  { value: 'hilot', label: 'Hilot (Traditional Birth Attendant)' },
  { value: 'other', label: 'Other' },
] as const;

// ============================================
// PAP SMEAR METHOD OPTIONS
// ============================================

export const PAP_SMEAR_METHOD_OPTIONS = [
  { value: 'papsmear', label: 'Pap Smear' },
  { value: 'via', label: 'VIA (Visual Inspection with Acetic Acid)' },
  { value: 'hpv_dna', label: 'HPV DNA Test' },
  { value: 'other', label: 'Other' },
] as const;

// ============================================
// CONTRACEPTIVE METHOD OPTIONS
// ============================================

export const CONTRACEPTIVE_METHODS = [
  { value: 'pills', label: 'Pills (OCP)' },
  { value: 'implants', label: 'Implants' },
  { value: 'injectables', label: 'Injectables (DMPA)' },
  { value: 'iud', label: 'IUD' },
  { value: 'condoms', label: 'Condoms' },
  { value: 'tubal_ligation', label: 'Tubal Ligation (BTL)' },
  { value: 'vasectomy', label: 'Vasectomy' },
  { value: 'others', label: 'Others' },
] as const;

// ============================================
// RISK FACTOR ICONS (for form fields)
// ============================================

export const RISK_FACTOR_FIELDS = [
  // Section A risk factors
  'age_at_first_contact', // Early coitarche
  'multiple_partners',
  'high_risk_partner',
  'partner_injects_drugs',
  'no_condom',
  'anal_sex',
  'sti_history',
  'teenage_pregnancy', // Age ≤19
  'advanced_maternal_age', // Age ≥35
  'gravida_5_or_more', // Grand multipara
  'previous_preterm',
  'multiple_miscarriages',
  'previous_cs',
  'placenta_previa_history',
  'maternal_anomalies',
  'fetal_anomalies',
  'pre_existing_hypertension',
  'pre_existing_diabetes',
  'heart_disease',
  'kidney_disease',
  'thyroid_disorder',
  'autoimmune_disease',
  'bleeding_disorder',
  'past_blood_transfusion',
  
  // Section B risk factors
  'bp_elevated',
  'bp_high',
  'fetal_heart_tones_abnormal',
  'fundic_height_discrepancy',
  'decreased_fetal_movement',
  'warning_signs_present',
  'suicidal_thoughts',
  'substance_use_current',
  'ipv_current',
  
  // Anthropometrics
  'bmi_underweight',
  'bmi_obese',
  'inadequate_weight_gain',
  'excessive_weight_gain',
] as const;

// ============================================
// HIGH RISK CRITERIA (Auto-suggest)
// ============================================

export const HIGH_RISK_CRITERIA = [
  { id: 'teenage_pregnancy', label: 'Teenage pregnancy (≤19 years old)', check: (patient: any) => patient.info.age <= 19 },
  { id: 'advanced_maternal_age', label: 'Advanced maternal age (≥35 years old)', check: (patient: any) => patient.info.age >= 35 },
  { id: 'pre_eclampsia', label: 'Pre-eclampsia (BP ≥140/90)', check: (visit: any) => visit.vitalSigns && (visit.vitalSigns.bpSystolic >= 140 || visit.vitalSigns.bpDiastolic >= 90) },
  { id: 'multiple_gestation', label: 'Multiple gestation', check: (patient: any) => patient.obGyneHistory?.obstetric?.some((o: any) => o.typeOfDelivery?.includes('twin') || o.complicationsDetails?.toLowerCase().includes('twin')) },
  { id: 'previous_preterm', label: 'Previous preterm birth', check: (patient: any) => patient.obGyneHistory?.obstetric?.some((o: any) => o.complicationsDetails?.toLowerCase().includes('preterm')) },
  { id: 'multiple_miscarriages', label: 'History of multiple miscarriages (≥3)', check: (patient: any) => patient.obGyneHistory?.abortion >= 3 },
  { id: 'placenta_previa', label: 'Placenta previa (current)', check: (visit: any) => visit.abdominalExam?.otherFindings?.toLowerCase().includes('placenta previa') },
  { id: 'medical_conditions', label: 'Other medical conditions as assessed', check: () => false }, // Manual
] as const;

// ============================================
// APP CONFIGURATION
// ============================================

export const APP_CONFIG = {
  name: 'ANC-Track',
  fullName: 'Antenatal Health Examination System',
  version: '1.0.0',
  formVersion: 'v.1.2024',
  sessionTimeoutMinutes: 30,
  autosaveIntervalMs: 30000,
  maxFileSizeMb: 10,
  allowedFileTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
  dateFormat: 'MMMM d, yyyy',
  shortDateFormat: 'MM/dd/yyyy',
  timeFormat: 'hh:mm a',
  timezone: 'Asia/Manila',
  currency: 'PHP',
  currencySymbol: '₱',
} as const;

// ============================================
// ROUTES
// ============================================

export const ROUTES = {
  // Auth
  LOGIN: '/login',
  LOGOUT: '/logout',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  
  // Dashboards
  DASHBOARD_ADMIN: '/dashboard/admin',
  DASHBOARD_DOCTOR: '/dashboard/doctor',
  DASHBOARD_HCW: '/dashboard/hcw',
  DASHBOARD_LAB: '/dashboard/lab',
  DASHBOARD_PATIENT: '/dashboard/patient',
  
  // Patients
  PATIENTS_LIST: '/patients',
  PATIENT_NEW: '/patients/new',
  PATIENT_DETAIL: '/patients/:id',
  PATIENT_EDIT: '/patients/:id/edit',
  
  // Visits
  VISIT_LIST: '/patients/:patientId/visits',
  VISIT_NEW: '/patients/:patientId/visits/new',
  VISIT_DETAIL: '/patients/:patientId/visits/:visitId',
  VISIT_EDIT: '/patients/:patientId/visits/:visitId/edit',
  VISIT_WIZARD: '/patients/:patientId/visits/:visitId/wizard',
  
  // Sections
  SECTION_A: '/patients/:patientId/section-a',
  SECTION_A_PRINT: '/patients/:patientId/section-a/print',
  SECTIONS_B: '/patients/:patientId/sections-b',
  SECTIONS_C: '/patients/:patientId/sections-c',
  REVIEW_OF_SYSTEMS: '/patients/:patientId/review-of-systems',
  SECTIONS_D_E: '/patients/:patientId/sections-d-e',
  ANCILLARY_HISTORY: '/patients/:patientId/ancillary-history',
  BIRTH_PLAN: '/patients/:patientId/birth-plan',
  REGISTRATION_ANCILLARY_PRINT: '/patients/:patientId/registration-ancillary/print',
  
  // Annexes
  ANNEX_A: '/patients/:patientId/annex-a',
  ANNEX_B: '/patients/:patientId/annex-b',
  ANNEX_C: '/patients/:patientId/annex-c',
  
  // Settings
  SETTINGS: '/settings',
  USER_MANAGEMENT: '/settings/users',
  AUDIT_LOGS: '/settings/audit-logs',
  SCREENING_RULES: '/settings/screening-rules',
  FACILITY_SETTINGS: '/settings/facility',
  
  // Profile
  PROFILE: '/profile',
} as const;

// ============================================
// DEFAULT SCREENING RULES (Annex A)
// ============================================

export const LEGACY_DEFAULT_SCREENING_RULES = [
  // TO ALL - SERVICES
  {
    id: 'mother_child_book',
    name: 'Mother and Child Book',
    description: 'Provide Mother and Child Book and health information',
    category: 'to_all_services' as const,
    trigger: { type: 'always' as const, condition: {} },
    action: { type: 'recommend_counseling' as const, details: { topic: 'Mother and Child Book' } },
    priority: 'routine' as const,
    editableByAdmin: true,
  },
  {
    id: 'birth_plan_counseling',
    name: 'Birth Plan Counseling',
    description: 'Birth plan discussion at every visit',
    category: 'to_all_services' as const,
    trigger: { type: 'always' as const, condition: {} },
    action: { type: 'recommend_counseling' as const, details: { topic: 'Birth Plan' } },
    priority: 'routine' as const,
    editableByAdmin: true,
  },
  {
    id: 'daily_iron_folic',
    name: 'Daily Iron + Folic Acid',
    description: 'Daily elemental iron 30-60mg with folic acid 0.4mg',
    category: 'to_all_services' as const,
    trigger: { type: 'always' as const, condition: {} },
    action: { type: 'recommend_medication' as const, details: { medication: 'Ferrous sulfate + Folic acid', dosage: '30-60mg elemental iron + 0.4mg folic acid daily' } },
    priority: 'routine' as const,
    editableByAdmin: true,
  },
  {
    id: 'calcium_supplementation',
    name: 'Calcium Supplementation',
    description: 'Calcium supplementation for pre-eclampsia prevention',
    category: 'to_all_services' as const,
    trigger: { type: 'always' as const, condition: {} },
    action: { type: 'recommend_medication' as const, details: { medication: 'Calcium carbonate', dosage: '1g daily from 20 weeks' } },
    priority: 'routine' as const,
    applicableVisits: [2, 3, 4, 5, 6, 7, 8],
    editableByAdmin: true,
  },
  
  // TO ALL - TESTS/VACCINES
  {
    id: 'tdap_vaccine',
    name: 'Tdap Vaccine',
    description: 'Tdap if unknown/incomplete tetanus status',
    category: 'to_all_tests' as const,
    trigger: { type: 'trimester' as const, condition: { trimester: 1 } },
    action: { type: 'recommend_lab' as const, details: { test: 'Tdap vaccine', visit: 1 } },
    priority: 'routine' as const,
    applicableVisits: [1],
    editableByAdmin: true,
  },
  {
    id: 'first_trimester_labs',
    name: 'First Trimester Labs',
    description: 'PT, Early US, CBC with blood typing, Hep B, Urinalysis, RPR',
    category: 'to_all_tests' as const,
    trigger: { type: 'trimester' as const, condition: { trimester: 1 } },
    action: { type: 'recommend_lab' as const, details: { tests: ['Pregnancy Test', 'Early Ultrasound', 'CBC with Blood Typing', 'Hepatitis B', 'Urinalysis', 'RPR/VDRL'] } },
    priority: 'routine' as const,
    applicableVisits: [1],
    editableByAdmin: true,
  },
  {
    id: 'second_trimester_labs',
    name: 'Second Trimester Labs',
    description: '2nd Tri US, 75g OGTT, HIV Screening, Urinalysis, Pap Smear',
    category: 'to_all_tests' as const,
    trigger: { type: 'trimester' as const, condition: { trimester: 2 } },
    action: { type: 'recommend_lab' as const, details: { tests: ['2nd Trimester Ultrasound', '75g OGTT', 'HIV Screening', 'Urinalysis', 'Pap Smear/VIA'] } },
    priority: 'routine' as const,
    applicableVisits: [3, 4],
    editableByAdmin: true,
  },
  
  // TARGETED SCREENING - Risk factor based
  {
    id: 'oral_health_referral',
    name: 'Oral Health Referral',
    description: 'Refer to Oral Health Professional for tooth/gum problems, dry mouth',
    category: 'targeted' as const,
    trigger: { type: 'risk_factor' as const, condition: { fields: ['oralHealth.proceduresLast6Months', 'personalSocial.dietaryIntake.dryMouth'] } },
    action: { type: 'recommend_referral' as const, details: { referral: 'Oral Health Professional / Dentist' } },
    priority: 'routine' as const,
    editableByAdmin: true,
  },
  {
    id: 'substance_use_assist',
    name: 'Substance Use - ASSIST Tool',
    description: 'ASSIST Tool screening, refer to DATRC',
    category: 'targeted' as const,
    trigger: { type: 'risk_factor' as const, condition: { fields: ['substanceUse.status'], values: ['current', 'history'] } },
    action: { type: 'recommend_referral' as const, details: { referral: 'DATRC (Drug Abuse Treatment and Rehabilitation Center)', tool: 'ASSIST' } },
    priority: 'urgent' as const,
    editableByAdmin: true,
  },
  {
    id: 'alcohol_assist',
    name: 'Alcohol Use - ASSIST/AUDIT',
    description: 'ASSIST for drinkers, AUDIT + Liver US ± AFP for binge drinkers',
    category: 'targeted' as const,
    trigger: { type: 'risk_factor' as const, condition: { fields: ['alcohol.status'], values: ['current'] } },
    action: { type: 'recommend_referral' as const, details: { tool: 'ASSIST', additional: 'If binge: AUDIT, Liver Ultrasound ± AFP' } },
    priority: 'urgent' as const,
    editableByAdmin: true,
  },
  {
    id: 'smoking_assist',
    name: 'Smoking/Vape - ASSIST & Fagerstrom',
    description: 'ASSIST, Fagerstrom Test, consider annual low-dose CT',
    category: 'targeted' as const,
    trigger: { type: 'risk_factor' as const, condition: { fields: ['smoking.status'], values: ['current', 'vape'] } },
    action: { type: 'recommend_referral' as const, details: { tools: ['ASSIST', 'Fagerstrom'], consideration: 'Annual low-dose CT for heavy smokers' } },
    priority: 'routine' as const,
    editableByAdmin: true,
  },
  {
    id: 'mental_health_referral',
    name: 'Mental Health / IPV Referral',
    description: 'Refer to mhGAP-trained personnel',
    category: 'targeted' as const,
    trigger: { type: 'risk_factor' as const, condition: { fields: ['mentalHealthTrauma.historyIpv', 'mentalHealthTrauma.currentIpv', 'mentalHealthTrauma.historyPsychologicalDisturbance'] } },
    action: { type: 'recommend_referral' as const, details: { referral: 'mhGAP-trained personnel / Women and Child Protection Unit' } },
    priority: 'critical' as const,
    editableByAdmin: true,
  },
  {
    id: 'ncd_lipid_profile',
    name: 'NCD - Fasting Lipid Profile',
    description: 'Premature CVD family history, age ≥40 with risk factors, ASCVD ≥10%',
    category: 'targeted' as const,
    trigger: { type: 'risk_factor' as const, condition: { fields: ['familyHistory.conditions.earlyHeartAttack', 'familyHistory.conditions.heartDisease', 'info.age'] } },
    action: { type: 'recommend_lab' as const, details: { test: 'Fasting Lipid Profile' } },
    priority: 'routine' as const,
    editableByAdmin: true,
  },
  {
    id: 'diabetes_screening',
    name: 'Diabetes Risk Screening',
    description: 'Overweight/obese, family history, previous GDM, polyphagia/polydipsia/polyuria → FBS or 75g OGTT',
    category: 'targeted' as const,
    trigger: { type: 'risk_factor' as const, condition: { fields: ['anthropometrics.bmiCategory', 'familyHistory.conditions.diabetes', 'obGyneHistory.contraceptive', 'reviewOfSystems.polyphagia', 'reviewOfSystems.polydipsia', 'reviewOfSystems.polyuria'] } },
    action: { type: 'recommend_lab' as const, details: { test: 'FBS or 75g OGTT' } },
    priority: 'routine' as const,
    editableByAdmin: true,
  },
  {
    id: 'tb_screening',
    name: 'TB Screening',
    description: 'Cough/fever/weight loss/night sweats ≥2 weeks → Xpert MTB/RIF; Contacts → TST/IGRA',
    category: 'targeted' as const,
    trigger: { type: 'ros' as const, condition: { fields: ['reviewOfSystems.cough', 'reviewOfSystems.chillsNightSweats', 'reviewOfSystems.unintentionalWeightLoss'], duration: '2_weeks' } },
    action: { type: 'recommend_lab' as const, details: { test: 'Xpert MTB/RIF', alternative: 'TST/IGRA for contacts' } },
    priority: 'urgent' as const,
    editableByAdmin: true,
  },
  {
    id: 'hiv_sti_screening',
    name: 'HIV/STI Screening',
    description: 'High-risk sexual behavior → HIV rapid test, Hep B & C, other STIs',
    category: 'targeted' as const,
    trigger: { type: 'risk_factor' as const, condition: { fields: ['sexualHistory.riskBehaviors.multiplePartners', 'sexualHistory.riskBehaviors.highRiskPartner', 'sexualHistory.riskBehaviors.noCondom'] } },
    action: { type: 'recommend_lab' as const, details: { tests: ['HIV Rapid Test', 'Hepatitis B', 'Hepatitis C', 'STI Panel'] } },
    priority: 'urgent' as const,
    editableByAdmin: true,
  },
] as const;

export { DEFAULT_SCREENING_RULES } from './annexA';

// ============================================
// LAB FLOW SHEET CONFIGURATION
// ============================================

export const LAB_FLOW_SHEET_CONFIG = {
  tests: [
    { id: 'blood_type', name: 'Blood Type', type: 'blood_type' as const, requiredVisits: [1] },
    { id: 'rh_group', name: 'Rh Group', type: 'rh_group' as const, requiredVisits: [1] },
    { id: 'cbc_hgb', name: 'Hemoglobin', type: 'cbc_hgb' as const, requiredVisits: [1, 3, 6], unit: 'g/dL', refRange: '11-14' },
    { id: 'cbc_hct', name: 'Hematocrit', type: 'cbc_hct' as const, requiredVisits: [1, 3, 6], unit: '%', refRange: '33-39' },
    { id: 'cbc_neu', name: 'Neutrophils', type: 'cbc_neu' as const, requiredVisits: [1, 3, 6], unit: '%', refRange: '40-70' },
    { id: 'cbc_lymph', name: 'Lymphocytes', type: 'cbc_lymph' as const, requiredVisits: [1, 3, 6], unit: '%', refRange: '20-40' },
    { id: 'cbc_eos', name: 'Eosinophils', type: 'cbc_eos' as const, requiredVisits: [1, 3, 6], unit: '%', refRange: '1-4' },
    { id: 'cbc_pc', name: 'Platelet Count', type: 'cbc_pc' as const, requiredVisits: [1, 3, 6], unit: 'x10³/µL', refRange: '150-450' },
    { id: 'rpr', name: 'RPR/VDRL (Syphilis)', type: 'rpr' as const, requiredVisits: [1] },
    { id: 'hiv', name: 'HIV Screening', type: 'hiv' as const, requiredVisits: [1, 2, 3] },
    { id: 'hep_b', name: 'Hepatitis B', type: 'hep_b' as const, requiredVisits: [1] },
    { id: 'ogtt_75g', name: '75g OGTT', type: 'ogtt_75g' as const, requiredVisits: [2, 3], unit: 'mg/dL', refRange: 'Fasting <92, 1hr <180, 2hr <153' },
    { id: 'tb_screening', name: 'TB Screening', type: 'tb_screening' as const, requiredVisits: [1] },
    { id: 'urinalysis', name: 'Urinalysis', type: 'urinalysis' as const, requiredVisits: [1, 3, 5] },
    { id: 'ultrasound', name: 'Ultrasound', type: 'ultrasound' as const, requiredVisits: [1, 2, 3] },
    { id: 'other', name: 'Other Labs', type: 'other' as const, requiredVisits: [1, 2, 3, 4, 5, 6, 7, 8] },
  ],
  visitLabels: ANC_VISIT_CONFIG.targets,
} as const;