const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const tokenKey = 'scau_access_token';
let accessToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export interface ApiIssue { field: string; message: string }

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  fieldIssues(): ApiIssue[] {
    if (Array.isArray(this.details)) return this.details.filter((item): item is ApiIssue =>
        typeof item === 'object' && item !== null && typeof item.field === 'string' && typeof item.message === 'string')
    if (this.details && typeof this.details === 'object' && 'field' in this.details
      && typeof this.details.field === 'string') return [{ field: this.details.field, message: this.message }];
    return [];
  }
}

export function restoreToken(): string | null {
  accessToken = sessionStorage.getItem(tokenKey);
  return accessToken;
}

export function setToken(token: string | null) {
  accessToken = token;
  if (token) sessionStorage.setItem(tokenKey, token);
  else sessionStorage.removeItem(tokenKey);
}

export function subscribeUnauthorized(handler: (() => void) | null) {
  onUnauthorized = handler;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  authenticated?: boolean;
}

export async function http<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, authenticated = true, ...init } = options;
  const headers = new Headers(init.headers);
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  if (authenticated && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar à API. Verifique sua conexão e tente novamente.');
  }

  if (response.status === 204) return undefined as T;
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const envelope = payload && typeof payload === 'object' && 'error' in payload
      ? (payload as { error?: { code?: string; message?: string; details?: unknown } }).error
      : undefined;
    if (response.status === 401 && authenticated) onUnauthorized?.();
    throw new ApiError(response.status, envelope?.code || 'HTTP_ERROR',
      envelope?.message || 'Não foi possível concluir a operação.', envelope?.details);
  }
  if (payload === null) throw new ApiError(response.status, 'INVALID_RESPONSE', 'A API retornou uma resposta inválida.');
  return payload as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Ocorreu um erro inesperado. Tente novamente.';
}
