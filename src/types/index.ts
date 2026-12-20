// Core Type Definitions for ANC-Track

// ============================================
// USER & AUTH TYPES
// ============================================

export type UserRole = 'admin' | 'doctor' | 'healthcare_worker' | 'lab_staff' | 'patient';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  facilityId?: string | null;
  licenseNumber?: string | null; // For doctors
  ptrNumber?: string | null; // For doctors
  avatar?: string | null;
  isActive: boolean;
  mustChangePassword?: boolean;
  patientId?: string | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData extends LoginCredentials {
  name: string;
  role: UserRole;
  facilityId?: string;
  licenseNumber?: string;
  ptrNumber?: string;
}

// ============================================
// PATIENT TYPES
// ============================================

export type CivilStatus = 'single' | 'married' | 'living_together' | 'widowed' | 'separated';
export type Religion = 'roman_catholic' | 'islam' | 'iglesia_ni_cristo' | 'seventh_day_adventist' | 'aglipay' | 'jehovahs_witness' | 'others';
export type EmploymentStatus = 'employed' | 'unemployed' | 'self_employed';
export type EducationLevel = 'no_formal' | 'elementary' | 'high_school' | 'vocational' | 'college' | 'post_graduate';
export type SchoolStatus = 'currently_enrolled' | 'graduated' | 'stopped' | 'never_attended';
export type PhilHealthStatus = 'member' | 'dependent' | 'none';
export type SexAtBirth = 'male' | 'female';
export type BloodType = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'not_known';
export type RelationshipType = 'spouse' | 'partner' | 'parent' | 'guardian' | 'legal_representative';

export interface Address {
  street: string;
  barangay: string;
  city: string;
  province: string;
  zipCode: string;
}

export interface PersonInfo {
  surname: string;
  firstName: string;
  middleName?: string;
  suffix?: string;
  age: number;
  birthday: string; // ISO date
  sexAtBirth?: SexAtBirth;
  civilStatus?: CivilStatus;
  obstetric?: ObstetricHistoryEntry[];
  contactNumber: string;
  currentAddress: Address;
  permanentAddress: Address;
  religion: Religion;
  religionOther?: string;
  employmentStatus: EmploymentStatus;
  occupation?: string;
  schoolStatus: SchoolStatus;
  educationLevel: EducationLevel;
  philHealthStatus: PhilHealthStatus;
  philHealthId?: string;
  pwdId?: string;
  is4Ps: boolean;
  isIndigenous: boolean;
  ethnicity?: string;
  hasKonsultaProvider: boolean;
  bloodType?: BloodType;
}

export interface SpousePartnerInfo extends PersonInfo {
  relationshipToPatient: RelationshipType;
}

export interface Patient {
  id: string;
  patientNumber: string; // Unique patient identifier
  info: PersonInfo;
  spousePartner?: SpousePartnerInfo;
  ancillaryHistory: AncillaryHistory;
  obGyneHistory?: OBGyneHistory;
  birthPlan?: BirthPlan;
  createdAt: string;
  updatedAt: string;
  createdBy: string; // User ID
  updatedBy: string;
  consentGiven: boolean;
  consentDate: string;
}

// ============================================
// ANCILLARY HISTORY TYPES
// ============================================

export interface OralHealth {
  lastDentistVisit?: string;
  proceduresLast6Months?: string;
  procedures?: {
    oralProphylaxis: boolean;
    cariesControlSdf: boolean;
    fillingsResinGi: boolean;
    none: boolean;
  };
}

export interface DietaryIntake {
  highSugar: boolean;
  highFat: boolean;
  highSalt: boolean;
  lowFiber: boolean;
  balancedDiet: boolean; // Pinggang Pinoy
}

export type SmokingStatus = 'never' | 'secondhand' | 'prior_pregnancy' | 'current' | 'vape';
export type AlcoholStatus = 'never' | 'prior' | 'current';
export type SubstanceStatus = 'never' | 'history' | 'current';

