// TanStack Query Configuration

import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes (formerly cacheTime)
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

// Query Keys Factory
export const queryKeys = {
  // Users
  users: {
    all: ['users'] as const,
    list: (params?: Record<string, unknown>) => ['users', 'list', params] as const,
    detail: (id: string) => ['users', 'detail', id] as const,
  },
  
  // Patients
  patients: {
    all: ['patients'] as const,
    list: (params?: Record<string, unknown>) => ['patients', 'list', params] as const,
    detail: (id: string) => ['patients', 'detail', id] as const,
    visits: (patientId: string) => ['patients', patientId, 'visits'] as const,
    labs: (patientId: string) => ['patients', patientId, 'labs'] as const,
    birthPlan: (patientId: string) => ['patients', patientId, 'birthPlan'] as const,
    screening: (patientId: string, visitNumber: number) => ['patients', patientId, 'screening', visitNumber] as const,
  },
  
  // Visits
  visits: {
    all: ['visits'] as const,
    detail: (id: string) => ['visits', 'detail', id] as const,
  },
  
  // Labs
  labs: {
    all: ['labs'] as const,
    byPatient: (patientId: string) => ['labs', 'patient', patientId] as const,
    byVisit: (patientId: string, visitNumber: number) => ['labs', 'patient', patientId, 'visit', visitNumber] as const,
  },
  
  // Screening Rules
  screening: {
    rules: ['screening', 'rules'] as const,
    suggestions: (patientId: string, visitNumber: number) => ['screening', 'suggestions', patientId, visitNumber] as const,
  },
  
  // Audit Logs
  audit: {
    all: ['audit'] as const,
    list: (params?: Record<string, unknown>) => ['audit', 'list', params] as const,
  },
  
  // Dashboard Stats
  dashboard: {
    stats: (role: string) => ['dashboard', 'stats', role] as const,
    alerts: (role: string) => ['dashboard', 'alerts', role] as const,
  },
} as const;