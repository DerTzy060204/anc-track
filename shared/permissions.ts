export type UserRole = 'admin' | 'doctor' | 'healthcare_worker' | 'lab_staff' | 'patient';

export type ResourceName =
  | 'user_management'
  | 'facility'
  | 'settings'
  | 'audit_logs'
  | 'patient'
  | 'visit'
  | 'section_a'
  | 'ancillary_history'
  | 'section_b'
  | 'section_c'
  | 'section_d'
  | 'section_e'
  | 'annex_a'
  | 'annex_b'
  | 'annex_c'
  | 'report';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'print' | 'export' | 'endorse' | 'manage';

export interface PermissionPrincipal {
  id: string;
  role: UserRole;
  patientId?: string | null;
}

export type PermissionResource = ResourceName | {
  name: ResourceName;
  ownerId?: string;
};

const moduleResources: Record<string, ResourceName> = {
  patient_registration: 'patient',
  section_a_ob_gyne: 'section_a',
  ancillary_history: 'ancillary_history',
  visit_engine: 'visit',
  section_b1_vitals: 'section_b',
  section_b2_anthropometrics: 'section_b',
  section_b3_warning_signs: 'section_b',
  section_b4_ros: 'section_b',
  section_c_abdominal: 'section_c',
  section_c_pe: 'section_c',
  section_d_diagnosis: 'section_d',
  section_e_plans: 'section_e',
  annex_a_screening: 'annex_a',
  annex_b_labs: 'annex_b',
  annex_c_birth_plan: 'annex_c',
  user_management: 'user_management',
  audit_logs: 'audit_logs',
  settings: 'settings',
};

const dashboardRoles: Record<string, readonly UserRole[]> = {
  dashboard_admin: ['admin'],
  dashboard_doctor: ['admin', 'doctor'],
  dashboard_hcw: ['admin', 'doctor', 'healthcare_worker'],
  dashboard_lab: ['admin', 'lab_staff'],
  dashboard_patient: ['patient'],
};

const staffRead = ['view', 'print', 'export'] as const;
const adminOnly = ['view', 'create', 'edit', 'delete', 'manage'] as const;

const rolePermissions: Record<UserRole, Partial<Record<ResourceName, readonly PermissionAction[]>>> = {
  admin: {
    user_management: adminOnly,
    facility: adminOnly,
    settings: ['view', 'edit'],
    audit_logs: ['view', 'export'],
    patient: ['view', 'create', 'edit', 'delete', 'print', 'export'],
    visit: ['view', 'print', 'export'],
    section_a: staffRead,
    ancillary_history: staffRead,
    section_b: staffRead,
    section_c: staffRead,
    section_d: staffRead,
    section_e: staffRead,
    annex_a: staffRead,
    annex_b: staffRead,
    annex_c: staffRead,
    report: ['view', 'export', 'print'],
  },
  doctor: {
    patient: ['view', 'print', 'export'],
    visit: ['view', 'create', 'edit', 'print', 'export'],
    section_a: staffRead,
    ancillary_history: ['view', 'edit', 'print', 'export'],
    section_b: staffRead,
    section_c: ['view', 'create', 'edit', 'print', 'export'],
    section_d: ['view', 'create', 'edit', 'endorse', 'print', 'export'],
    section_e: ['view', 'create', 'edit', 'endorse', 'print', 'export'],
    annex_a: ['view', 'edit', 'print', 'export'],
    annex_b: ['view'],
    annex_c: ['view'],
    report: ['view', 'export', 'print'],
  },
  healthcare_worker: {
    patient: ['view', 'create', 'edit', 'delete', 'print', 'export'],
    visit: ['view', 'create', 'edit'],
    section_a: ['view', 'create', 'edit', 'print', 'export'],
    ancillary_history: ['view', 'create', 'edit', 'print', 'export'],
    section_b: ['view', 'create', 'edit', 'print', 'export'],
    section_c: staffRead,
    section_d: staffRead,
    section_e: ['view', 'print', 'export'],
    annex_a: ['view', 'edit', 'print', 'export'],
    annex_b: ['view'],
    annex_c: ['view', 'edit', 'print', 'export'],
    report: ['view', 'print'],
  },
  lab_staff: {
    patient: ['view'],
    visit: ['view'],
    annex_b: ['view', 'create', 'edit'],
  },
  patient: {
    patient: ['view', 'edit'],
    visit: ['view'],
    section_b: ['view'],
    section_c: ['view'],
    section_d: ['view'],
    section_e: ['view'],
    ancillary_history: ['view', 'edit'],
    annex_a: ['view'],
    annex_b: ['view'],
    annex_c: ['view', 'edit'],
  },
};

const ownerOnlyResources = new Set<ResourceName>([
  'patient',
  'visit',
  'section_b',
  'section_c',
  'section_d',
  'section_e',
  'ancillary_history',
  'annex_a',
  'annex_b',
  'annex_c',
]);

export function can(
  user: PermissionPrincipal | null | undefined,
  action: PermissionAction,
  resource: PermissionResource,
): boolean {
  if (!user) return false;
  const name = typeof resource === 'string' ? resource : resource.name;
  if (!rolePermissions[user.role]?.[name]?.includes(action)) return false;

  if (user.role === 'patient' && ownerOnlyResources.has(name)) {
    return typeof resource !== 'string' &&
      typeof user.patientId === 'string' &&
      resource.ownerId === user.patientId;
  }

  return true;
}

export function hasResourceAccess(user: PermissionPrincipal | null | undefined, resource: ResourceName): boolean {
  return !!user && !!rolePermissions[user.role]?.[resource]?.length;
}

export function canAccessModule(
  user: PermissionPrincipal | null | undefined,
  module: string,
  action: string,
): boolean {
  if (!user) return false;
  const dashboardRolesAllowed = dashboardRoles[module];
  if (dashboardRolesAllowed) return action === 'view' && dashboardRolesAllowed.includes(user.role);

  const resource = moduleResources[module];
  if (!resource) return false;
  const normalizedAction: PermissionAction = action === 'view_own'
    ? 'view'
    : action === 'edit_own'
      ? 'edit'
      : action === 'sign'
        ? 'endorse'
        : action as PermissionAction;
  if (!['view', 'create', 'edit', 'delete', 'print', 'export', 'endorse', 'manage'].includes(normalizedAction)) {
    return false;
  }
  if (user.role === 'patient' && user.patientId) {
    return can(user, normalizedAction, { name: resource, ownerId: user.patientId });
  }
  return can(user, normalizedAction, resource);
}