export interface SmokingInfo {
  status: SmokingStatus;
  dateStopped?: string;
  vapeUser?: boolean;
}

export interface AlcoholInfo {
  status: AlcoholStatus;
  details?: string;
}

export interface SubstanceUse {
  status: SubstanceStatus;
  substance?: string;
  mode?: string;
  amount?: string;
  frequency?: string;
}

export interface MentalHealthTrauma {
  historyIpv: boolean;
  currentIpv: boolean;
  historyPsychologicalDisturbance: boolean;
  details?: string;
}

export interface PersonalSocialHistory {
  oralHealth: OralHealth;
  dietaryIntake: DietaryIntake;
  smoking: SmokingInfo;
  alcohol: AlcoholInfo;
  substanceUse: SubstanceUse;
  mentalHealthTrauma: MentalHealthTrauma;
}

export interface FamilyHistory {
  birthDefects: boolean;
  birthDefectsDetails?: string;
  infectiousContacts: {
    tb: boolean;
    leprosy: boolean;
    others?: string;
  };
  conditions: {
    hypertension: boolean;
    stroke: boolean;
    heartDisease: boolean;
    highCholesterol: boolean;
    earlyHeartAttack: boolean;
    diabetes: boolean;
    mentalNeurologicalSubstance: boolean;
    cancer: boolean;
    cancerDetails?: string;
  };
}

export interface PastMedicalCondition {
  condition: string;
  hasCondition: boolean;
  details?: string; // medications, year of surgery/injury
}

export type PastMedicalConditions = Record<string, PastMedicalCondition>;

export interface AncillaryHistory {
  personalSocial: PersonalSocialHistory;
  familyHistory: FamilyHistory;
  pastMedicalHistory: PastMedicalConditions;
}

// ============================================
// OB-GYNE HISTORY (SECTION A)
// ============================================

export interface PregnancyTest {
  date: string;
  result: 'positive' | 'negative';
}

export interface BloodTyping {
  date: string;
  result: string; // e.g., "A+", "O-"
}

export interface MenstrualHistory {
  menarcheAge?: number;
  menarcheYear?: number;
  lmp: string; // Last Menstrual Period - ISO date
  duration: 'leq_7' | 'gt_7'; // ≤7 or >7 days
  cycle: 'lt_21' | '21_35' | 'gt_35'; // <21, 21-35, >35 days
  flowPadsPerDay?: number;
  flowSoakingMoreThanUsual: boolean;
  pastMenstrualPeriod?: string;
  dysmenorrhea: 'none' | 'mild_moderate' | 'severe';
}

export interface GynecologicHistory {
  lastPapSmearDate?: string;
  papSmearMethod?: 'papsmear' | 'via' | 'hpv_dna' | 'other';
  papSmearMethodOther?: string;
  findings: 'normal' | 'abnormal';
  findingsDetails?: string;
  otherGynecologicDisease?: string;
}

export interface ObstetricHistoryEntry {
  id: string;
  year: number;
  placeOfDelivery: string;
  typeOfDelivery: 'nsd' | 'cs' | 'vbac' | 'forceps' | 'vacuum' | 'breech' | 'other';
  typeOfDeliveryOther?: string;
  birthAttendant: 'doctor' | 'nurse' | 'midwife' | 'hilot' | 'other';
  birthAttendantOther?: string;
  birthWeight?: number; // in grams
  complicationsDetails?: string;
}

export interface ImmunizationHistory {
  hepB?: string; // date of last vaccination
  hpv?: string;
  covid19?: string;
  tetanusToxoid?: string;
  inactivatedInfluenza?: string;
  others?: string;
}

export interface SexualHistory {
  ageAtFirstContact?: number;
  riskBehaviors: {
    noCondom: boolean;
    analSex: boolean;
    multiplePartners: boolean;
    highRiskPartner: boolean;
    partnerInjectsDrugs: boolean;
    earlyCoitarche: boolean;
    none: boolean;
  };
  stiHistory: 'none' | 'sti' | 'hiv_aids';
  stiDetails?: string;
}

