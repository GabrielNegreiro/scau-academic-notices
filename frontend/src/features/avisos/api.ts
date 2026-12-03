import { http } from '../../lib/http';
import type { AvisoDetalhe, AvisoInput, AvisoResumo, Categoria, ListFilters, Page, Setor } from '../../types/api';

export const noticeKeys = {
  all: ['avisos'] as const,
  list: (userId: string, filters: ListFilters) => ['avisos', 'lista', userId, filters] as const,
  own: (userId: string, page: number) => ['avisos', 'meu-setor', userId, page] as const,
  detail: (id: string) => ['avisos', 'detalhe', id] as const,
  categories: ['categorias'] as const,
  sectors: ['setores'] as const,
};

function queryString(filters: ListFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return params.toString();
}

export const noticesApi = {
  list: (filters: ListFilters, signal?: AbortSignal) =>
    http<Page<AvisoResumo>>(`/avisos?${queryString(filters)}`, { signal }),
  own: (page: number, signal?: AbortSignal) =>
    http<Page<AvisoResumo>>(`/avisos/meu-setor?page=${page}`, { signal }),
  detail: (id: string, signal?: AbortSignal) => http<AvisoDetalhe>(`/avisos/${encodeURIComponent(id)}`, { signal }),
  categories: (signal?: AbortSignal) => http<{ data: Categoria[] }>('/categorias', { signal }),
  sectors: (signal?: AbortSignal) => http<{ data: Setor[] }>('/setores', { signal }),
  create: (body: AvisoInput) => http<AvisoDetalhe>('/avisos', { method: 'POST', body }),
  edit: (id: string, body: Partial<AvisoInput>) =>
    http<AvisoDetalhe>(`/avisos/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  archive: (id: string) => http<void>(`/avisos/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
