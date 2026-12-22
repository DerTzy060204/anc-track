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
  Notification,
  NotificationFeed,
  PaginatedResponse,
  QueryParams,
  ApiResponse,
} from '../types';
import { generateId } from '../lib/utils';
import { authApi, serverApi } from './serverApi';

// ============================================
// STORAGE KEYS
// ============================================

const STORAGE_KEYS = {
  PATIENTS: 'anc_track_patients',
  VISITS: 'anc_track_visits',
  LABS: 'anc_track_labs',
  BIRTH_PLANS: 'anc_track_birth_plans',
  AUDIT_LOGS: 'anc_track_audit_logs',
  SCREENING_RULES: 'anc_track_screening_rules',
  SCREENING_SUGGESTIONS: 'anc_track_screening_suggestions',
  ANNEX_A_PLANS: 'anc_track_annex_a_plans',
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

export const userService = {
  async getAll(params?: QueryParams): Promise<PaginatedResponse<User>> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.pageSize) query.set('pageSize', String(params.pageSize));
    if (params?.search) query.set('search', params.search);
    const suffix = query.size ? `?${query.toString()}` : '';
    return serverApi.request<PaginatedResponse<User>>(`/users${suffix}`);
  },

  async getById(id: string): Promise<ApiResponse<User>> {
    const result = await serverApi.request<{ data: User }>(`/users/${encodeURIComponent(id)}`);
    return { data: result.data, error: null, success: true };
  },

  async create(data: Partial<User> & { password: string }): Promise<ApiResponse<User>> {
    const result = await serverApi.request<{ data: User }>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return { data: result.data, error: null, success: true };
  },

  async update(id: string, data: Partial<User> & { password?: string }): Promise<ApiResponse<User>> {
    const result = await serverApi.request<{ data: User }>(`/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return { data: result.data, error: null, success: true };
  },

  async updateProfile(
    _id: string,
    data: Partial<Pick<User, 'name' | 'email' | 'licenseNumber' | 'ptrNumber' | 'avatar'>>,
    passwordChange?: { currentPassword: string; newPassword: string },
  ): Promise<ApiResponse<User>> {
    const user = await authApi.updateProfile({
      ...data,
      ...(passwordChange ? {
        currentPassword: passwordChange.currentPassword,
        newPassword: passwordChange.newPassword,
      } : {}),
    });
    return { data: user, error: null, success: true };
  },

  async delete(id: string): Promise<ApiResponse<void>> {
    await serverApi.request<void>(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return { data: undefined, error: null, success: true };
  },

};

// ============================================
// PATIENT SERVICE
// ============================================

export const patientService = {
  async getAll(params?: QueryParams): Promise<PaginatedResponse<Patient>> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    const result = await serverApi.request<{ data: Patient[] }>(`/patients${query.size ? `?${query.toString()}` : ''}`);
    const patients = result.data || [];
    const page = params?.page || 1;
    const pageSize = params?.pageSize || 10;
    const start = (page - 1) * pageSize;
    return {
      data: patients.slice(start, start + pageSize),
      total: patients.length,
      page,
      pageSize,
      totalPages: Math.ceil(patients.length / pageSize),
    };
  },

  async getById(id: string): Promise<ApiResponse<Patient>> {
    try {
      const result = await serverApi.request<{ data: Patient }>(`/patients/${encodeURIComponent(id)}`);
      return { data: result.data, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Patient not found', success: false };
    }
  },

  async create(data: Omit<Patient, 'id' | 'patientNumber' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy' | 'ancillaryHistory'> & {
    createdBy: string;
    ancillaryHistory?: Patient['ancillaryHistory'];
  }): Promise<ApiResponse<Patient>> {
    try {
      const result = await serverApi.request<{ data: Patient }>('/patients', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return { data: result.data, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unable to create patient', success: false };
    }
  },

  async update(id: string, data: Partial<Patient>, userId: string): Promise<ApiResponse<Patient>> {
    try {
      const result = await serverApi.request<{ data: Patient }>(`/patients/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      return { data: result.data, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unable to update patient', success: false };
    }
  },

  async delete(id: string, userId: string): Promise<ApiResponse<void>> {
    try {
      await serverApi.request<void>(`/patients/${encodeURIComponent(id)}`, { method: 'DELETE' });
      return { data: undefined, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unable to delete patient', success: false };
    }
  },

  async getVisits(patientId: string): Promise<ANCVisit[]> {
    return serverApi.request<ANCVisit[]>(`/visits?patientId=${encodeURIComponent(patientId)}`);
  },
};

// ============================================
// VISIT SERVICE
// ============================================

export const visitService = {
  async getAll(params?: { patientId?: string }): Promise<ApiResponse<ANCVisit[]>> {
    const suffix = params?.patientId
      ? `?patientId=${encodeURIComponent(params.patientId)}`
      : '';
    try {
      const visits = await serverApi.request<ANCVisit[]>(`/visits${suffix}`);
      return { data: visits, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unable to load visits', success: false };
    }
  },

  async getById(id: string): Promise<ApiResponse<ANCVisit>> {
    try {
      const result = await serverApi.request<{ data: ANCVisit }>(`/visits/${encodeURIComponent(id)}`);
      return { data: result.data, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Visit not found', success: false };
    }
  },

  async create(data: Omit<ANCVisit, 'id' | 'recordedAt' | 'updatedAt' | 'recordedByName'> & { recordedBy: string; recordedByName: string }): Promise<ApiResponse<ANCVisit>> {
    try {
      const result = await serverApi.request<{ data: ANCVisit }>('/visits', {
        method: 'POST',
        body: JSON.stringify({
          patientId: data.patientId,
          visitNumber: data.visitNumber,
          dateOfConsult: data.dateOfConsult,
          aogByLmp: data.aogByLmp,
          aogByUtz: data.aogByUtz,
          status: 'draft',
        }),
      });
      return { data: result.data, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unable to create visit', success: false };
    }
  },

  async update(id: string, data: Partial<ANCVisit>, userId: string, userName: string, userRole: UserRole): Promise<ApiResponse<ANCVisit>> {
    try {
      const result = await serverApi.request<{ data: ANCVisit }>(`/visits/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      return { data: result.data, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unable to update visit', success: false };
    }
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
    return this.update(id, { 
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
    return serverApi.request<LabResult[]>(`/labs?patientId=${encodeURIComponent(params.patientId)}`);
  },

  async getByPatient(patientId: string): Promise<LabResult[]> {
    const labs = await this.getAll({ patientId });
    return labs.sort((a, b) => a.visitNumber - b.visitNumber);
  },

  async getByVisit(patientId: string, visitNumber: number): Promise<LabResult[]> {
    const labs = await this.getAll({ patientId });
    return labs.filter(l => l.visitNumber === visitNumber);
  },

  async create(data: Omit<LabResult, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<LabResult>> {
    try {
      const result = await serverApi.request<{ data: LabResult }>('/labs', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return { data: result.data, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unable to save lab result', success: false };
    }
  },

  async update(id: string, data: Partial<LabResult>, userId: string): Promise<ApiResponse<LabResult>> {
    try {
      const result = await serverApi.request<{ data: LabResult }>(`/labs/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      return { data: result.data, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unable to update lab result', success: false };
    }
  },

  async uploadAttachment(id: string, file: File): Promise<ApiResponse<{ url: string }>> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const result = await serverApi.request<{ data: { url: string } }>(`/labs/${encodeURIComponent(id)}/attachment`, {
        method: 'POST',
        body: formData,
      });
      return { data: result.data, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unable to upload attachment', success: false };
    }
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
    const query = auditQuery(params);
    return serverApi.request<PaginatedResponse<AuditLogEntry>>(`/audit-logs?${query.toString()}`);
  },

  async exportLogs(filters?: QueryParams['filters']): Promise<AuditLogEntry[]> {
    const query = auditQuery({ filters });
    const result = await serverApi.request<{ data: AuditLogEntry[] }>(`/audit-logs/export?${query.toString()}`);
    return result.data;
  },
};

export const notificationService = {
  async getAll(): Promise<NotificationFeed> {
    const result = await serverApi.request<{ data: NotificationFeed }>('/notifications');
    return result.data;
  },

  async markAsRead(id: string): Promise<Notification> {
    const result = await serverApi.request<{ data: Notification }>(
      `/notifications/${encodeURIComponent(id)}/read`,
      { method: 'PATCH' },
    );
    return result.data;
  },
};

function auditQuery(params?: QueryParams): URLSearchParams {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.pageSize) query.set('pageSize', String(params.pageSize));
  if (params?.search) query.set('search', params.search);
  for (const key of ['userId', 'resourceType', 'action', 'dateFrom', 'dateTo']) {
    const value = params?.filters?.[key];
    if (typeof value === 'string' && value) query.set(key, value);
  }
  return query;
}

// ============================================
// INITIALIZATION
// ============================================

// Helper function for patient number generation (also in utils)
function generatePatientNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ANC-${year}-${random}`;
}