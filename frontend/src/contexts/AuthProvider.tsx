import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { http, restoreToken, setToken, subscribeUnauthorized } from '../lib/http';
import type { LoginResponse, Usuario } from '../types/api';
import { AuthContext } from './auth-state';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<Usuario | null>(null);
  const [ready, setReady] = useState(() => !sessionStorage.getItem('scau_access_token'));
  const [message, setMessage] = useState<string | null>(null);

  const clearSession = useCallback((expired = false) => {
    setToken(null);
    setUser(null);
    queryClient.clear();
    setMessage(expired ? 'Sua sessão expirou ou se tornou inválida. Entre novamente.' : null);
  }, [queryClient]);

  useEffect(() => {
    let active = true;
    subscribeUnauthorized(() => clearSession(true));
    const saved = restoreToken();
    if (!saved) return () => { active = false; subscribeUnauthorized(null); };
    http<Usuario>('/auth/me').then((identity) => {
      if (active) setUser(identity);
    }).catch(() => {
      if (active) clearSession(true);
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; subscribeUnauthorized(null); };
  }, [clearSession]);

  const login = useCallback(async (email: string, senha: string) => {
    const response = await http<LoginResponse>('/auth/login', {
      method: 'POST', body: { email, senha }, authenticated: false,
    });
    queryClient.clear();
    setToken(response.accessToken);
    setUser(response.usuario);
    setMessage(null);
    return response.usuario;
  }, [queryClient]);

  const logout = useCallback(() => clearSession(false), [clearSession]);
  const value = useMemo(() => ({ user, ready, message, login, logout,
    dismissMessage: () => setMessage(null) }), [user, ready, message, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
