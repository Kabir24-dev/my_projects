import api from './axios';
import type { Product } from '../types/product';
import type { StrapiListResponse, StrapiSingleResponse } from '../types/api';

export interface ProductPayload {
  title: string;
  description?: string;
  price: number;
  stock?: number;
  category?: string | null; // category documentId
  image?: number | null;    // uploaded file id (null removes the image)
}

export const getProducts = async (page = 1, pageSize = 9, search = '') => {
  const res = await api.get<StrapiListResponse<Product>>('/products', {
    params: {
      sort: 'createdAt:desc',
      'pagination[page]': page,
      'pagination[pageSize]': pageSize,
      ...(search ? { 'filters[title][$containsi]': search } : {}),
    },
  });
  return res.data;
};

export const getProduct = async (documentId: string) => {
  const res = await api.get<StrapiSingleResponse<Product>>(`/products/${documentId}`);
  return res.data.data;
};

export const createProduct = async (data: ProductPayload) => {
  const res = await api.post<StrapiSingleResponse<Product>>('/products', { data });
  return res.data.data;
};

export const updateProduct = async (documentId: string, data: ProductPayload) => {
  const res = await api.put<StrapiSingleResponse<Product>>(`/products/${documentId}`, {
    data,
  });
  return res.data.data;
};

export const deleteProduct = async (documentId: string) => {
  await api.delete(`/products/${documentId}`);
};