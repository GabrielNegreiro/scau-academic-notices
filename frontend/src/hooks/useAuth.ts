import { useContext } from 'react';
import { AuthContext } from '../contexts/auth-state';
import type { AuthState } from '../contexts/auth-state';

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider não disponível');
  return context;
}
