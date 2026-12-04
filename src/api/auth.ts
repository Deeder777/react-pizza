import type { AuthResponse, User } from '../types/user';
import { apiRequest } from './client';

export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', { method: 'POST', body: { email, password } });
}

export function register(name: string, email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: { name, email, password },
  });
}

export async function fetchMe(): Promise<User> {
  return (await apiRequest<{ user: User }>('/api/auth/me')).user;
}

export async function updateMe(name: string): Promise<User> {
  return (await apiRequest<{ user: User }>('/api/auth/me', { method: 'PATCH', body: { name } })).user;
}
