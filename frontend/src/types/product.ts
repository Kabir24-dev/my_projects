import type { Category } from './category';
import type { User } from './user';

export interface StrapiImage {
  id: number;
  documentId?: string;
  url: string;
  name?: string;
  width?: number;
  height?: number;
}

export interface Product {
  id: number;
  documentId: string;
  title: string;
  description?: string;
  price: number;
  stock?: number;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  category?: Category | Category[] | null;
  image?: StrapiImage | StrapiImage[] | null;
  owner?: User | null;
}