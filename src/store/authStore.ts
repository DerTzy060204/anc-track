import { create } from 'zustand';
import { canAccessModule } from '../../shared/permissions';
import type { User, UserRole, AuthState, LoginCredentials } from '../types';
import { authApi } from '../services/serverApi';
import { ApiError, setAccessToken } from '../services/serverApi';

interface AuthStore extends AuthState {
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
  hasPermission: (module: string, action: string) => boolean;
  canAccessModule: (module: string) => boolean;
  isRole: (role: UserRole) => boolean;
  updateUser: (
    user: Partial<Pick<User, 'name' | 'email' | 'licenseNumber' | 'ptrNumber' | 'avatar'>>,
    passwordChange?: { currentPassword: string; newPassword: string }
  ) => Promise<void>;
  changePassword: (currentPassword: string | undefined, newPassword: string) => Promise<void>;
}

const accessActions = ['view', 'create', 'edit', 'delete', 'print', 'export', 'endorse', 'manage'];

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  initializeAuth: async () => {
    set({ isLoading: true });
    try {
      const session = await authApi.refresh();
      set({
        user: session.user,
        token: session.accessToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      setAccessToken(null);
      if (!(error instanceof ApiError && error.status === 401)) {
        console.error('Unable to restore the authenticated session.', error);
      }
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  },

  login: async (credentials) => {
    set({ isLoading: true });
    try {
      const session = await authApi.login(credentials.email, credentials.password);
      set({
        user: session.user,
        token: session.accessToken,
        isAuthenticated: true,
        isLoading: false,
      });
      return { success: true };
    } catch (error) {
      set({ isLoading: false });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Login failed.',
      };
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  },

  updateUser: async (userData, passwordChange) => {
    const user = get().user;
    if (!user) throw new Error('You must be signed in to update your profile.');
    const updatedUser = await authApi.updateProfile({
      ...userData,
      ...(passwordChange ? {
        currentPassword: passwordChange.currentPassword,
        newPassword: passwordChange.newPassword,
      } : {}),
    });
    set({ user: updatedUser });
  },

  changePassword: async (currentPassword, newPassword) => {
    const updatedUser = await authApi.changePassword(currentPassword, newPassword);
    set({ user: updatedUser });
  },

  hasPermission: (module, action) => canAccessModule(get().user, module, action),

  canAccessModule: (module) => accessActions.some((action) => canAccessModule(get().user, module, action)),

  isRole: (role) => get().user?.role === role,
}));

export const usePermissions = () => {
  const { hasPermission, canAccessModule: canAccess, isRole, user } = useAuthStore();
  return {
    hasPermission,
    canAccessModule: canAccess,
    isRole,
    user,
    isAdmin: isRole('admin'),
    isDoctor: isRole('doctor'),
    isHealthcareWorker: isRole('healthcare_worker'),
    isLabStaff: isRole('lab_staff'),
    isPatient: isRole('patient'),
  };
};

export const useModuleAccess = (module: string) => {
  const { hasPermission, canAccessModule: canAccess } = useAuthStore();
  return {
    canView: hasPermission(module, 'view'),
    canCreate: hasPermission(module, 'create'),
    canEdit: hasPermission(module, 'edit'),
    canDelete: hasPermission(module, 'delete'),
    canPrint: hasPermission(module, 'print'),
    canExport: hasPermission(module, 'export'),
    canEndorse: hasPermission(module, 'endorse'),
    canSign: hasPermission(module, 'sign'),
    hasAccess: canAccess(module),
  };
};