export interface ContraceptiveHistory {
  noContraceptiveUse: boolean;
  wantsToStartAfterBirth?: boolean;
  doesNotWantContraceptive?: boolean;
  withContraceptiveUse: boolean;
  preferredMethods?: ContraceptiveMethods;
  methods?: ContraceptiveMethods;
}

export interface ContraceptiveMethods {
  pills: boolean;
  implants: boolean;
  injectables: boolean;
  iud: boolean;
  condoms: boolean;
  tubalLigation: boolean;
  vasectomy: boolean;
  others: boolean;
  othersDetails?: string;
}

export interface OBGyneHistory {
  pregnancyTest: PregnancyTest;
  bloodTyping: BloodTyping;
  edd: string; // Expected Date of Delivery - ISO date
  gravida: number;
  para: number;
  term: number;
  preterm: number;
  abortion: number;
  living: number;
  menstrual: MenstrualHistory;
  gynecologic: GynecologicHistory;
  obstetric: ObstetricHistoryEntry[];
  immunization: ImmunizationHistory;
  sexual: SexualHistory;
  contraceptive: ContraceptiveHistory;
  riskFlags: string[]; // Field IDs that are flagged as risk factors
}

// ============================================
// ANC VISIT TYPES
// ============================================

export const ANC_VISIT_TARGETS = {
  1: { min: 0, max: 12, label: 'V1 ≤12 wks' },
  2: { min: 18, max: 22, label: 'V2 20 wks' },
  3: { min: 24, max: 28, label: 'V3 26 wks' },
  4: { min: 28, max: 32, label: 'V4 30 wks' },
  5: { min: 32, max: 36, label: 'V5 34 wks' },
  6: { min: 34, max: 38, label: 'V6 36 wks' },
  7: { min: 36, max: 40, label: 'V7 38 wks' },
  8: { min: 38, max: 42, label: 'V8 40 wks' },
} as const;

export type VisitNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface ANCVisit {
  id: string;
  patientId: string;
  visitNumber: VisitNumber;
  dateOfConsult: string; // ISO date
  aogByLmp: number; // weeks
  aogByUtz?: number; // weeks
  recordedBy: string; // User ID
  recordedByName: string;
  recordedAt: string;
  updatedAt: string;
  updatedBy?: string;
  
  // Section B.1 - General Survey & Vitals
  generalSurvey?: GeneralSurvey;
  vitalSigns?: VitalSigns;
  
  // Section B.2 - Anthropometrics
  anthropometrics?: Anthropometrics;
  
  // Section B.3 - OB Warning Signs
  obWarningSigns?: OBWarningSigns;
  
  // Section B.4 - Review of Systems
  reviewOfSystems?: ReviewOfSystems;
  
  // Section C - Abdominal Exam & PE (Doctor only)
  abdominalExam?: AbdominalExam;
  otherPhysicalExam?: OtherPhysicalExam;
  
  // Section D - Diagnosis & Risk Classification
  diagnosis?: Diagnosis;
  
  // Section E - Plans & Referrals
  plansReferrals?: PlansReferrals;
  
  // Signatures
  seenByHcw?: SignatureStamp;
  endorsedByDoctor?: SignatureStamp;
  
  status: 'draft' | 'completed' | 'endorsed';
}

export interface GeneralSurvey {
  conscious: boolean;
  coherent: boolean;
  notInCardiorespiratoryDistress: boolean;
  others?: string;
}

export interface VitalSigns {
  bpSystolic: number;
  bpDiastolic: number;
  heartRate: number; // bpm
  respiratoryRate: number; // per min
  temperature: number; // Celsius
  temperatureMethod: 'axillary' | 'tympanic' | 'infrared';
  oxygenSaturation: number; // %
  oxygenRoomAir: boolean;
}

