import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, setAuthToken } from '../api/client';

export type UserRole = 'administrator' | 'kitchen_manager' | 'store_operator';

export interface UserProfile {
  id: number;
  organization_id?: number;
  organization_name?: string;
  is_demo_organization?: boolean;
  email: string;
  name: string;
  role: UserRole;
  requested_role?: string;
  status: string;
  must_change_password: boolean;
  created_at: string;
  last_login_at?: string;
}

interface AuthResponse {
  access_token: string;
  token_type: string;
  role: string;
  user_name: string;
  email: string;
  status: string;
  must_change_password: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionExpiredNotice: string | null;
  clearSessionExpiredNotice: () => void;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<UserProfile>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string, confirmPassword?: string) => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  canAccess: (allowedRoles: (UserRole | string)[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeRole(r?: string): UserRole {
  if (!r) return 'store_operator';
  const lower = r.toLowerCase();
  if (lower === 'admin' || lower === 'administrator') return 'administrator';
  if (lower === 'kitchen_manager' || lower === 'manager') return 'kitchen_manager';
  return 'store_operator';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);

  // Clear legacy tokens or mock state from localStorage
  useEffect(() => {
    localStorage.removeItem('kitcheniq_token');
    localStorage.removeItem('kitcheniq_user');
  }, []);

  // Fetch current user from server /auth/me using httpOnly cookie or session token
  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const data = await apiFetch<UserProfile>('/auth/me');
      const normalized: UserProfile = {
        ...data,
        role: normalizeRole(data.role),
      };
      setUser(normalized);
      return normalized;
    } catch {
      setAuthToken(null);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initialize session on mount
  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  // Listen for global session expiry events from apiFetch (401s)
  useEffect(() => {
    const handleExpired = () => {
      setAuthToken(null);
      setUser(null);
      setSessionExpiredNotice('Your session expired. Please sign in again.');
    };
    window.addEventListener('kitcheniq:session_expired', handleExpired);
    return () => window.removeEventListener('kitcheniq:session_expired', handleExpired);
  }, []);

  const login = async (email: string, password: string, rememberMe: boolean = false): Promise<UserProfile> => {
    const res = await apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
        remember_me: rememberMe,
      }),
    });

    if (res.access_token) {
      setAuthToken(res.access_token);
    }

    const profile: UserProfile = {
      id: 0,
      email: res.email,
      name: res.user_name,
      role: normalizeRole(res.role),
      status: res.status || 'active',
      must_change_password: Boolean(res.must_change_password),
      created_at: new Date().toISOString(),
    };

    // Immediately update state so route guards recognize authenticated status
    setUser(profile);
    setSessionExpiredNotice(null);

    // Enrich with full /auth/me record (e.g. user id, server timestamps)
    try {
      const verified = await apiFetch<UserProfile>('/auth/me');
      const normalized: UserProfile = {
        ...verified,
        role: normalizeRole(verified.role),
      };
      setUser(normalized);
      return normalized;
    } catch {
      return profile;
    }
  };

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    } finally {
      setAuthToken(null);
      setUser(null);
      setSessionExpiredNotice(null);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string, confirmPassword?: string) => {
    await apiFetch('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      }),
    });
    if (user) {
      setUser({ ...user, must_change_password: false });
    }
  };

  const canAccess = (allowedRoles: (UserRole | string)[]): boolean => {
    if (!user) return false;
    const currentNorm = normalizeRole(user.role);
    return allowedRoles.some((r) => normalizeRole(r) === currentNorm);
  };

  const clearSessionExpiredNotice = () => setSessionExpiredNotice(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user ? normalizeRole(user.role) : null,
        isAuthenticated: !!user && user.status === 'active',
        isLoading,
        sessionExpiredNotice,
        clearSessionExpiredNotice,
        login,
        logout,
        changePassword,
        refreshProfile,
        canAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
