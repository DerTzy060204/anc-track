// Mock API Service Layer using localStorage
// This can be swapped for a real backend API later

import type {
  User,
  Patient,
  ANCVisit,
  LabResult,
  BirthPlan,
  AuditLogEntry,
  AnnexAPlanRecord,
  ScreeningRule,
  ScreeningSuggestion,
  UserRole,
  PaginatedResponse,
  QueryParams,
  ApiResponse,
} from '../types';
import { generateId } from '../lib/utils';

// ============================================
// STORAGE KEYS
// ============================================

const STORAGE_KEYS = {
  USERS: 'anc_track_users',
  PATIENTS: 'anc_track_patients',
  VISITS: 'anc_track_visits',
  LABS: 'anc_track_labs',
  BIRTH_PLANS: 'anc_track_birth_plans',
  AUDIT_LOGS: 'anc_track_audit_logs',
  SCREENING_RULES: 'anc_track_screening_rules',
  SCREENING_SUGGESTIONS: 'anc_track_screening_suggestions',
  ANNEX_A_PLANS: 'anc_track_annex_a_plans',
  CURRENT_USER: 'anc_track_current_user',
  SESSION: 'anc_track_session',
} as const;

// ============================================
// GENERIC STORAGE HELPERS
// ============================================

function getStorage<T>(key: string): T[] {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function setStorage<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

function generateTimestamp(): string {
  return new Date().toISOString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getPathValue(root: unknown, path: string): unknown {
  let current = root;
  for (const segment of path.split('.')) {
    if (!isRecord(current) || !(segment in current)) return undefined;
    current = current[segment];
  }
  return current;
}

function hasValue(value: unknown): boolean {
  return value !== undefined && value !== null && value !== '';
}

function matchesField(value: unknown, condition: Record<string, unknown>): boolean {
  if ('equals' in condition && value !== condition.equals) return false;
  if (Array.isArray(condition.in) && !condition.in.includes(value)) return false;
  if ('contains' in condition && !(Array.isArray(value)
    ? value.includes(condition.contains)
    : typeof value === 'string' && value.includes(String(condition.contains)))) return false;
  if (condition.exists === true && !hasValue(value)) return false;
  if (condition.exists === false && hasValue(value)) return false;
  if (typeof condition.gte === 'number' && !(typeof value === 'number' && value >= condition.gte)) return false;
  if (typeof condition.lte === 'number' && !(typeof value === 'number' && value <= condition.lte)) return false;

  const hasOperator = 'equals' in condition || 'in' in condition || 'contains' in condition || 'exists' in condition || 'gte' in condition || 'lte' in condition;
  return hasOperator ? true : Boolean(value);
}

function matchesCondition(condition: Record<string, unknown>, context: Record<string, unknown>): boolean {
  if (condition.manualReview === true) return false;

  if (Array.isArray(condition.allOf)) {
    return condition.allOf.every((item) => isRecord(item) && matchesCondition(item, context));
  }

  if (Array.isArray(condition.anyOf)) {
    return condition.anyOf.some((item) => isRecord(item) && matchesCondition(item, context));
  }

  if (Array.isArray(condition.fields)) {
    const fields = condition.fields.filter((field): field is string => typeof field === 'string');
    const values = Array.isArray(condition.values) ? condition.values : undefined;
    const equals = condition.equals;
    const matchCount = fields.filter((field) => {
      const value = getPathValue(context, field);
      if (values) return values.includes(value);
      if ('equals' in condition) return value === equals;
      return Boolean(value);
    }).length;
    const minimum = typeof condition.minMatches === 'number' ? condition.minMatches : 1;
    return fields.length > 0 && matchCount >= minimum;
  }

  if (typeof condition.field === 'string') {
    return matchesField(getPathValue(context, condition.field), condition);
  }

  return false;
}

function trimesterForVisit(visitNumber: number, aogByLmp?: number): number {
  const weeks = typeof aogByLmp === 'number' ? aogByLmp : visitNumber === 1 ? 12 : visitNumber <= 3 ? 26 : 27;
  return weeks < 13 ? 1 : weeks < 27 ? 2 : 3;
}

// ============================================
// AUDIT LOGGING
// ============================================

interface AuditLogParams {
  userId: string;
  userName: string;
  userRole: UserRole;
  action: AuditLogEntry['action'];
  resourceType: string;
  resourceId: string;
  fieldName?: string;
  oldValue?: unknown;
  newValue?: unknown;
}

function createAuditLog(params: AuditLogParams): void {
  const logs = getStorage<AuditLogEntry>(STORAGE_KEYS.AUDIT_LOGS);
  const entry: AuditLogEntry = {
    id: generateId('audit_'),
    ...params,
    ipAddress: '127.0.0.1', // Mock
    userAgent: navigator.userAgent,
    timestamp: generateTimestamp(),
  };
  logs.unshift(entry);
  // Keep only last 10000 entries
  if (logs.length > 10000) logs.splice(10000);
  setStorage(STORAGE_KEYS.AUDIT_LOGS, logs);
}

// ============================================
// USER SERVICE
// ============================================

type StoredUser = User & { password?: string };

function withoutPassword(user: StoredUser): User {
  const { password: _password, ...publicUser } = user;
  return publicUser;
}

export const userService = {
  async getAll(params?: QueryParams): Promise<PaginatedResponse<User>> {
    let users = getStorage<StoredUser>(STORAGE_KEYS.USERS);
    
    if (params?.search) {
      const search = params.search.toLowerCase();
      users = users.filter(u => 
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        u.role.includes(search)
      );
    }
    
    if (params?.sortBy) {
      users.sort((a, b) => {
        const aVal = a[params.sortBy as keyof User];
        const bVal = b[params.sortBy as keyof User];
        const order = params.sortOrder === 'desc' ? -1 : 1;
        return aVal > bVal ? order : -order;
      });
    }
    
    const page = params?.page || 1;
    const pageSize = params?.pageSize || 10;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    
    return {
      data: users.slice(start, end).map(withoutPassword),
      total: users.length,
      page,
      pageSize,
      totalPages: Math.ceil(users.length / pageSize),
    };
  },

  async getById(id: string): Promise<ApiResponse<User>> {
    const users = getStorage<StoredUser>(STORAGE_KEYS.USERS);
    const user = users.find(u => u.id === id);
    return { data: user ? withoutPassword(user) : null, error: user ? null : 'User not found', success: !!user };
  },

  async create(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<User>> {
    const users = getStorage<StoredUser>(STORAGE_KEYS.USERS);
    const now = generateTimestamp();
    const user: User = {
      ...data,
      id: generateId('user_'),
      createdAt: now,
      updatedAt: now,
    };
    users.push(user);
    setStorage(STORAGE_KEYS.USERS, users);
    
    createAuditLog({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'create',
      resourceType: 'user',
      resourceId: user.id,
    });
    
    return { data: withoutPassword(user), error: null, success: true };
  },

  async update(id: string, data: Partial<User>): Promise<ApiResponse<User>> {
    const users = getStorage<StoredUser>(STORAGE_KEYS.USERS);
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return { data: null, error: 'User not found', success: false };
    
    const oldUser = withoutPassword(users[index]);
    const updated = { ...users[index], ...data, updatedAt: generateTimestamp() };
    users[index] = updated;
    setStorage(STORAGE_KEYS.USERS, users);
    
    createAuditLog({
      userId: updated.id,
      userName: updated.name,
      userRole: updated.role,
      action: 'update',
      resourceType: 'user',
      resourceId: id,
      oldValue: oldUser,
      newValue: withoutPassword(updated),
    });
    
    return { data: withoutPassword(updated), error: null, success: true };
  },

  async updateProfile(
    id: string,
    data: Partial<Pick<User, 'name' | 'email' | 'facilityId' | 'licenseNumber' | 'ptrNumber' | 'avatar'>>,
    passwordChange?: { currentPassword: string; newPassword: string }
  ): Promise<ApiResponse<User>> {
    const users = getStorage<StoredUser>(STORAGE_KEYS.USERS);
    const index = users.findIndex((candidate) => candidate.id === id);
    if (index === -1) return { data: null, error: 'User not found', success: false };

    const normalizedEmail = data.email?.trim().toLowerCase();
    if (
      normalizedEmail &&
      users.some((candidate, candidateIndex) =>
        candidateIndex !== index && candidate.email.toLowerCase() === normalizedEmail
      )
    ) {
      return { data: null, error: 'This email address is already in use', success: false };
    }

    const existing = users[index];
    if (passwordChange && existing.password !== passwordChange.currentPassword) {
      return { data: null, error: 'Current password is incorrect', success: false };
    }

    const updated: StoredUser = {
      ...existing,
      ...data,
      ...(normalizedEmail ? { email: normalizedEmail } : {}),
      ...(passwordChange ? { password: passwordChange.newPassword } : {}),
      updatedAt: generateTimestamp(),
    };
    users[index] = updated;
    setStorage(STORAGE_KEYS.USERS, users);
    const publicUser = withoutPassword(updated);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(publicUser));

    createAuditLog({
      userId: updated.id,
      userName: updated.name,
      userRole: updated.role,
      action: 'update',
      resourceType: 'user',
      resourceId: id,
      oldValue: withoutPassword(existing),
      newValue: publicUser,
    });

    return { data: publicUser, error: null, success: true };
  },

  async delete(id: string): Promise<ApiResponse<void>> {
    const users = getStorage<User>(STORAGE_KEYS.USERS);
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return { data: null, error: 'User not found', success: false };
    
    const user = users[index];
    users.splice(index, 1);
    setStorage(STORAGE_KEYS.USERS, users);
    
    createAuditLog({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'delete',
      resourceType: 'user',
      resourceId: id,
    });
    
    return { data: undefined, error: null, success: true };
  },

  async authenticate(email: string, password: string): Promise<ApiResponse<User>> {
    const users = getStorage<StoredUser>(STORAGE_KEYS.USERS);
    const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password && u.isActive);
    
    if (!user) {
      return { data: null, error: 'Invalid credentials', success: false };
    }
    
    const updatedUser = withoutPassword({ ...user, lastLoginAt: generateTimestamp() });
    const userIndex = users.findIndex(u => u.id === user.id);
    users[userIndex] = { ...user, lastLoginAt: generateTimestamp() };
    setStorage(STORAGE_KEYS.USERS, users);
    
    // Store session
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ token: generateId('token_'), expiresAt: Date.now() + 30 * 60 * 1000 }));
    
    createAuditLog({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'read', // Login is a read action
      resourceType: 'auth',
      resourceId: 'login',
    });
    
    return { data: updatedUser, error: null, success: true };
  },

  async logout(): Promise<void> {
    const currentUser = userService.getCurrentUser();
    if (currentUser) {
      createAuditLog({
        userId: currentUser.id,
        userName: currentUser.name,
        userRole: currentUser.role,
        action: 'read',
        resourceType: 'auth',
        resourceId: 'logout',
      });
    }
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  },

  getCurrentUser(): User | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async seedDefaultUsers(): Promise<void> {
    const users = getStorage<User>(STORAGE_KEYS.USERS);
    if (users.length > 0) return;
    
    const defaultUsers: Omit<User, 'id' | 'createdAt' | 'updatedAt' | 'password'>[] = [
      {
        email: 'admin@anc-track.gov.ph',
        name: 'Dr. Maria Santos, MD',
        role: 'admin',
        licenseNumber: 'MD-12345',
        ptrNumber: 'PTR-2024-001',
        isActive: true,
      },
      {
        email: 'doctor@anc-track.gov.ph',
        name: 'Dr. Juan Dela Cruz, MD',
        role: 'doctor',
        licenseNumber: 'MD-67890',
        ptrNumber: 'PTR-2024-002',
        isActive: true,
      },
      {
        email: 'nurse@anc-track.gov.ph',
        name: 'Nurse Ana Reyes, RN',
        role: 'healthcare_worker',
        isActive: true,
      },
      {
        email: 'lab@anc-track.gov.ph',
        name: 'MedTech Carlos Garcia, RMT',
        role: 'lab_staff',
        isActive: true,
      },
      {
        email: 'patient@anc-track.gov.ph',
        name: 'Maria Clara Santos',
        role: 'patient',
        isActive: true,
      },
    ];
    
    const now = generateTimestamp();
    const seededUsers = defaultUsers.map(u => ({
      ...u,
      password: 'password123', // Default password for demo
      id: generateId('user_'),
      createdAt: now,
      updatedAt: now,
    }));
    
    setStorage(STORAGE_KEYS.USERS, seededUsers);
  },
};