export interface Anthropometrics {
  height: number; // cm
  prePregnancyWeight: number; // kg
  currentWeight: number; // kg
  prePregnancyBmi: number;
  currentBmi: number;
  gestationalWeightGain: number; // kg
  bmiCategory: 'underweight' | 'normal' | 'overweight' | 'obese';
  recommendedGainMin: number;
  recommendedGainMax: number;
}

export interface OBWarningSigns {
  poorFetalMovement: boolean;
  convulsionSeizure: boolean;
  lossOfConsciousness: boolean;
  persistentHeadache: boolean;
  blurredVision: boolean;
  fastDifficultBreathing: boolean;
  shortnessOfBreathChestPain: boolean;
  abdominalPain: boolean;
  contractions: boolean;
  leakingBagOfWater: boolean;
  painfulUrination: boolean;
  vaginalBleedingSpotting: boolean;
  passageOfClots: boolean;
  foulSmellingDischarge: boolean;
  calfPainRednessSwelling: boolean;
  fever: boolean;
  anyPresent: boolean; // Computed
}

export interface ReviewOfSystems {
  // General
  chillsNightSweats: boolean;
  lymphNodes: boolean;
  polydipsia: boolean;
  polyphagia: boolean;
  polyuria: boolean;
  unintentionalWeightLoss: boolean;
  rashes: boolean;
  
  // HEENT
  eyeDischargePain: boolean;
  visionProblems: boolean;
  hearingProblems: boolean;
  dryMouth: boolean;
  toothPain: boolean;
  neckMass: boolean;
  
  // Breast
  breastMassLump: boolean;
  breastChanges: boolean;
  breastDischarge: boolean;
  
  // Cardiorespiratory
  cough: boolean;
  wheezing: boolean;
  
  // Gastrointestinal
  abdominalMass: boolean;
  constipation: boolean;
  diarrhea: boolean;
  vomiting: boolean;
  
  // Genitourinary
  urinaryIncontinence: boolean;
  urinaryStones: boolean;
  
  // Neurologic/Psychiatric
  excessiveFearsGuiltSadnessAnger: boolean;
  extremeMoodChanges: boolean;
  hallucinations: boolean;
  sleepDifficulties: boolean;
  suicidalThoughts: boolean; // Critical flag
  
  // Hematologic
  bleeding: boolean;
  easyBruisability: boolean;
  
  // Musculoskeletal
  jointPainStiffness: boolean;
  
  // Others
  others?: string;
}

// ============================================
// SECTION C - DOCTOR ONLY
// ============================================

export type LeopoldL1 = 'cephalic' | 'breech' | 'transverse';
export type LeopoldL2 = 'right' | 'left';
export type LeopoldL3Presentation = 'cephalic' | 'breech' | 'transverse';
export type LeopoldL3Ballotable = 'ballotable' | 'non_ballotable';
export type LeopoldL4 = 'same_side' | 'fetal_back';

export interface AbdominalExam {
  fundicHeight: number; // cm
  fetalHeartTones: number; // bpm
  leopoldsManeuvers: {
    l1: LeopoldL1;
    l2: LeopoldL2;
    l3Presentation: LeopoldL3Presentation;
    l3Ballotable: LeopoldL3Ballotable;
    l4: LeopoldL4;
  };
  uterineActivity: string;
  cervicalDilation?: number; // cm
  cervicalEffacement?: number; // %
  otherFindings?: string;
}

export interface OtherPhysicalExam {
  skinAndNails: 'unremarkable' | 'with_findings';
  skinAndNailsDetails?: string;
  heent: 'unremarkable' | 'with_findings';
  heentDetails?: string;
  cardiovascular: 'unremarkable' | 'with_findings';
  cardiovascularDetails?: string;
  chestAndLungs: 'unremarkable' | 'with_findings';
  chestAndLungsDetails?: string;
  pelvic: 'unremarkable' | 'with_findings';
  pelvicDetails?: string;
  extremities: 'unremarkable' | 'with_findings';
  extremitiesDetails?: string;
}

// ============================================
// SECTION D & E - DOCTOR ONLY
// ============================================

