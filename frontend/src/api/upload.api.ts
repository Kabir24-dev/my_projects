import api from './axios';
import type { StrapiImage } from '../types/product';

export const uploadImage = async (file: File): Promise<StrapiImage> => {
  const form = new FormData();
  form.append('files', file);
  // Don't set Content-Type by hand: the browser adds the multipart boundary
  const res = await api.post<StrapiImage[]>('/upload', form);
  return res.data[0];
};

// Strapi returns paths like /uploads/photo.jpg
export const mediaUrl = (path?: string | null) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  // In development, Vite forwards /uploads to Strapi (same origin, no blocking)
  if (import.meta.env.DEV) return path;
  const origin = (import.meta.env.VITE_API_URL as string).replace(/\/api\/?$/, '');
  return origin + path;
};

// Strapi may return a relation or media field as an object or as an array
export function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}