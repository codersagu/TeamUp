const RAW_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '') || '';
const API_BASE = RAW_BASE ? `${RAW_BASE}/api` : '/api';

export function getSocketBaseUrl(): string {
  return RAW_BASE || '/';
}

export function getStoredToken(): string | null {
  return localStorage.getItem('teamup_token');
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem('teamup_token', token);
  } else {
    localStorage.removeItem('teamup_token');
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as T;
}
