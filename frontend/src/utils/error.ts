import axios from 'axios';

export const getErrorMessage = (err: unknown, fallback = 'Something went wrong.'): string => {
  if (axios.isAxiosError(err)) {
    if (err.response?.status === 403) {
      return 'Permission denied. Check the Authenticated role permissions in Strapi.';
    }
    const msg = err.response?.data?.error?.message;
    if (typeof msg === 'string') return msg;
  }
  return fallback;
};