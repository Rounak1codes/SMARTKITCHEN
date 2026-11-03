import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../api/client';

export type UserRole = 'admin' | 'kitchen_manager' | 'store_staff';

export interface UserProfile {
  email: string;
  name: string;
  role: UserRole;
}

interface AuthResponse {
  access_token: string;
  token_type: string;
  role: UserRole;
  user_name: string;
  email: string;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  role: UserRole;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  switchDemoRole: (role: 'admin' | 'manager' | 'staff') => Promise<void>;
  canAccess: (allowedRoles: UserRole[]) => boolean;
}

const DEFAULT_USER: UserProfile = {
  email: 'manager@kitcheniq.edu',
  name: 'Priyanshu Shekhar (Kitchen Manager)',
  role: 'kitchen_manager',
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('kitcheniq_token'));
  const [user, setUser] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('kitcheniq_user');
    return saved ? JSON.parse(saved) : DEFAULT_USER;
  });

  // Automatically acquire an active demo token on initial load if none exists
  useEffect(() => {
    if (!token) {
      switchDemoRole('manager');
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const profile: UserProfile = {
      email: res.email,
      name: res.user_name,
      role: res.role,
    };
    setToken(res.access_token);
    setUser(profile);
    localStorage.setItem('kitcheniq_token', res.access_token);
    localStorage.setItem('kitcheniq_user', JSON.stringify(profile));
  };

  const logout = () => {
    setToken(null);
    localStorage.removeItem('kitcheniq_token');
    localStorage.removeItem('kitcheniq_user');
  };

  const switchDemoRole = async (demoRole: 'admin' | 'manager' | 'staff') => {
    try {
      const res = await apiFetch<AuthResponse>(`/auth/demo/${demoRole}`);
      const profile: UserProfile = {
        email: res.email,
        name: res.user_name,
        role: res.role,
      };

      setToken(res.access_token);
      setUser(profile);
      localStorage.setItem('kitcheniq_token', res.access_token);
      localStorage.setItem('kitcheniq_user', JSON.stringify(profile));
    } catch (e) {
      console.error('Failed to switch demo role:', e);
    }
  };

  const canAccess = (allowedRoles: UserRole[]) => {
    if (!user) return true;
    return allowedRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role || 'kitchen_manager',
        isAuthenticated: true,
        login,
        logout,
        switchDemoRole,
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