// ============================================
// PATIENT SERVICE
// ============================================

export const patientService = {
  async getAll(params?: QueryParams): Promise<PaginatedResponse<Patient>> {
    let patients = getStorage<Patient>(STORAGE_KEYS.PATIENTS);
    
    if (params?.search) {
      const search = params.search.toLowerCase();
      patients = patients.filter(p => 
        p.info.surname.toLowerCase().includes(search) ||
        p.info.firstName.toLowerCase().includes(search) ||
        p.patientNumber.toLowerCase().includes(search) ||
        p.info.philHealthId?.toLowerCase().includes(search)
      );
    }
    
    if (params?.sortBy) {
      patients.sort((a, b) => {
        const aVal = a[params.sortBy as keyof Patient];
        const bVal = b[params.sortBy as keyof Patient];
        const order = params.sortOrder === 'desc' ? -1 : 1;
        return aVal > bVal ? order : -order;
      });
    } else {
      patients.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }
    
    const page = params?.page || 1;
    const pageSize = params?.pageSize || 10;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    
    return {
      data: patients.slice(start, end),
      total: patients.length,
      page,
      pageSize,
      totalPages: Math.ceil(patients.length / pageSize),
    };
  },

  async getById(id: string): Promise<ApiResponse<Patient>> {
    const patients = getStorage<Patient>(STORAGE_KEYS.PATIENTS);
    const patient = patients.find(p => p.id === id);
    
    if (patient) {
      createAuditLog({
        userId: 'current', // Will be replaced by actual user in component
        userName: 'Current User',
        userRole: 'healthcare_worker',
        action: 'read',
        resourceType: 'patient',
        resourceId: id,
      });
    }
    
    return { data: patient || null, error: patient ? null : 'Patient not found', success: !!patient };
  },

  async create(data: Omit<Patient, 'id' | 'patientNumber' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy' | 'ancillaryHistory'> & {
    createdBy: string;
    ancillaryHistory?: Patient['ancillaryHistory'];
  }): Promise<ApiResponse<Patient>> {
    const patients = getStorage<Patient>(STORAGE_KEYS.PATIENTS);
    const now = generateTimestamp();
    const patient: Patient = {
      ...data,
      id: generateId('patient_'),
      patientNumber: generatePatientNumber(),
      ancillaryHistory: data.ancillaryHistory || {
        personalSocial: {
          oralHealth: {},
          dietaryIntake: {
            highSugar: false,
            highFat: false,
            highSalt: false,
            lowFiber: false,
            balancedDiet: false,
          },
          smoking: { status: 'never' },
          alcohol: { status: 'never' },
          substanceUse: { status: 'never' },
          mentalHealthTrauma: {
            historyIpv: false,
            currentIpv: false,
            historyPsychologicalDisturbance: false,
          },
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
          },
        },
        pastMedicalHistory: {},
      },
      createdAt: now,
      updatedAt: now,
      createdBy: data.createdBy,
      updatedBy: data.createdBy,
    };
    patients.push(patient);
    setStorage(STORAGE_KEYS.PATIENTS, patients);
    
    createAuditLog({
      userId: data.createdBy,
      userName: 'Current User',
      userRole: 'healthcare_worker',
      action: 'create',
      resourceType: 'patient',
      resourceId: patient.id,
    });
    
    return { data: patient, error: null, success: true };
  },

  async update(id: string, data: Partial<Patient>, userId: string): Promise<ApiResponse<Patient>> {
    const patients = getStorage<Patient>(STORAGE_KEYS.PATIENTS);
    const index = patients.findIndex(p => p.id === id);
    if (index === -1) return { data: null, error: 'Patient not found', success: false };
    
    const oldPatient = { ...patients[index] };
    const updated = { ...patients[index], ...data, updatedAt: generateTimestamp(), updatedBy: userId };
    patients[index] = updated;
    setStorage(STORAGE_KEYS.PATIENTS, patients);
    
    createAuditLog({
      userId,
      userName: 'Current User',
      userRole: 'healthcare_worker',
      action: 'update',
      resourceType: 'patient',
      resourceId: id,
      oldValue: oldPatient,
      newValue: updated,
    });
    
    return { data: updated, error: null, success: true };
  },

  async delete(id: string, userId: string): Promise<ApiResponse<void>> {
    const patients = getStorage<Patient>(STORAGE_KEYS.PATIENTS);
    const index = patients.findIndex(p => p.id === id);
    if (index === -1) return { data: null, error: 'Patient not found', success: false };
    
    const patient = patients[index];
    patients.splice(index, 1);
    setStorage(STORAGE_KEYS.PATIENTS, patients);
    
    createAuditLog({
      userId,
      userName: 'Current User',
      userRole: 'healthcare_worker',
      action: 'delete',
      resourceType: 'patient',
      resourceId: id,
    });
    
    return { data: undefined, error: null, success: true };
  },

  async getVisits(patientId: string): Promise<ANCVisit[]> {
    const visits = getStorage<ANCVisit>(STORAGE_KEYS.VISITS);
    return visits.filter(v => v.patientId === patientId).sort((a, b) => a.visitNumber - b.visitNumber);
  },
};

