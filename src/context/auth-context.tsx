'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserProfile, UserRole } from '@/lib/types';

interface AuthContextType {
  user: UserProfile | null;
  role: UserRole;
  loginAsRole: (role: UserRole) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUpWithEmail: (email: string, password: string, fullName: string, role: UserRole) => Promise<{ success: boolean; error?: string }>;
  updateUserInState: (updated: Partial<UserProfile>) => void;
  logout: () => Promise<void>;
  isLoading: boolean;
  isSupabaseConnected: boolean;
}

const formatAuthError = (err: any): string => {
  if (!err) return 'Operation failed. Please check your network and try again.';
  if (typeof err === 'string') return err;
  if (err.message && typeof err.message === 'string') return err.message;
  return 'Authentication failed. Please check your credentials.';
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cachedUserStr = localStorage.getItem('prathibha_active_user');
        if (cachedUserStr) {
          const parsed = JSON.parse(cachedUserStr);
          if (parsed && parsed.role) return parsed;
        }
      } catch {}
    }
    return null;
  });

  const [role, setRole] = useState<UserRole>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cachedUserStr = localStorage.getItem('prathibha_active_user');
        if (cachedUserStr) {
          const parsed = JSON.parse(cachedUserStr);
          if (parsed && parsed.role) return parsed.role;
        }
        const cachedRole = localStorage.getItem('prathibha_active_role') as UserRole | null;
        if (cachedRole) return cachedRole;
        const path = window.location.pathname;
        if (path.includes('/teacher')) return 'teacher';
        if (path.includes('/manager')) return 'manager';
        if (path.includes('/parent')) return 'parent';
      } catch {}
    }
    return 'admin';
  });

  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const saveAuthSession = (userObj: UserProfile) => {
    setUser(userObj);
    setRole(userObj.role);
    try {
      localStorage.setItem('prathibha_active_user', JSON.stringify(userObj));
      localStorage.setItem('prathibha_active_role', userObj.role);
    } catch (e) {
      console.warn('Error writing auth session to localStorage:', e);
    }
  };

  useEffect(() => {
    // Check current active session via /api/auth/me
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          saveAuthSession(data.user);
        }
      })
      .catch((err) => {
        console.warn('Session check notice:', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const updateUserInState = (updated: Partial<UserProfile>) => {
    setUser((prev) => {
      const next = prev ? { ...prev, ...updated } : (updated as UserProfile);
      if (next) {
        saveAuthSession(next as UserProfile);
      }
      return next;
    });
  };

  const signInWithEmail = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setIsLoading(false);
        return {
          success: false,
          error: data.error || 'Invalid credentials or account non-existent.',
        };
      }

      const userObj: UserProfile = data.user;
      saveAuthSession(userObj);
      setIsLoading(false);

      router.push(`/dashboard/${userObj.role}`);
      return { success: true };
    } catch (err: any) {
      setIsLoading(false);
      return { success: false, error: formatAuthError(err) };
    }
  };

  const signUpWithEmail = async (email: string, password: string, fullName: string, selectedRole: UserRole) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, fullName, role: selectedRole }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setIsLoading(false);
        return {
          success: false,
          error: data.error || 'Registration failed. Please try again.',
        };
      }

      const userObj: UserProfile = data.user;
      saveAuthSession(userObj);
      setIsLoading(false);

      router.push(`/dashboard/${selectedRole}`);
      return { success: true };
    } catch (err: any) {
      setIsLoading(false);
      return { success: false, error: formatAuthError(err) };
    }
  };

  const loginAsRole = async (newRole: UserRole) => {
    const roleEmailMap: Record<UserRole, string> = {
      admin: 'admin@prathibha.lk',
      manager: 'manager@prathibha.lk',
      teacher: 'teacher@prathibha.lk',
      parent: 'parent@prathibha.lk',
    };
    const email = roleEmailMap[newRole];

    try {
      localStorage.setItem('prathibha_active_role', newRole);
    } catch {}

    const result = await signInWithEmail(email, 'Password123!');
    if (result.success) {
      router.push(`/dashboard/${newRole}`);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    setUser(null);
    try {
      localStorage.removeItem('prathibha_active_user');
      localStorage.removeItem('prathibha_active_role');
    } catch {}
    setIsLoading(false);
    router.push('/login');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loginAsRole,
        signInWithEmail,
        signUpWithEmail,
        updateUserInState,
        logout,
        isLoading,
        isSupabaseConnected: true, // Native PostgreSQL connection active
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
