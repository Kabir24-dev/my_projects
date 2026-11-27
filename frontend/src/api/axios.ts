import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Before every request: attach the JWT if there is one
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jwt');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// After every response: a 401 means the token is bad, so log out
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const path = window.location.pathname;
    const onAuthPage = path === '/login' || path === '/register';
    if (error.response?.status === 401 && !onAuthPage) {
      localStorage.removeItem('jwt');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;