import api from './axios';
import type { Category } from '../types/category';
import type { StrapiListResponse } from '../types/api';

export const getCategories = async () => {
  const res = await api.get<StrapiListResponse<Category>>('/categories', {
    params: { sort: 'name:asc', 'pagination[pageSize]': 100 },
  });
  return res.data.data;
};