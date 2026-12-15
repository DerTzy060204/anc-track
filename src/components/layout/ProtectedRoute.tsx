// Protected Route Component with RBAC

import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { ROUTES } from '../../constants';
import type { UserRole } from '../../types';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  requiredModule?: string;
  requiredAction?: string;
  fallbackPath?: string;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requiredModule,
  requiredAction = 'view',
  fallbackPath,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading, hasPermission } = useAuthStore();
  const location = useLocation();
  
  // Wait for auth initialization
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }
  
  // Redirect to login if not authenticated
  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }
  
  // Check role-based access
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={fallbackPath || ROUTES.DASHBOARD_PATIENT} replace />;
  }
  
  // Check module-based permission
  if (requiredModule && !hasPermission(requiredModule, requiredAction)) {
    return <Navigate to={fallbackPath || ROUTES.DASHBOARD_PATIENT} replace />;
  }
  
  return <>{children}</>;
}

// Role-specific route wrappers
export function AdminRoute({ children }: { children: ReactNode }) {
  return <ProtectedRoute allowedRoles={['admin']} children={children} />;
}

export function DoctorRoute({ children }: { children: ReactNode }) {
  return <ProtectedRoute allowedRoles={['admin', 'doctor']} children={children} />;
}

export function HealthcareWorkerRoute({ children }: { children: ReactNode }) {
  return <ProtectedRoute allowedRoles={['admin', 'doctor', 'healthcare_worker']} children={children} />;
}

export function LabStaffRoute({ children }: { children: ReactNode }) {
  return <ProtectedRoute allowedRoles={['admin', 'lab_staff']} children={children} />;
}

export function PatientRoute({ children }: { children: ReactNode }) {
  return <ProtectedRoute allowedRoles={['patient']} children={children} />;
}

export function ClinicalStaffRoute({ children }: { children: ReactNode }) {
  return <ProtectedRoute allowedRoles={['admin', 'doctor', 'healthcare_worker']} children={children} />;
}

// Module-specific route wrappers
export function ModuleRoute({ 
  children, 
  module, 
  action = 'view',
  fallbackPath 
}: { 
  children: ReactNode; 
  module: string; 
  action?: string;
  fallbackPath?: string;
}) {
  return <ProtectedRoute requiredModule={module} requiredAction={action} fallbackPath={fallbackPath} children={children} />;
}