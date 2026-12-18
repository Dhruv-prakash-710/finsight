import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { REFRESH_STORAGE_KEY, TOKEN_STORAGE_KEY } from '@/api/client';
import { authApi } from '@/api/endpoints';
import type { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_STORAGE_KEY);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
    const handleExpired = () => {
      setUser(null);
    };
    window.addEventListener('finsight:auth-expired', handleExpired);
    return () => window.removeEventListener('finsight:auth-expired', handleExpired);
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const data = await authApi.login({ email, password });
    localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
    localStorage.setItem(REFRESH_STORAGE_KEY, data.refreshToken);
    setUser(data.user);
  };

  const register = async (payload: {
    email: string;
    password: string;
    fullName: string;
    currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  }) => {
    const data = await authApi.register(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
    localStorage.setItem(REFRESH_STORAGE_KEY, data.refreshToken);
    setUser(data.user);
  };

  const logout = async () => {
    try {
      const refresh = localStorage.getItem(REFRESH_STORAGE_KEY);
      await authApi.logout(refresh);
    } catch {
      // Clear local session regardless
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_STORAGE_KEY);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
