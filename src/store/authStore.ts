// Auth Store using Zustand

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User, UserRole, AuthState, LoginCredentials } from '../types';
import { userService } from '../services/api';

interface AuthStore extends AuthState {
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
  hasPermission: (module: string, action: string) => boolean;
  canAccessModule: (module: string) => boolean;
  isRole: (role: UserRole) => boolean;
  updateUser: (
    user: Partial<Pick<User, 'name' | 'email' | 'facilityId' | 'licenseNumber' | 'ptrNumber' | 'avatar'>>,
    passwordChange?: { currentPassword: string; newPassword: string }
  ) => Promise<void>;
}

const PERMISSION_MATRIX: Record<UserRole, Record<string, string[]>> = {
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
    ancillary_history: ['view', 'edit'],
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
    ancillary_history: ['view', 'create', 'edit'],
    visit_engine: ['view', 'create', 'edit'],
    section_b1_vitals: ['view', 'create', 'edit'],
    section_b2_anthropometrics: ['view', 'create', 'edit'],
    section_b3_warning_signs: ['view', 'create', 'edit'],
    section_b4_ros: ['view', 'create', 'edit'],
    section_c_abdominal: ['view'],
    section_c_pe: ['view'],
    section_d_diagnosis: ['view'],
    section_e_plans: ['view', 'sign'],
    annex_a_screening: ['view', 'edit'],
    annex_b_labs: ['view'],
    annex_c_birth_plan: ['view', 'edit'],
    dashboard_hcw: ['view'],
    dashboard_patient: ['view'],
  },
  lab_staff: {
    patient_registration: ['view'],
    section_a_ob_gyne: [],
    ancillary_history: [],
    visit_engine: ['view'],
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
    patient_registration: ['view', 'edit_own'],
    section_a_ob_gyne: [],
    ancillary_history: ['view_own', 'edit_own'],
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

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: true,

      initializeAuth: async () => {
        set({ isLoading: true });
        try {
          const currentUser = userService.getCurrentUser();
          if (currentUser) {
            set({
              user: currentUser,
              token: localStorage.getItem('anc_track_session') ? JSON.parse(localStorage.getItem('anc_track_session')!).token : null,
              isAuthenticated: true,
              isLoading: false,
            });
          } else {
            set({ isAuthenticated: false, isLoading: false });
          }
        } catch {
          set({ isAuthenticated: false, isLoading: false });
        }
      },

      login: async (credentials: LoginCredentials) => {
        set({ isLoading: true });
        try {
          const response = await userService.authenticate(credentials.email, credentials.password);
          if (response.success && response.data) {
            const user = response.data;
            set({
              user,
              token: localStorage.getItem('anc_track_session') ? JSON.parse(localStorage.getItem('anc_track_session')!).token : null,
              isAuthenticated: true,
              isLoading: false,
            });
            return { success: true };
          }
          set({ isLoading: false });
          return { success: false, error: response.error || 'Login failed' };
        } catch (error) {
          set({ isLoading: false });
          return { success: false, error: 'An error occurred during login' };
        }
      },

      logout: async () => {
        await userService.logout();
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
      },

      updateUser: async (userData, passwordChange) => {
        const currentUser = get().user;
        if (!currentUser) throw new Error('You must be signed in to update your profile');

        const response = await userService.updateProfile(currentUser.id, userData, passwordChange);
        if (!response.success || !response.data) {
          throw new Error(response.error || 'Failed to update profile');
        }

        set({ user: response.data });
      },

      hasPermission: (module: string, action: string) => {
        const user = get().user;
        if (!user) return false;
        
        const rolePermissions = PERMISSION_MATRIX[user.role];
        if (!rolePermissions) return false;
        
        const modulePermissions = rolePermissions[module];
        if (!modulePermissions) return false;
        
        return modulePermissions.includes(action);
      },

      canAccessModule: (module: string) => {
        const user = get().user;
        if (!user) return false;
        
        const rolePermissions = PERMISSION_MATRIX[user.role];
        if (!rolePermissions) return false;
        
        return Object.keys(rolePermissions).includes(module);
      },

      isRole: (role: UserRole) => {
        const user = get().user;
        return user?.role === role;
      },
    }),
    {
      name: 'anc-track-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Selector hooks for common permissions
export const usePermissions = () => {
  const { hasPermission, canAccessModule, isRole, user } = useAuthStore();
  return {
    hasPermission,
    canAccessModule,
    isRole,
    user,
    isAdmin: isRole('admin'),
    isDoctor: isRole('doctor'),
    isHealthcareWorker: isRole('healthcare_worker'),
    isLabStaff: isRole('lab_staff'),
    isPatient: isRole('patient'),
  };
};

// Hook for checking specific module access
export const useModuleAccess = (module: string) => {
  const { hasPermission, canAccessModule } = useAuthStore();
  return {
    canView: hasPermission(module, 'view'),
    canCreate: hasPermission(module, 'create'),
    canEdit: hasPermission(module, 'edit'),
    canDelete: hasPermission(module, 'delete'),
    canPrint: hasPermission(module, 'print'),
    canExport: hasPermission(module, 'export'),
    canEndorse: hasPermission(module, 'endorse'),
    canSign: hasPermission(module, 'sign'),
    hasAccess: canAccessModule(module),
  };
};