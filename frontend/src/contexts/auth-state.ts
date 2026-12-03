import { createContext } from 'react';
import type { Usuario } from '../types/api';

export interface AuthState {
  user: Usuario | null;
  ready: boolean;
  message: string | null;
  login(email: string, senha: string): Promise<Usuario>;
  logout(): void;
  dismissMessage(): void;
}

export const AuthContext = createContext<AuthState | null>(null);
