// Main App Component with Routing

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from './components/ui/toaster';
import { queryClient } from './lib/queryClient';
import { Layout, AuthLayout } from './components/layout/Layout';
import { ProtectedRoute, AdminRoute, DoctorRoute, HealthcareWorkerRoute, LabStaffRoute, PatientRoute } from './components/layout/ProtectedRoute';
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { ChangePasswordPage } from './pages/auth/ChangePasswordPage';
import { AdminDashboard } from './pages/dashboard/AdminDashboard';
import { DoctorDashboard } from './pages/dashboard/DoctorDashboard';
import { HealthcareWorkerDashboard } from './pages/dashboard/HealthcareWorkerDashboard';
import { LabStaffDashboard } from './pages/dashboard/LabStaffDashboard';
import { PatientDashboard } from './pages/dashboard/PatientDashboard';
import { PatientsListPage } from './pages/patients/PatientsListPage';
import { PatientDetailPage } from './pages/patients/PatientDetailPage';
import { PatientRegistrationPage } from './pages/patients/PatientRegistrationPage';
import { PatientRegistrationAncillaryPrintPage } from './pages/patients/PatientRegistrationAncillaryPrintPage';
import { VisitDetailPage } from './pages/visits/VisitDetailPage';
import { VisitWizardPage } from './pages/visits/VisitWizardPage';
import { NewVisitPage } from './pages/visits/NewVisitPage';
import { PatientSectionsBPage } from './pages/visits/PatientSectionsBPage';
import { PatientSectionsCPage } from './pages/visits/PatientSectionsCPage';
import { PatientReviewOfSystemsPage } from './pages/visits/PatientReviewOfSystemsPage';
import { PatientSectionsDEPage } from './pages/visits/PatientSectionsDEPage';
import { SectionAPage } from './pages/visits/SectionAPage';
import { PatientSectionAPrintPage } from './pages/visits/PatientSectionAPrintPage';
import { AncillaryHistoryPage } from './pages/visits/AncillaryHistoryPage';
import { BirthPlanPage } from './pages/visits/BirthPlanPage';
import { AnnexAPage } from './pages/visits/AnnexAPage';
import { AnnexBPage } from './pages/visits/AnnexBPage';
import { AnnexCPage } from './pages/visits/AnnexCPage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { UserManagementPage } from './pages/settings/UserManagementPage';
import { AuditLogsPage } from './pages/settings/AuditLogsPage';
import { ScreeningRulesPage } from './pages/settings/ScreeningRulesPage';
import { ProfilePage } from './pages/settings/ProfilePage';
import { useAuthStore } from './store/authStore';
import { useEffect } from 'react';
import { NotFoundPage } from './pages/error/NotFoundPage';
import { SessionIdleGuard } from './components/layout/SessionIdleGuard';