export type RiskClassification = 'low_risk' | 'high_risk';

export interface Diagnosis {
  riskClassification: RiskClassification;
  diagnosisText: string;
  highRiskFactors: string[]; // Auto-detected factors
  doctorOverride?: boolean;
}

export interface PlansReferrals {
  labsNeeded: string[];
  medications: string[];
  specialInstructions: string;
  referrals: string[];
  followUpSchedule: string;
}

export interface SignatureStamp {
  name: string;
  role: UserRole;
  signature: string; // Base64 encoded signature image or typed name
  licensePtrNumber?: string; // For doctors
  timestamp: string; // ISO date
}

// ============================================
// ANNEX A - RECOMMENDED PLANS & TARGETED SCREENING
// ============================================

export interface ScreeningRule {
  id: string;
  name: string;
  description: string;
  category: 'to_all_services' | 'to_all_tests' | 'context_specific' | 'targeted';
  planSection?: string;
  screeningGroup?: string;
  isCustomized?: boolean;
  trigger: {
    type: 'always' | 'trimester' | 'risk_factor' | 'ros' | 'pe_finding' | 'lab_result' | 'age' | 'custom';
    condition: Record<string, unknown>;
  };
  action: {
    type: 'recommend_lab' | 'recommend_referral' | 'recommend_medication' | 'recommend_counseling' | 'alert_doctor';
    details: Record<string, unknown>;
  };
  priority: 'routine' | 'urgent' | 'critical';
  applicableVisits?: VisitNumber[];
  editableByAdmin: boolean;
}

export interface ScreeningSuggestion {
  id: string;
  ruleId: string;
  ruleName: string;
  patientId: string;
  visitNumber: VisitNumber;
  suggestedAction: ScreeningRule['action'];
  priority: ScreeningRule['priority'];
  status: 'pending' | 'accepted' | 'dismissed';
  acceptedBy?: string;
  acceptedAt?: string;
  dismissedBy?: string;
  dismissedAt?: string;
  notes?: string;
}

export interface AnnexAPlanRecord {
  patientId: string;
  visitNumber: VisitNumber;
  completedItemIds: string[];
  updatedAt: string;
  updatedBy: string;
}

// ============================================
// ANNEX B - LAB FLOW SHEET
// ============================================

export type LabTestType = 
  | 'blood_type' 
  | 'rh_group' 
  | 'cbc_hgb' 
  | 'cbc_hct' 
  | 'cbc_neu' 
  | 'cbc_lymph' 
  | 'cbc_eos' 
  | 'cbc_pc'
  | 'rpr' 
  | 'hiv' 
  | 'hep_b' 
  | 'ogtt_75g' 
  | 'tb_screening' 
  | 'urinalysis' 
  | 'ultrasound' 
  | 'other';

export interface LabResult {
  id: string;
  patientId: string;
  visitNumber: VisitNumber;
  testType: LabTestType;
  testName: string;
  value?: string;
  unit?: string;
  referenceRange?: string;
  isAbnormal: boolean;
  dateDone: string;
  performedBy: string; // User ID
  attachmentUrl?: string; // PDF/Image
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LabFlowSheetCell {
  testType: LabTestType;
  visitNumber: VisitNumber;
  isRequired: boolean; // White cell = required, Shaded = not routinely required
  result?: LabResult;
}

// ============================================
// ANNEX C - BIRTH PLAN
// ============================================

export interface BloodDonor {
  name: string;
  contact: string;
  address: string;
  bloodType: BloodType;
}

export interface BirthPlan {
  id: string;
  patientId: string;
  // Acknowledgments
  ackComplicationsCanDevelop: boolean;
  ackBestToDeliverInFacility: boolean;
  ackAgreeToTransfer: boolean;
  transferHospital?: string;
  transferTransport?: string;
  
