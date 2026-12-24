import axios from 'axios';

// Local dev: Vite proxies /api -> http://localhost:5000
// Production (Vercel): set VITE_API_URL to your deployed backend origin, e.g. https://restro-backend.onrender.com
const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const baseURL = apiUrl.endsWith('/api') ? apiUrl : `${apiUrl}/api`;

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
