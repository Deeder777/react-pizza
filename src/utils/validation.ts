// Client-side validation. These rules mirror the server's zod schemas
// (server/src/schemas.js) so the user sees a problem before anything is
// sent. The server still checks everything again: client-side checks are
// for convenience only and can be bypassed by anyone.

export type Errors<T> = Partial<Record<keyof T, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;

export function checkEmail(value: string): string | undefined {
  if (!value.trim()) return 'Email is required';
  if (!EMAIL_RE.test(value.trim()) || value.length > 254) return 'Enter a valid email address';
}

export function checkName(value: string): string | undefined {
  if (!value.trim()) return 'Name is required';
  if (value.trim().length > 100) return 'Name must be at most 100 characters';
}

export function checkNewPassword(value: string): string | undefined {
  if (value.length < 8) return 'Password must be at least 8 characters';
  if (value.length > 72 || new TextEncoder().encode(value).length > 72) {
    return 'Password must be at most 72 bytes when encoded';
  }
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return 'Use at least one letter and one number';
  }
}

export function checkAddress(value: string): string | undefined {
  if (value.trim().length < 5) return 'Enter the full delivery address (at least 5 characters)';
  if (value.trim().length > 300) return 'Address must be at most 300 characters';
}

export function checkPhone(value: string): string | undefined {
  if (!PHONE_RE.test(value.trim())) return 'Enter a phone number like +998 90 123-45-67';
}

// True when an errors object has no messages in it.
export function isValid<T>(errors: Errors<T>): boolean {
  return Object.values(errors).every((message) => !message);
}

// Turns the server's 400 "details" list into { field: message }.
export function serverFieldErrors<T>(details: { field: string; message: string }[]): Errors<T> {
  const errors: Record<string, string> = {};
  for (const { field, message } of details) errors[field] ??= message;
  return errors as Errors<T>;
}
