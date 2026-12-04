import { store } from '../store/store';
import { logout } from '../store/slices/authSlice';

// Where the API lives. Empty means "same origin as this page": in
// development Vite forwards /api to the Express server (vite.config.ts),
// and in production Express serves this app itself. Set VITE_API_URL only
// if the frontend is hosted on a different domain from the API.
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export type FieldError = { field: string; message: string };

// Thrown for every failed request, so pages can show error.message and,
// for validation errors (400), highlight the fields listed in details.
export class ApiError extends Error {
  status: number;
  details: FieldError[];

  constructor(status: number, message: string, details: FieldError[] = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
};

// The one function that talks to the server. It adds the JSON headers and
// the JWT (HTTP is stateless, so the token goes with every request), and
// turns any non-2xx answer into an ApiError.
export async function apiRequest<T>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  const token = store.getState().auth.token;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(API_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch() only rejects when the network itself fails.
    throw new ApiError(0, 'Cannot reach the server. Check your internet connection.');
  }

  // Our token was refused (expired, or the account is gone): log out so the
  // UI stops pretending we are signed in.
  if (response.status === 401 && token) {
    store.dispatch(logout());
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 429) {
      throw new ApiError(429, 'Too many requests. Please wait a few minutes and try again.');
    }
    throw new ApiError(response.status, data?.error ?? `Request failed (${response.status})`, data?.details ?? []);
  }
  return data as T;
}