function AppRoutes() {
  const { initializeAuth } = useAuthStore();
  
  useEffect(() => {
    try {
      ['anc_track_users', 'anc_track_current_user', 'anc_track_session', 'anc-track-auth']
        .forEach((key) => localStorage.removeItem(key));
    } catch (error) {
      console.error('Unable to clear an obsolete browser authentication store.', error);
    } finally {
      void initializeAuth();
    }
  }, [initializeAuth]);
  
  return (
    <Routes>
      {/* Auth Routes */}
      <Route path="/login" element={<AuthLayout><LoginPage /></AuthLayout>} />
      <Route path="/forgot-password" element={<AuthLayout><ForgotPasswordPage /></AuthLayout>} />
      <Route path="/reset-password" element={<AuthLayout><ResetPasswordPage /></AuthLayout>} />
      <Route path="/change-password" element={<ProtectedRoute><ChangePasswordPage /></ProtectedRoute>} />
      
      {/* Protected Routes with Layout */}
      <Route element={<Layout />}>
        {/* Dashboards */}
        <Route path="/dashboard/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/dashboard/doctor" element={<DoctorRoute><DoctorDashboard /></DoctorRoute>} />
        <Route path="/dashboard/hcw" element={<HealthcareWorkerRoute><HealthcareWorkerDashboard /></HealthcareWorkerRoute>} />
        <Route path="/dashboard/lab" element={<LabStaffRoute><LabStaffDashboard /></LabStaffRoute>} />
        <Route path="/dashboard/patient" element={<PatientRoute><PatientDashboard /></PatientRoute>} />
        
        {/* Patients */}
        <Route path="/patients" element={<HealthcareWorkerRoute><PatientsListPage /></HealthcareWorkerRoute>} />
        <Route path="/patients/new" element={<HealthcareWorkerRoute><PatientRegistrationPage /></HealthcareWorkerRoute>} />
        
        {/* Patient sub-routes (must come before /patients/:id to avoid greedy matching) */}
        <Route path="/patients/:patientId/registration-ancillary/print" element={<HealthcareWorkerRoute><PatientRegistrationAncillaryPrintPage /></HealthcareWorkerRoute>} />
        
        {/* Visits */}
        <Route path="/patients/:patientId/visits/new" element={<HealthcareWorkerRoute><NewVisitPage /></HealthcareWorkerRoute>} />
        <Route path="/patients/:patientId/visits/:visitId" element={<ProtectedRoute requiredModule="visit_engine" requiredAction="view"><VisitDetailPage /></ProtectedRoute>} />
        <Route path="/patients/:patientId/visits/:visitId/edit" element={<HealthcareWorkerRoute><VisitDetailPage /></HealthcareWorkerRoute>} />
        <Route path="/patients/:patientId/visits/:visitId/wizard" element={<HealthcareWorkerRoute><VisitWizardPage /></HealthcareWorkerRoute>} />
        
        {/* Sections */}
        <Route path="/patients/:patientId/sections-b" element={<HealthcareWorkerRoute><PatientSectionsBPage /></HealthcareWorkerRoute>} />
        <Route path="/patients/:patientId/sections-c" element={<HealthcareWorkerRoute><PatientSectionsCPage /></HealthcareWorkerRoute>} />
        <Route path="/patients/:patientId/review-of-systems" element={<HealthcareWorkerRoute><PatientReviewOfSystemsPage /></HealthcareWorkerRoute>} />
        <Route path="/patients/:patientId/sections-d-e" element={<HealthcareWorkerRoute><PatientSectionsDEPage /></HealthcareWorkerRoute>} />
        <Route path="/patients/:patientId/section-a" element={<HealthcareWorkerRoute><SectionAPage /></HealthcareWorkerRoute>} />
        <Route path="/patients/:patientId/section-a/print" element={<HealthcareWorkerRoute><PatientSectionAPrintPage /></HealthcareWorkerRoute>} />
        <Route path="/patients/:patientId/ancillary-history" element={<ProtectedRoute requiredModule="ancillary_history" requiredAction="view"><AncillaryHistoryPage /></ProtectedRoute>} />
        <Route path="/patients/:patientId/birth-plan" element={<ProtectedRoute requiredModule="annex_c_birth_plan" requiredAction="view"><BirthPlanPage /></ProtectedRoute>} />
        
        {/* Annexes */}
        <Route path="/patients/:patientId/annex-a" element={<ProtectedRoute requiredModule="annex_a_screening" requiredAction="view"><AnnexAPage /></ProtectedRoute>} />
        <Route path="/patients/:patientId/annex-b" element={<ProtectedRoute requiredModule="annex_b_labs" requiredAction="view"><AnnexBPage /></ProtectedRoute>} />
        <Route path="/patients/:patientId/annex-c" element={<ProtectedRoute requiredModule="annex_c_birth_plan" requiredAction="view"><AnnexCPage /></ProtectedRoute>} />
        
        {/* Patient detail and edit (must come last among patient routes) */}
        <Route path="/patients/:id" element={<ProtectedRoute requiredModule="patient_registration" requiredAction="view"><PatientDetailPage /></ProtectedRoute>} />
        <Route path="/patients/:id/edit" element={<HealthcareWorkerRoute><PatientRegistrationPage /></HealthcareWorkerRoute>} />
        
        {/* Settings */}
        <Route path="/settings" element={<AdminRoute><SettingsPage /></AdminRoute>} />
        <Route path="/settings/users" element={<AdminRoute><UserManagementPage /></AdminRoute>} />
        <Route path="/settings/audit-logs" element={<AdminRoute><AuditLogsPage /></AdminRoute>} />
        <Route path="/settings/screening-rules" element={<AdminRoute><ScreeningRulesPage /></AdminRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      </Route>
      
      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Navigate to="/dashboard/hcw" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
        <SessionIdleGuard />
        <Toaster />
      </BrowserRouter>
    </QueryClientProvider>
  );
}