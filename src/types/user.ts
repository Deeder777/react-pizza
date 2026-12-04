export type Role = 'customer' | 'admin';

export type User = {
  id: number;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
};

// What POST /api/auth/login and /register return.
export type AuthResponse = {
  user: User;
  token: string;
};
