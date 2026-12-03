import { http } from '../../lib/http';
import type { Page, Perfil, Usuario } from '../../types/api';

export interface AdminSector {
  id: string; nome: string; sigla: string; ativo: boolean; criadoEm: string;
  totalResponsaveis: number; totalAvisos: number;
}
export interface AdminUser extends Usuario {
  ativo: boolean; deveAlterarSenha: boolean; criadoEm: string;
  setor: { id: string; nome: string; sigla: string; ativo: boolean } | null;
}
export interface DashboardCounts {
  alunos: number; responsaveis: number; setoresAtivos: number; setoresInativos: number; avisosPublicados: number;
}
export interface UserFilters { page?: number; q?: string; perfil?: Perfil | ''; ativo?: '' | 'true' | 'false' }
export const adminKeys = {
  all: ['admin'] as const,
  dashboard: ['admin', 'dashboard'] as const,
  sectors: (page: number, ativo?: string) => ['admin', 'sectors', page, ativo] as const,
  sector: (id: string) => ['admin', 'sector', id] as const,
  users: (filters: UserFilters) => ['admin', 'users', filters] as const,
};
function params(values: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => { if (value !== undefined && value !== '') search.set(key, String(value)); });
  return search.toString();
}
export const adminApi = {
  dashboard: (signal?: AbortSignal) => http<DashboardCounts>('/admin/dashboard', { signal }),
  sectors: (page = 1, ativo?: string, signal?: AbortSignal) =>
    http<Page<AdminSector>>(`/admin/setores?${params({ page, ativo })}`, { signal }),
  sectorOptions: (signal?: AbortSignal) => http<{ id: string; nome: string; sigla: string }[]>('/admin/setores/options', { signal }),
  sector: (id: string, signal?: AbortSignal) => http<AdminSector>(`/admin/setores/${id}`, { signal }),
  createSector: (input: { nome: string; sigla: string }) => http<AdminSector>('/admin/setores', { method: 'POST', body: input }),
  updateSector: (id: string, input: { nome: string; sigla: string }) => http<AdminSector>(`/admin/setores/${id}`, { method: 'PATCH', body: input }),
  sectorStatus: (id: string, ativo: boolean) => http<AdminSector>(`/admin/setores/${id}/status`, { method: 'PATCH', body: { ativo } }),
  createResponsible: (input: { nome: string; email: string; setorId: string; senhaTemporaria: string }) =>
    http<AdminUser>('/admin/responsaveis', { method: 'POST', body: input }),
  users: (filters: UserFilters, signal?: AbortSignal) => http<Page<AdminUser>>(`/admin/usuarios?${params(filters as Record<string, string | number | undefined>)}`, { signal }),
  userStatus: (id: string, ativo: boolean) => http<AdminUser>(`/admin/usuarios/${id}/status`, { method: 'PATCH', body: { ativo } }),
  resetPassword: (id: string, senhaTemporaria: string) => http<void>(`/admin/responsaveis/${id}/reset-password`, { method: 'POST', body: { senhaTemporaria } }),
};