// ============================================
// VISIT SERVICE
// ============================================

export const visitService = {
  async getAll(params?: { patientId?: string }): Promise<ApiResponse<ANCVisit[]>> {
    const visits = getStorage<ANCVisit>(STORAGE_KEYS.VISITS);
    const filtered = params?.patientId
      ? visits.filter((visit) => visit.patientId === params.patientId)
      : visits;
    return { data: filtered, error: null, success: true };
  },

  async getById(id: string): Promise<ApiResponse<ANCVisit>> {
    const visits = getStorage<ANCVisit>(STORAGE_KEYS.VISITS);
    const visit = visits.find(v => v.id === id);
    return { data: visit || null, error: visit ? null : 'Visit not found', success: !!visit };
  },

  async create(data: Omit<ANCVisit, 'id' | 'recordedAt' | 'updatedAt' | 'recordedByName'> & { recordedBy: string; recordedByName: string }): Promise<ApiResponse<ANCVisit>> {
    const visits = getStorage<ANCVisit>(STORAGE_KEYS.VISITS);
    const now = generateTimestamp();
    const visit: ANCVisit = {
      ...data,
      id: generateId('visit_'),
      recordedAt: now,
      updatedAt: now,
      status: 'draft',
    };
    visits.push(visit);
    setStorage(STORAGE_KEYS.VISITS, visits);
    
    createAuditLog({
      userId: data.recordedBy,
      userName: data.recordedByName,
      userRole: 'healthcare_worker',
      action: 'create',
      resourceType: 'visit',
      resourceId: visit.id,
    });
    
    return { data: visit, error: null, success: true };
  },

  async update(id: string, data: Partial<ANCVisit>, userId: string, userName: string, userRole: UserRole): Promise<ApiResponse<ANCVisit>> {
    const isUpdatingDoctorOnlyFields =
      data.abdominalExam !== undefined ||
      data.otherPhysicalExam !== undefined ||
      data.diagnosis !== undefined ||
      data.plansReferrals !== undefined;
    if (isUpdatingDoctorOnlyFields && userRole !== 'doctor') {
      return { data: null, error: 'Only doctors can update clinical exam findings, diagnosis, and plans/referrals', success: false };
    }

    const visits = getStorage<ANCVisit>(STORAGE_KEYS.VISITS);
    const index = visits.findIndex(v => v.id === id);
    if (index === -1) return { data: null, error: 'Visit not found', success: false };
    
    const oldVisit = { ...visits[index] };
    const clinicalSectionsChanged =
      data.abdominalExam !== undefined ||
      data.otherPhysicalExam !== undefined ||
      data.diagnosis !== undefined ||
      data.plansReferrals !== undefined;
    const reopenForClinicalCorrection = oldVisit.status === 'endorsed' && clinicalSectionsChanged;
    const updated = {
      ...visits[index],
      ...data,
      ...(reopenForClinicalCorrection ? { status: 'completed' as const, endorsedByDoctor: undefined } : {}),
      updatedAt: generateTimestamp(),
      updatedBy: userId,
    };
    visits[index] = updated;
    setStorage(STORAGE_KEYS.VISITS, visits);
    
    createAuditLog({
      userId,
      userName,
      userRole,
      action: 'update',
      resourceType: 'visit',
      resourceId: id,
      oldValue: oldVisit,
      newValue: updated,
    });
    
    return { data: updated, error: null, success: true };
  },

  async updateClinicalSections(
    id: string,
    data: Pick<Partial<ANCVisit>, 'abdominalExam' | 'otherPhysicalExam' | 'diagnosis' | 'plansReferrals'>,
    userId: string,
    userName: string,
    userRole: UserRole
  ): Promise<ApiResponse<ANCVisit>> {
    if (userRole !== 'doctor') {
      return { data: null, error: 'Only doctors can update clinical exam findings, diagnosis, and plans/referrals', success: false };
    }
    if (
      data.abdominalExam === undefined &&
      data.otherPhysicalExam === undefined &&
      data.diagnosis === undefined &&
      data.plansReferrals === undefined
    ) {
      return { data: null, error: 'No clinical section data was provided', success: false };
    }
    return this.update(id, data, userId, userName, userRole);
  },

  async complete(id: string, userId: string, userName: string, userRole: UserRole): Promise<ApiResponse<ANCVisit>> {
    return this.update(id, { status: 'completed' }, userId, userName, userRole);
  },

  async endorse(
    id: string,
    userId: string,
    userName: string,
    userRole: UserRole,
    signature: string,
    licensePtrNumber = ''
  ): Promise<ApiResponse<ANCVisit>> {
    if (userRole !== 'doctor') {
      return { data: null, error: 'Only doctors can endorse visits', success: false };
    }
    if (!signature.trim()) {
      return { data: null, error: 'An electronic signature is required', success: false };
    }
    const visit = getStorage<ANCVisit>(STORAGE_KEYS.VISITS).find((candidate) => candidate.id === id);
    if (!visit) return { data: null, error: 'Visit not found', success: false };
    if (visit.status !== 'completed') {
      return { data: null, error: 'Only completed visits can be endorsed', success: false };
    }

    return this.update(id, { 
      status: 'endorsed',
      endorsedByDoctor: {
        name: userName,
        role: 'doctor',
        signature,
        licensePtrNumber,
        timestamp: generateTimestamp(),
      }
    }, userId, userName, userRole);
  },

  async addHcwSignature(id: string, userId: string, userName: string, signature: string): Promise<ApiResponse<ANCVisit>> {
    return this.update(id, {
      seenByHcw: {
        name: userName,
        role: 'healthcare_worker',
        signature,
        timestamp: generateTimestamp(),
      }
    }, userId, userName, 'healthcare_worker');
  },
};

// ============================================
// LAB SERVICE
// ============================================

