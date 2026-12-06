import { api, ApiError } from './api';

export interface User {
  id: string;
  email: string;
}

interface UserResponse {
  user: User;
}

/** The signed-in user, or null if nobody is signed in. */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const { user } = await api<UserResponse>('/auth/me');
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function logIn(email: string, password: string): Promise<User> {
  const { user } = await api<UserResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  return user;
}

export async function register(email: string, password: string): Promise<User> {
  const { user } = await api<UserResponse>('/auth/register', {
    method: 'POST',
    body: { email, password },
  });
  return user;
}

export async function logOut(): Promise<void> {
  await api<void>('/auth/logout', { method: 'POST' });
}