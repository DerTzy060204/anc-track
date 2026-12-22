import type { User, UserRole } from '../types';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

let accessToken: string | null = null;
let refreshInProgress: Promise<AuthResponse> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  shouldRefresh = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);

  const response = await fetch(`/api${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  const isAuthEndpoint = ['/auth/login', '/auth/refresh', '/auth/logout'].includes(path);
  if (response.status === 401 && shouldRefresh && !isAuthEndpoint) {
    try {
      await refreshSession();
      return request<T>(path, init, false);
    } catch (error) {
      setAccessToken(null);
      throw error;
    }
  }

  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null) as { error?: string; code?: string } | null;
  if (!response.ok) {
    throw new ApiError(payload?.error || 'The request could not be completed.', response.status, payload?.code);
  }
  return payload as T;
}

export async function refreshSession(): Promise<AuthResponse> {
  if (!refreshInProgress) {
    refreshInProgress = request<AuthResponse>('/auth/refresh', { method: 'POST' }, false)
      .then((result) => {
        setAccessToken(result.accessToken);
        return result;
      })
      .finally(() => {
        refreshInProgress = null;
      });
  }
  return refreshInProgress;
}

export const authApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const result = await request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, false);
    setAccessToken(result.accessToken);
    return result;
  },

  refresh: refreshSession,

  async logout(): Promise<void> {
    try {
      await request<void>('/auth/logout', { method: 'POST' }, false);
    } finally {
      setAccessToken(null);
    }
  },

  async changePassword(currentPassword: string | undefined, newPassword: string): Promise<User> {
    const result = await request<{ success: true; user: User }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    return result.user;
  },

  async updateProfile(data: {
    name?: string;
    email?: string;
    licenseNumber?: string | null;
    ptrNumber?: string | null;
    avatar?: string | null;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<User> {
    const result = await request<{ user: User }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return result.user;
  },

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    return request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }, false);
  },

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    return request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    }, false);
  },
};

export interface UserListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: UserRole;
  active?: boolean;
}

export const serverApi = {
  request,
};
