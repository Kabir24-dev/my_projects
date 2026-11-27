import api from './axios';
import type { AuthResponse } from '../types/api';
import type { User } from '../types/user';

export const loginRequest = async (identifier: string, password: string) => {
  const res = await api.post<AuthResponse>('/auth/local', { identifier, password });
  return res.data;
};

export const registerRequest = async (
  username: string,
  email: string,
  password: string
) => {
  const res = await api.post<AuthResponse>('/auth/local/register', {
    username,
    email,
    password,
  });
  return res.data;
};

export const getMe = async () => {
  const res = await api.get<User>('/users/me');
  return res.data;
};