  // Birth Details
  birthAttendant: string;
  placeOfDelivery: string;
  placeOfDeliveryLocation: string;
  distanceFromResidence?: string; // km or time
  isPhilhealthAccredited: boolean;
  plannedDeliveryType: 'nsd' | 'vbac' | 'elective_cs';
  estimatedCost: number; // PHP
  modeOfPayment: string;
  
  // Support System
  transportPersonName: string;
  transportPersonAddress: string;
  transportPersonContact: string;
  transportMeans?: string;
  accompaniedBy: string;
  accompaniedByRelationship?: string;
  accompaniedByAddress?: string;
  accompaniedByContact?: string;
  caretakerForChildren: string;
  caretakerRelationship?: string;
  emergencyContactName: string;
  emergencyContactNumber: string;
  emergencyContactAddress?: string;
  nearestCemoncFacility: string;
  nearestCemoncFacilityAddress?: string;
  
  // Blood Info
  patientBloodType: BloodType;
  possibleDonors: BloodDonor[];
  
  // Conforme
  conformeSignature: string;
  conformeDate: string;
  conformeName: string;
  
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

// ============================================
// AUDIT LOG
// ============================================

export interface AuditLogEntry {
  id: string;
  userId: string | null;
  userName: string;
  userRole: string;
  action: string;
  resourceType: string; // 'patient', 'visit', 'lab', 'birth_plan', etc.
  resourceId: string | null;
  fieldName?: string;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string;
  userAgent?: string;
  timestamp: string;
}

// ============================================
// PERMISSIONS & RBAC
// ============================================

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'print' | 'export' | 'endorse' | 'sign' | 'view_own' | 'edit_own';

export interface PermissionMatrix {
  [role: string]: {
    [module: string]: PermissionAction[];
  };
}

export const MODULES = {
  PATIENT_REGISTRATION: 'patient_registration',
  SECTION_A_OB_GYNE: 'section_a_ob_gyne',
  ANCILLARY_HISTORY: 'ancillary_history',
  VISIT_ENGINE: 'visit_engine',
  SECTION_B1_VITALS: 'section_b1_vitals',
  SECTION_B2_ANTHROPOMETRICS: 'section_b2_anthropometrics',
  SECTION_B3_WARNING_SIGNS: 'section_b3_warning_signs',
  SECTION_B4_ROS: 'section_b4_ros',
  SECTION_C_ABDOMINAL: 'section_c_abdominal',
  SECTION_C_PE: 'section_c_pe',
  SECTION_D_DIAGNOSIS: 'section_d_diagnosis',
  SECTION_E_PLANS: 'section_e_plans',
  ANNEX_A_SCREENING: 'annex_a_screening',
  ANNEX_B_LABS: 'annex_b_labs',
  ANNEX_C_BIRTH_PLAN: 'annex_c_birth_plan',
  DASHBOARD_ADMIN: 'dashboard_admin',
  DASHBOARD_DOCTOR: 'dashboard_doctor',
  DASHBOARD_HCW: 'dashboard_hcw',
  DASHBOARD_LAB: 'dashboard_lab',
  DASHBOARD_PATIENT: 'dashboard_patient',
  USER_MANAGEMENT: 'user_management',
  AUDIT_LOGS: 'audit_logs',
  SETTINGS: 'settings',
} as const;

export type ModuleKey = typeof MODULES[keyof typeof MODULES];

// ============================================
// DASHBOARD TYPES
// ============================================

export interface DashboardStats {
  totalPatients: number;
  visitsThisMonth: number;
  highRiskCount: number;
  overdueVisits: number;
  pendingLabResults: number;
  pendingEndorsements: number;
}

export interface AlertItem {
  id: string;
  type: 'warning_sign' | 'high_risk' | 'suicidal_ideation' | 'critical_lab' | 'overdue_visit';
  patientId: string;
  patientName: string;
  visitNumber?: VisitNumber;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  createdAt: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  targetPath: string | null;
  patientId: string | null;
  visitId: string | null;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationFeed {
  notifications: Notification[];
  unreadCount: number;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface QueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: Record<string, unknown>;
}