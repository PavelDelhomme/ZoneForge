'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type AuthState = {
  token: string | null;
  environmentId: string | null;
  setToken: (t: string | null) => void;
  setEnvironmentId: (id: string | null) => void;
  headers: Record<string, string>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [environmentId, setEnvironmentIdState] = useState<string | null>(null);

  useEffect(() => {
    setTokenState(localStorage.getItem('zf_token'));
    setEnvironmentIdState(localStorage.getItem('zf_environment_id'));
  }, []);

  const value = useMemo<AuthState>(() => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return {
      token,
      environmentId,
      setToken: (t) => {
        setTokenState(t);
        if (t) localStorage.setItem('zf_token', t);
        else localStorage.removeItem('zf_token');
      },
      setEnvironmentId: (id) => {
        setEnvironmentIdState(id);
        if (id) localStorage.setItem('zf_environment_id', id);
        else localStorage.removeItem('zf_environment_id');
      },
      headers,
    };
  }, [token, environmentId]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