export const labService = {
  async getAll(params: { patientId: string }): Promise<LabResult[]> {
    const labs = getStorage<LabResult>(STORAGE_KEYS.LABS);
    return labs.filter((lab) => lab.patientId === params.patientId);
  },

  async getByPatient(patientId: string): Promise<LabResult[]> {
    const labs = getStorage<LabResult>(STORAGE_KEYS.LABS);
    return labs.filter(l => l.patientId === patientId).sort((a, b) => a.visitNumber - b.visitNumber);
  },

  async getByVisit(patientId: string, visitNumber: number): Promise<LabResult[]> {
    const labs = getStorage<LabResult>(STORAGE_KEYS.LABS);
    return labs.filter(l => l.patientId === patientId && l.visitNumber === visitNumber);
  },

  async create(data: Omit<LabResult, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<LabResult>> {
    const labs = getStorage<LabResult>(STORAGE_KEYS.LABS);
    const now = generateTimestamp();
    const lab: LabResult = {
      ...data,
      id: generateId('lab_'),
      createdAt: now,
      updatedAt: now,
    };
    labs.push(lab);
    setStorage(STORAGE_KEYS.LABS, labs);
    
    createAuditLog({
      userId: data.performedBy,
      userName: 'Current User',
      userRole: 'lab_staff',
      action: 'create',
      resourceType: 'lab',
      resourceId: lab.id,
    });
    
    return { data: lab, error: null, success: true };
  },

  async update(id: string, data: Partial<LabResult>, userId: string): Promise<ApiResponse<LabResult>> {
    const labs = getStorage<LabResult>(STORAGE_KEYS.LABS);
    const index = labs.findIndex(l => l.id === id);
    if (index === -1) return { data: null, error: 'Lab result not found', success: false };
    
    const updated = { ...labs[index], ...data, updatedAt: generateTimestamp() };
    labs[index] = updated;
    setStorage(STORAGE_KEYS.LABS, labs);
    
    createAuditLog({
      userId,
      userName: 'Current User',
      userRole: 'lab_staff',
      action: 'update',
      resourceType: 'lab',
      resourceId: id,
    });
    
    return { data: updated, error: null, success: true };
  },
};

// ============================================
// BIRTH PLAN SERVICE
// ============================================

export const birthPlanService = {
  async getByPatient(patientId: string): Promise<BirthPlan | null> {
    const plans = getStorage<BirthPlan>(STORAGE_KEYS.BIRTH_PLANS);
    return plans.find(p => p.patientId === patientId) || null;
  },

  async create(data: Omit<BirthPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<BirthPlan>> {
    const plans = getStorage<BirthPlan>(STORAGE_KEYS.BIRTH_PLANS);
    const now = generateTimestamp();
    const plan: BirthPlan = {
      ...data,
      id: generateId('birthplan_'),
      createdAt: now,
      updatedAt: now,
    };
    plans.push(plan);
    setStorage(STORAGE_KEYS.BIRTH_PLANS, plans);
    return { data: plan, error: null, success: true };
  },

  async update(id: string, data: Partial<BirthPlan>, userId: string): Promise<ApiResponse<BirthPlan>> {
    const plans = getStorage<BirthPlan>(STORAGE_KEYS.BIRTH_PLANS);
    const index = plans.findIndex(p => p.id === id);
    if (index === -1) return { data: null, error: 'Birth plan not found', success: false };
    
    const updated = { ...plans[index], ...data, updatedAt: generateTimestamp(), updatedBy: userId };
    plans[index] = updated;
    setStorage(STORAGE_KEYS.BIRTH_PLANS, plans);
    return { data: updated, error: null, success: true };
  },
};

// ============================================
// SCREENING RULES SERVICE
// ============================================

export const screeningService = {
  async getRules(): Promise<ScreeningRule[]> {
    const { DEFAULT_SCREENING_RULES, LEGACY_DEFAULT_SCREENING_RULES } = await import('../constants');
    const storedRules = getStorage<ScreeningRule>(STORAGE_KEYS.SCREENING_RULES);
    const legacyIds: Set<string> = new Set(LEGACY_DEFAULT_SCREENING_RULES.map((rule) => rule.id));
    const legacyRules = storedRules.filter((rule) => legacyIds.has(rule.id));
    const activeRules = storedRules.filter((rule) => !legacyIds.has(rule.id));
    const defaultsById = new Map(DEFAULT_SCREENING_RULES.map((rule) => [rule.id, rule]));
    const savedById = new Map(activeRules.map((rule) => [rule.id, rule]));

    const defaultRules = DEFAULT_SCREENING_RULES.map((defaultRule) => {
      const savedRule = savedById.get(defaultRule.id);
      return savedRule?.isCustomized
        ? { ...defaultRule, ...savedRule, planSection: defaultRule.planSection, screeningGroup: defaultRule.screeningGroup }
        : defaultRule;
    });
    const customRules = activeRules.filter((rule) => !defaultsById.has(rule.id));
    const migratedRules = [...defaultRules, ...customRules, ...legacyRules];
    if (JSON.stringify(storedRules) !== JSON.stringify(migratedRules)) {
      setStorage(STORAGE_KEYS.SCREENING_RULES, migratedRules);
    }

    return [...defaultRules, ...customRules];
  },

  async updateRule(rule: ScreeningRule): Promise<ApiResponse<ScreeningRule>> {
    const updatedRule = { ...rule, isCustomized: true };
    const rules = getStorage<ScreeningRule>(STORAGE_KEYS.SCREENING_RULES);
    const index = rules.findIndex(r => r.id === updatedRule.id);
    if (index === -1) {
      rules.push(updatedRule);
    } else {
      rules[index] = updatedRule;
    }
    setStorage(STORAGE_KEYS.SCREENING_RULES, rules);
    return { data: updatedRule, error: null, success: true };
  },

  async getSuggestions(patientId: string, visitNumber: number): Promise<ScreeningSuggestion[]> {
    const suggestions = getStorage<ScreeningSuggestion>(STORAGE_KEYS.SCREENING_SUGGESTIONS);
    return suggestions.filter(s => s.patientId === patientId && s.visitNumber === visitNumber);
  },

  async getPlanRecord(
    patientId: string,
    visitNumber: ScreeningSuggestion['visitNumber'],
  ): Promise<AnnexAPlanRecord> {
    const records = getStorage<AnnexAPlanRecord>(STORAGE_KEYS.ANNEX_A_PLANS);
    return records.find((record) => record.patientId === patientId && record.visitNumber === visitNumber) ?? {
      patientId,
      visitNumber,
      completedItemIds: [],
      updatedAt: '',
      updatedBy: '',
    };
  },

  async updatePlanItem(
    patientId: string,
    visitNumber: ScreeningSuggestion['visitNumber'],
    itemId: string,
    completed: boolean,
    userId: string,
  ): Promise<AnnexAPlanRecord> {
    const records = getStorage<AnnexAPlanRecord>(STORAGE_KEYS.ANNEX_A_PLANS);
    const index = records.findIndex((record) => record.patientId === patientId && record.visitNumber === visitNumber);
    const record = index >= 0 ? records[index] : {
      patientId,
      visitNumber,
      completedItemIds: [],
      updatedAt: '',
      updatedBy: '',
    };
    const completedItems = new Set(record.completedItemIds);
    if (completed) completedItems.add(itemId);
    else completedItems.delete(itemId);

    const updatedRecord: AnnexAPlanRecord = {
      ...record,
      completedItemIds: [...completedItems],
      updatedAt: generateTimestamp(),
      updatedBy: userId,
    };
    if (index >= 0) records[index] = updatedRecord;
    else records.push(updatedRecord);
    setStorage(STORAGE_KEYS.ANNEX_A_PLANS, records);
    return updatedRecord;
  },

  async createSuggestion(data: Omit<ScreeningSuggestion, 'id'>): Promise<ApiResponse<ScreeningSuggestion>> {
    const suggestions = getStorage<ScreeningSuggestion>(STORAGE_KEYS.SCREENING_SUGGESTIONS);
    const suggestion: ScreeningSuggestion = {
      ...data,
      id: generateId('suggestion_'),
    };
    suggestions.push(suggestion);
    setStorage(STORAGE_KEYS.SCREENING_SUGGESTIONS, suggestions);
    return { data: suggestion, error: null, success: true };
  },

  async updateSuggestionStatus(id: string, status: 'accepted' | 'dismissed', userId: string): Promise<ApiResponse<ScreeningSuggestion>> {
    const suggestions = getStorage<ScreeningSuggestion>(STORAGE_KEYS.SCREENING_SUGGESTIONS);
    const index = suggestions.findIndex(s => s.id === id);
    if (index === -1) return { data: null, error: 'Suggestion not found', success: false };
    
    const now = generateTimestamp();
    const updated = {
      ...suggestions[index],
      status,
      [status === 'accepted' ? 'acceptedBy' : 'dismissedBy']: userId,
      [status === 'accepted' ? 'acceptedAt' : 'dismissedAt']: now,
    };
    suggestions[index] = updated;
    setStorage(STORAGE_KEYS.SCREENING_SUGGESTIONS, suggestions);
    return { data: updated, error: null, success: true };
  },

  async evaluateRules(
    patientId: string,
    visitNumber: ScreeningSuggestion['visitNumber'],
  ): Promise<ScreeningSuggestion[]> {
    const rules = await this.getRules();
    const [patientResult, visitsResult] = await Promise.all([
      patientService.getById(patientId),
      visitService.getAll({ patientId }),
    ]);
    if (!patientResult.success || !patientResult.data) {
      throw new Error(patientResult.error || 'Patient not found while evaluating Annex A.');
    }
    if (!visitsResult.success) {
      throw new Error(visitsResult.error || 'Unable to load ANC visits for Annex A.');
    }

    const visit = (visitsResult.data || []).find((item) => item.visitNumber === visitNumber);
    const context = { patient: patientResult.data, visit };
    const matchingRules = rules.filter((rule) => {
      if (rule.category !== 'targeted' && rule.category !== 'context_specific') return false;
      if (rule.applicableVisits && !rule.applicableVisits.includes(visitNumber)) return false;
      if (rule.trigger.type === 'always') return true;
      if (rule.trigger.type === 'trimester') {
        return rule.trigger.condition.trimester === trimesterForVisit(visitNumber, visit?.aogByLmp);
      }
      return matchesCondition(rule.trigger.condition, context);
    });

    const savedSuggestions = await this.getSuggestions(patientId, visitNumber);
    const suggestions: ScreeningSuggestion[] = [];
    for (const rule of matchingRules) {
      const savedSuggestion = savedSuggestions.find((suggestion) => suggestion.ruleId === rule.id);
      if (savedSuggestion) {
        suggestions.push({
          ...savedSuggestion,
          id: savedSuggestion.id || generateId('suggestion_'),
          priority: rule.priority,
        });
        continue;
      }

      const result = await this.createSuggestion({
        ruleId: rule.id,
        ruleName: rule.name,
        patientId,
        visitNumber,
        suggestedAction: rule.action,
        priority: rule.priority,
        status: 'pending',
      });
      if (!result.success || !result.data) {
        throw new Error(result.error || `Unable to save suggestion for ${rule.name}.`);
      }
      suggestions.push(result.data);
    }

    return suggestions;
  },
};

// ============================================
// AUDIT LOG SERVICE
// ============================================

export const auditService = {
  async getAll(params?: QueryParams): Promise<PaginatedResponse<AuditLogEntry>> {
    let logs = getStorage<AuditLogEntry>(STORAGE_KEYS.AUDIT_LOGS);
    
    if (params?.search) {
      const search = params.search.toLowerCase();
      logs = logs.filter(l => 
        l.userName.toLowerCase().includes(search) ||
        l.resourceType.toLowerCase().includes(search) ||
        l.action.includes(search)
      );
    }
    
    if (params?.filters?.userId) {
      logs = logs.filter(l => l.userId === params.filters?.userId);
    }
    if (params?.filters?.resourceType) {
      logs = logs.filter(l => l.resourceType === params.filters?.resourceType);
    }
    if (params?.filters?.action) {
      logs = logs.filter(l => l.action === params.filters?.action);
    }
    if (params?.filters?.dateFrom) {
      logs = logs.filter(l => l.timestamp >= params.filters!.dateFrom!);
    }
    if (params?.filters?.dateTo) {
      logs = logs.filter(l => l.timestamp <= params.filters!.dateTo!);
    }
    
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    const page = params?.page || 1;
    const pageSize = params?.pageSize || 50;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    
    return {
      data: logs.slice(start, end),
      total: logs.length,
      page,
      pageSize,
      totalPages: Math.ceil(logs.length / pageSize),
    };
  },

  async exportLogs(filters?: QueryParams['filters']): Promise<AuditLogEntry[]> {
    let logs = getStorage<AuditLogEntry>(STORAGE_KEYS.AUDIT_LOGS);
    
    if (filters?.userId) {
      logs = logs.filter(l => l.userId === filters.userId);
    }
    if (filters?.resourceType) {
      logs = logs.filter(l => l.resourceType === filters.resourceType);
    }
    if (filters?.dateFrom) {
      logs = logs.filter(l => l.timestamp >= filters.dateFrom!);
    }
    if (filters?.dateTo) {
      logs = logs.filter(l => l.timestamp <= filters.dateTo!);
    }
    
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },
};

// ============================================
// INITIALIZATION
// ============================================

export async function initializeApp(): Promise<void> {
  await userService.seedDefaultUsers();
  
  // Seed sample patients if none exist
  const patients = getStorage<Patient>(STORAGE_KEYS.PATIENTS);
  if (patients.length === 0) {
    await seedSamplePatients();
  }
  
  // Initialize screening rules
  await screeningService.getRules();
}

async function seedSamplePatients(): Promise<void> {
  const { generateId } = await import('../lib/utils');
  const now = generateTimestamp();
  const userId = 'user_seed';
  
  // Sample Patient 1: Low Risk
  const patient1: Patient = {
    id: generateId('patient_'),
    patientNumber: generatePatientNumber(),
    info: {
      surname: 'Santos',
      firstName: 'Maria',
      middleName: 'Clara',
      age: 26,
      birthday: '1998-05-15',
      civilStatus: 'married',
      contactNumber: '09171234567',
      currentAddress: {
        street: '123 Rizal St.',
        barangay: 'Poblacion',
        city: 'Manila',
        province: 'Metro Manila',
        zipCode: '1000',
      },
      permanentAddress: {
        street: '123 Rizal St.',
        barangay: 'Poblacion',
        city: 'Manila',
        province: 'Metro Manila',
        zipCode: '1000',
      },
      religion: 'roman_catholic',
      employmentStatus: 'employed',
      occupation: 'Teacher',
      schoolStatus: 'graduated',
      educationLevel: 'college',
      philHealthStatus: 'member',
      philHealthId: '12-123456789-1',
      pwdId: '',
      is4Ps: false,
      isIndigenous: false,
      ethnicity: 'Tagalog',
      hasKonsultaProvider: true,
    },
    spousePartner: {
      surname: 'Santos',
      firstName: 'Juan',
      middleName: 'Pedro',
      age: 28,
      birthday: '1996-03-20',
      sexAtBirth: 'male',
      contactNumber: '09181234567',
      currentAddress: {
        street: '123 Rizal St.',
        barangay: 'Poblacion',
        city: 'Manila',
        province: 'Metro Manila',
        zipCode: '1000',
      },
      permanentAddress: {
        street: '123 Rizal St.',
        barangay: 'Poblacion',
        city: 'Manila',
        province: 'Metro Manila',
        zipCode: '1000',
      },
      religion: 'roman_catholic',
      employmentStatus: 'employed',
      occupation: 'Engineer',
      schoolStatus: 'graduated',
      educationLevel: 'college',
      philHealthStatus: 'dependent',
      bloodType: 'O+',
      relationshipToPatient: 'spouse',
    },
    ancillaryHistory: {
      personalSocial: {
        oralHealth: { lastDentistVisit: '2024-01-15', proceduresLast6Months: 'Cleaning' },
        dietaryIntake: { highSugar: false, highFat: false, highSalt: false, lowFiber: false, balancedDiet: true },
        smoking: { status: 'never' },
        alcohol: { status: 'never' },
        substanceUse: { status: 'never' },
        mentalHealthTrauma: { historyIpv: false, currentIpv: false, historyPsychologicalDisturbance: false },
      },
      familyHistory: {
        birthDefects: false,
        infectiousContacts: { tb: false, leprosy: false },
        conditions: {
          hypertension: false,
          stroke: false,
          heartDisease: false,
          highCholesterol: false,
          earlyHeartAttack: false,
          diabetes: false,
          mentalNeurologicalSubstance: false,
          cancer: false,
        },
      },
      pastMedicalHistory: {
        allergies: { condition: 'Allergies', hasCondition: false },
        anemia: { condition: 'Anemia', hasCondition: false },
        asthma: { condition: 'Asthma', hasCondition: false },
        diabetes: { condition: 'Diabetes', hasCondition: false },
        hypertension: { condition: 'Hypertension', hasCondition: false },
        thyroid: { condition: 'Thyroid Disorder', hasCondition: false },
        others: { condition: 'Others', hasCondition: false },
      },
    },
    createdAt: now,
    updatedAt: now,
    createdBy: userId,
    updatedBy: userId,
    consentGiven: true,
    consentDate: now,
  };
  
  // Sample Patient 2: High Risk with Warning Signs
  const patient2: Patient = {
    id: generateId('patient_'),
    patientNumber: generatePatientNumber(),
    info: {
      surname: 'Garcia',
      firstName: 'Ana',
      middleName: 'Rose',
      age: 37,
      birthday: '1987-08-22',
      civilStatus: 'married',
      contactNumber: '09179876543',
      currentAddress: {
        street: '456 Mabini Ave.',
        barangay: 'San Roque',
        city: 'Quezon City',
        province: 'Metro Manila',
        zipCode: '1100',
      },
      permanentAddress: {
        street: '456 Mabini Ave.',
        barangay: 'San Roque',
        city: 'Quezon City',
        province: 'Metro Manila',
        zipCode: '1100',
      },
      religion: 'roman_catholic',
      employmentStatus: 'employed',
      occupation: 'Accountant',
      schoolStatus: 'graduated',
      educationLevel: 'college',
      philHealthStatus: 'member',
      philHealthId: '13-987654321-2',
      pwdId: '',
      is4Ps: false,
      isIndigenous: false,
      ethnicity: 'Tagalog',
      hasKonsultaProvider: true,
    },
    spousePartner: {
      surname: 'Garcia',
      firstName: 'Roberto',
      middleName: 'Miguel',
      age: 39,
      birthday: '1985-11-10',
      sexAtBirth: 'male',
      contactNumber: '09189876543',
      currentAddress: {
        street: '456 Mabini Ave.',
        barangay: 'San Roque',
        city: 'Quezon City',
        province: 'Metro Manila',
        zipCode: '1100',
      },
      permanentAddress: {
        street: '456 Mabini Ave.',
        barangay: 'San Roque',
        city: 'Quezon City',
        province: 'Metro Manila',
        zipCode: '1100',
      },
      religion: 'roman_catholic',
      employmentStatus: 'employed',
      occupation: 'Businessman',
      schoolStatus: 'graduated',
      educationLevel: 'college',
      philHealthStatus: 'dependent',
      bloodType: 'A+',
      relationshipToPatient: 'spouse',
    },
    ancillaryHistory: {
      personalSocial: {
        oralHealth: { lastDentistVisit: '2023-12-01', proceduresLast6Months: 'Filling' },
        dietaryIntake: { highSugar: true, highFat: true, highSalt: true, lowFiber: true, balancedDiet: false },
        smoking: { status: 'current' },
        alcohol: { status: 'current', details: 'Occasional wine' },
        substanceUse: { status: 'never' },
        mentalHealthTrauma: { historyIpv: false, currentIpv: false, historyPsychologicalDisturbance: true, details: 'Anxiety disorder, on medication' },
      },
      familyHistory: {
        birthDefects: false,
        infectiousContacts: { tb: true, leprosy: false },
        conditions: {
          hypertension: true,
          stroke: false,
          heartDisease: true,
          highCholesterol: true,
          earlyHeartAttack: false,
          diabetes: true,
          mentalNeurologicalSubstance: true,
          cancer: false,
        },
      },
      pastMedicalHistory: {
        allergies: { condition: 'Allergies', hasCondition: true, details: 'Penicillin allergy' },
        anemia: { condition: 'Anemia', hasCondition: false },
        asthma: { condition: 'Asthma', hasCondition: true, details: 'Childhood asthma, controlled' },
        diabetes: { condition: 'Diabetes', hasCondition: true, details: 'GDM in previous pregnancy, now Type 2 DM' },
        hypertension: { condition: 'Hypertension', hasCondition: true, details: 'On maintenance meds' },
        thyroid: { condition: 'Thyroid Disorder', hasCondition: false },
        others: { condition: 'Others', hasCondition: false },
      },
    },
    createdAt: now,
    updatedAt: now,
    createdBy: userId,
    updatedBy: userId,
    consentGiven: true,
    consentDate: now,
  };
  
  // Sample Patient 3: Mid-pregnancy with labs
  const patient3: Patient = {
    id: generateId('patient_'),
    patientNumber: generatePatientNumber(),
    info: {
      surname: 'Reyes',
      firstName: 'Sofia',
      middleName: 'Elena',
      age: 22,
      birthday: '2002-02-14',
      civilStatus: 'living_together',
      contactNumber: '09175551234',
      currentAddress: {
        street: '789 Bonifacio Blvd.',
        barangay: 'Santa Cruz',
        city: 'Makati',
        province: 'Metro Manila',
        zipCode: '1200',
      },
      permanentAddress: {
        street: '789 Bonifacio Blvd.',
        barangay: 'Santa Cruz',
        city: 'Makati',
        province: 'Metro Manila',
        zipCode: '1200',
      },
      religion: 'iglesia_ni_cristo',
      employmentStatus: 'student',
      occupation: 'Nursing Student',
      schoolStatus: 'currently_enrolled',
      educationLevel: 'college',
      philHealthStatus: 'dependent',
      philHealthId: '14-555555555-3',
      pwdId: '',
      is4Ps: true,
      isIndigenous: false,
      ethnicity: 'Ilocano',
      hasKonsultaProvider: false,
    },
    spousePartner: {
      surname: 'Cruz',
      firstName: 'Miguel',
      middleName: 'Angelo',
      age: 24,
      birthday: '2000-07-08',
      sexAtBirth: 'male',
      contactNumber: '09185551234',
      currentAddress: {
        street: '789 Bonifacio Blvd.',
        barangay: 'Santa Cruz',
        city: 'Makati',
        province: 'Metro Manila',
        zipCode: '1200',
      },
      permanentAddress: {
        street: '789 Bonifacio Blvd.',
        barangay: 'Santa Cruz',
        city: 'Makati',
        province: 'Metro Manila',
        zipCode: '1200',
      },
      religion: 'iglesia_ni_cristo',
      employmentStatus: 'employed',
      occupation: 'Call Center Agent',
      schoolStatus: 'graduated',
      educationLevel: 'college',
      philHealthStatus: 'member',
      bloodType: 'B+',
      relationshipToPatient: 'partner',
    },
    ancillaryHistory: {
      personalSocial: {
        oralHealth: { lastDentistVisit: '2024-02-01', proceduresLast6Months: 'None' },
        dietaryIntake: { highSugar: false, highFat: false, highSalt: false, lowFiber: false, balancedDiet: true },
        smoking: { status: 'never' },
        alcohol: { status: 'never' },
        substanceUse: { status: 'never' },
        mentalHealthTrauma: { historyIpv: false, currentIpv: false, historyPsychologicalDisturbance: false },
      },
      familyHistory: {
        birthDefects: false,
        infectiousContacts: { tb: false, leprosy: false },
        conditions: {
          hypertension: false,
          stroke: false,
          heartDisease: false,
          highCholesterol: false,
          earlyHeartAttack: false,
          diabetes: false,
          mentalNeurologicalSubstance: false,
          cancer: false,
        },
      },
      pastMedicalHistory: {
        allergies: { condition: 'Allergies', hasCondition: false },
        anemia: { condition: 'Anemia', hasCondition: false },
        asthma: { condition: 'Asthma', hasCondition: false },
        diabetes: { condition: 'Diabetes', hasCondition: false },
        hypertension: { condition: 'Hypertension', hasCondition: false },
        thyroid: { condition: 'Thyroid Disorder', hasCondition: false },
        others: { condition: 'Others', hasCondition: false },
      },
    },
    createdAt: now,
    updatedAt: now,
    createdBy: userId,
    updatedBy: userId,
    consentGiven: true,
    consentDate: now,
  };
  
  const patients = [patient1, patient2, patient3];
  setStorage(STORAGE_KEYS.PATIENTS, patients);
  
  // Seed visits for each patient
  const visits: ANCVisit[] = [];
  
  // Patient 1 visits (low risk, 3 visits done)
  const p1Visits: Omit<ANCVisit, 'id'>[] = [
    {
      patientId: patient1.id,
      visitNumber: 1,
      dateOfConsult: '2024-10-15',
      aogByLmp: 10,
      recordedBy: userId,
      recordedByName: 'Nurse Ana Reyes, RN',
      recordedAt: '2024-10-15T09:00:00Z',
      updatedAt: '2024-10-15T09:00:00Z',
      status: 'completed',
      generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
      vitalSigns: { bpSystolic: 110, bpDiastolic: 70, heartRate: 78, respiratoryRate: 16, temperature: 36.8, temperatureMethod: 'axillary', oxygenSaturation: 98, oxygenRoomAir: true },
      anthropometrics: { height: 160, prePregnancyWeight: 55, currentWeight: 57, prePregnancyBmi: 21.5, currentBmi: 22.3, gestationalWeightGain: 2, bmiCategory: 'normal', recommendedGainMin: 11.3, recommendedGainMax: 15.9 },
      obWarningSigns: { poorFetalMovement: false, convulsionSeizure: false, lossOfConsciousness: false, persistentHeadache: false, blurredVision: false, fastDifficultBreathing: false, shortnessOfBreathChestPain: false, abdominalPain: false, contractions: false, leakingBagOfWater: false, painfulUrination: false, vaginalBleedingSpotting: false, passageOfClots: false, foulSmellingDischarge: false, calfPainRednessSwelling: false, fever: false, anyPresent: false },
    },
    {
      patientId: patient1.id,
      visitNumber: 2,
      dateOfConsult: '2024-11-20',
      aogByLmp: 20,
      recordedBy: userId,
      recordedByName: 'Nurse Ana Reyes, RN',
      recordedAt: '2024-11-20T09:30:00Z',
      updatedAt: '2024-11-20T09:30:00Z',
      status: 'completed',
      generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
      vitalSigns: { bpSystolic: 112, bpDiastolic: 72, heartRate: 80, respiratoryRate: 16, temperature: 36.7, temperatureMethod: 'axillary', oxygenSaturation: 98, oxygenRoomAir: true },
      anthropometrics: { height: 160, prePregnancyWeight: 55, currentWeight: 60, prePregnancyBmi: 21.5, currentBmi: 23.4, gestationalWeightGain: 5, bmiCategory: 'normal', recommendedGainMin: 11.3, recommendedGainMax: 15.9 },
      obWarningSigns: { poorFetalMovement: false, convulsionSeizure: false, lossOfConsciousness: false, persistentHeadache: false, blurredVision: false, fastDifficultBreathing: false, shortnessOfBreathChestPain: false, abdominalPain: false, contractions: false, leakingBagOfWater: false, painfulUrination: false, vaginalBleedingSpotting: false, passageOfClots: false, foulSmellingDischarge: false, calfPainRednessSwelling: false, fever: false, anyPresent: false },
    },
    {
      patientId: patient1.id,
      visitNumber: 3,
      dateOfConsult: '2024-12-05',
      aogByLmp: 26,
      recordedBy: userId,
      recordedByName: 'Nurse Ana Reyes, RN',
      recordedAt: '2024-12-05T10:00:00Z',
      updatedAt: '2024-12-05T10:00:00Z',
      status: 'completed',
      generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
      vitalSigns: { bpSystolic: 115, bpDiastolic: 75, heartRate: 82, respiratoryRate: 18, temperature: 36.8, temperatureMethod: 'axillary', oxygenSaturation: 97, oxygenRoomAir: true },
      anthropometrics: { height: 160, prePregnancyWeight: 55, currentWeight: 63, prePregnancyBmi: 21.5, currentBmi: 24.6, gestationalWeightGain: 8, bmiCategory: 'normal', recommendedGainMin: 11.3, recommendedGainMax: 15.9 },
      obWarningSigns: { poorFetalMovement: false, convulsionSeizure: false, lossOfConsciousness: false, persistentHeadache: false, blurredVision: false, fastDifficultBreathing: false, shortnessOfBreathChestPain: false, abdominalPain: false, contractions: false, leakingBagOfWater: false, painfulUrination: false, vaginalBleedingSpotting: false, passageOfClots: false, foulSmellingDischarge: false, calfPainRednessSwelling: false, fever: false, anyPresent: false },
    },
  ];
  
  // Patient 2 visits (high risk, 2 visits with warning signs)
  const p2Visits: Omit<ANCVisit, 'id'>[] = [
    {
      patientId: patient2.id,
      visitNumber: 1,
      dateOfConsult: '2024-10-10',
      aogByLmp: 10,
      recordedBy: userId,
      recordedByName: 'Nurse Ana Reyes, RN',
      recordedAt: '2024-10-10T09:00:00Z',
      updatedAt: '2024-10-10T09:00:00Z',
      status: 'completed',
      generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
      vitalSigns: { bpSystolic: 138, bpDiastolic: 88, heartRate: 88, respiratoryRate: 18, temperature: 36.9, temperatureMethod: 'axillary', oxygenSaturation: 97, oxygenRoomAir: true },
      anthropometrics: { height: 158, prePregnancyWeight: 68, currentWeight: 70, prePregnancyBmi: 27.2, currentBmi: 28.1, gestationalWeightGain: 2, bmiCategory: 'overweight', recommendedGainMin: 6.8, recommendedGainMax: 11.3 },
      obWarningSigns: { poorFetalMovement: false, convulsionSeizure: false, lossOfConsciousness: false, persistentHeadache: true, blurredVision: false, fastDifficultBreathing: false, shortnessOfBreathChestPain: false, abdominalPain: false, contractions: false, leakingBagOfWater: false, painfulUrination: false, vaginalBleedingSpotting: false, passageOfClots: false, foulSmellingDischarge: false, calfPainRednessSwelling: false, fever: false, anyPresent: true },
    },
    {
      patientId: patient2.id,
      visitNumber: 2,
      dateOfConsult: '2024-11-15',
      aogByLmp: 20,
      aogByUtz: 21,
      recordedBy: userId,
      recordedByName: 'Nurse Ana Reyes, RN',
      recordedAt: '2024-11-15T09:30:00Z',
      updatedAt: '2024-11-15T09:30:00Z',
      status: 'completed',
      generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
      vitalSigns: { bpSystolic: 142, bpDiastolic: 92, heartRate: 90, respiratoryRate: 20, temperature: 37.0, temperatureMethod: 'axillary', oxygenSaturation: 96, oxygenRoomAir: true },
      anthropometrics: { height: 158, prePregnancyWeight: 68, currentWeight: 73, prePregnancyBmi: 27.2, currentBmi: 29.2, gestationalWeightGain: 5, bmiCategory: 'overweight', recommendedGainMin: 6.8, recommendedGainMax: 11.3 },
      obWarningSigns: { poorFetalMovement: false, convulsionSeizure: false, lossOfConsciousness: false, persistentHeadache: true, blurredVision: true, fastDifficultBreathing: false, shortnessOfBreathChestPain: false, abdominalPain: true, contractions: false, leakingBagOfWater: false, painfulUrination: false, vaginalBleedingSpotting: false, passageOfClots: false, foulSmellingDischarge: false, calfPainRednessSwelling: false, fever: false, anyPresent: true },
    },
  ];
  
  // Patient 3 visits (mid-pregnancy, 4 visits with labs)
  const p3Visits: Omit<ANCVisit, 'id'>[] = [
    {
      patientId: patient3.id,
      visitNumber: 1,
      dateOfConsult: '2024-09-01',
      aogByLmp: 8,
      recordedBy: userId,
      recordedByName: 'Nurse Ana Reyes, RN',
      recordedAt: '2024-09-01T08:00:00Z',
      updatedAt: '2024-09-01T08:00:00Z',
      status: 'completed',
      generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
      vitalSigns: { bpSystolic: 108, bpDiastolic: 68, heartRate: 72, respiratoryRate: 14, temperature: 36.6, temperatureMethod: 'axillary', oxygenSaturation: 99, oxygenRoomAir: true },
      anthropometrics: { height: 162, prePregnancyWeight: 52, currentWeight: 53, prePregnancyBmi: 19.8, currentBmi: 20.2, gestationalWeightGain: 1, bmiCategory: 'normal', recommendedGainMin: 11.3, recommendedGainMax: 15.9 },
      obWarningSigns: { poorFetalMovement: false, convulsionSeizure: false, lossOfConsciousness: false, persistentHeadache: false, blurredVision: false, fastDifficultBreathing: false, shortnessOfBreathChestPain: false, abdominalPain: false, contractions: false, leakingBagOfWater: false, painfulUrination: false, vaginalBleedingSpotting: false, passageOfClots: false, foulSmellingDischarge: false, calfPainRednessSwelling: false, fever: false, anyPresent: false },
    },
    {
      patientId: patient3.id,
      visitNumber: 2,
      dateOfConsult: '2024-10-05',
      aogByLmp: 16,
      recordedBy: userId,
      recordedByName: 'Nurse Ana Reyes, RN',
      recordedAt: '2024-10-05T08:30:00Z',
      updatedAt: '2024-10-05T08:30:00Z',
      status: 'completed',
      generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
      vitalSigns: { bpSystolic: 110, bpDiastolic: 70, heartRate: 74, respiratoryRate: 16, temperature: 36.7, temperatureMethod: 'axillary', oxygenSaturation: 98, oxygenRoomAir: true },
      anthropometrics: { height: 162, prePregnancyWeight: 52, currentWeight: 56, prePregnancyBmi: 19.8, currentBmi: 21.3, gestationalWeightGain: 4, bmiCategory: 'normal', recommendedGainMin: 11.3, recommendedGainMax: 15.9 },
      obWarningSigns: { poorFetalMovement: false, convulsionSeizure: false, lossOfConsciousness: false, persistentHeadache: false, blurredVision: false, fastDifficultBreathing: false, shortnessOfBreathChestPain: false, abdominalPain: false, contractions: false, leakingBagOfWater: false, painfulUrination: false, vaginalBleedingSpotting: false, passageOfClots: false, foulSmellingDischarge: false, calfPainRednessSwelling: false, fever: false, anyPresent: false },
    },
    {
      patientId: patient3.id,
      visitNumber: 3,
      dateOfConsult: '2024-11-02',
      aogByLmp: 24,
      aogByUtz: 25,
      recordedBy: userId,
      recordedByName: 'Nurse Ana Reyes, RN',
      recordedAt: '2024-11-02T09:00:00Z',
      updatedAt: '2024-11-02T09:00:00Z',
      status: 'completed',
      generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
      vitalSigns: { bpSystolic: 112, bpDiastolic: 72, heartRate: 76, respiratoryRate: 16, temperature: 36.8, temperatureMethod: 'axillary', oxygenSaturation: 98, oxygenRoomAir: true },
      anthropometrics: { height: 162, prePregnancyWeight: 52, currentWeight: 59, prePregnancyBmi: 19.8, currentBmi: 22.5, gestationalWeightGain: 7, bmiCategory: 'normal', recommendedGainMin: 11.3, recommendedGainMax: 15.9 },
      obWarningSigns: { poorFetalMovement: false, convulsionSeizure: false, lossOfConsciousness: false, persistentHeadache: false, blurredVision: false, fastDifficultBreathing: false, shortnessOfBreathChestPain: false, abdominalPain: false, contractions: false, leakingBagOfWater: false, painfulUrination: false, vaginalBleedingSpotting: false, passageOfClots: false, foulSmellingDischarge: false, calfPainRednessSwelling: false, fever: false, anyPresent: false },
    },
    {
      patientId: patient3.id,
      visitNumber: 4,
      dateOfConsult: '2024-11-30',
      aogByLmp: 28,
      recordedBy: userId,
      recordedByName: 'Nurse Ana Reyes, RN',
      recordedAt: '2024-11-30T09:00:00Z',
      updatedAt: '2024-11-30T09:00:00Z',
      status: 'completed',
      generalSurvey: { conscious: true, coherent: true, notInCardiorespiratoryDistress: true },
      vitalSigns: { bpSystolic: 114, bpDiastolic: 74, heartRate: 78, respiratoryRate: 18, temperature: 36.8, temperatureMethod: 'axillary', oxygenSaturation: 97, oxygenRoomAir: true },
      anthropometrics: { height: 162, prePregnancyWeight: 52, currentWeight: 61, prePregnancyBmi: 19.8, currentBmi: 23.2, gestationalWeightGain: 9, bmiCategory: 'normal', recommendedGainMin: 11.3, recommendedGainMax: 15.9 },
      obWarningSigns: { poorFetalMovement: false, convulsionSeizure: false, lossOfConsciousness: false, persistentHeadache: false, blurredVision: false, fastDifficultBreathing: false, shortnessOfBreathChestPain: false, abdominalPain: false, contractions: false, leakingBagOfWater: false, painfulUrination: false, vaginalBleedingSpotting: false, passageOfClots: false, foulSmellingDischarge: false, calfPainRednessSwelling: false, fever: false, anyPresent: false },
    },
  ];
  
  [...p1Visits, ...p2Visits, ...p3Visits].forEach(v => {
    visits.push({ ...v, id: generateId('visit_') });
  });
  
  setStorage(STORAGE_KEYS.VISITS, visits);
  
  // Seed lab results for patient 3
  const labs: LabResult[] = [
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 1,
      testType: 'blood_type',
      testName: 'Blood Type',
      value: 'B+',
      dateDone: '2024-09-01',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 1,
      testType: 'rh_group',
      testName: 'Rh Group',
      value: 'Positive',
      dateDone: '2024-09-01',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 1,
      testType: 'cbc_hgb',
      testName: 'Hemoglobin',
      value: '12.5',
      unit: 'g/dL',
      referenceRange: '11-14',
      dateDone: '2024-09-01',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 1,
      testType: 'cbc_hct',
      testName: 'Hematocrit',
      value: '37',
      unit: '%',
      referenceRange: '33-39',
      dateDone: '2024-09-01',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 1,
      testType: 'rpr',
      testName: 'RPR/VDRL',
      value: 'Non-reactive',
      dateDone: '2024-09-01',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 1,
      testType: 'hiv',
      testName: 'HIV Screening',
      value: 'Non-reactive',
      dateDone: '2024-09-01',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 1,
      testType: 'hep_b',
      testName: 'Hepatitis B',
      value: 'Negative',
      dateDone: '2024-09-01',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 1,
      testType: 'urinalysis',
      testName: 'Urinalysis',
      value: 'Normal',
      dateDone: '2024-09-01',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 3,
      testType: 'ogtt_75g',
      testName: '75g OGTT',
      value: 'Fasting: 85, 1hr: 140, 2hr: 120',
      unit: 'mg/dL',
      referenceRange: 'Fasting <92, 1hr <180, 2hr <153',
      dateDone: '2024-11-02',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 3,
      testType: 'cbc_hgb',
      testName: 'Hemoglobin',
      value: '11.8',
      unit: 'g/dL',
      referenceRange: '11-14',
      dateDone: '2024-11-02',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('lab_'),
      patientId: patient3.id,
      visitNumber: 3,
      testType: 'urinalysis',
      testName: 'Urinalysis',
      value: 'Normal',
      dateDone: '2024-11-02',
      performedBy: userId,
      isAbnormal: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
  
  setStorage(STORAGE_KEYS.LABS, labs);
  
  console.log('Sample data seeded successfully');
}

// Helper function for patient number generation (also in utils)
function generatePatientNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ANC-${year}-${random}`;
}