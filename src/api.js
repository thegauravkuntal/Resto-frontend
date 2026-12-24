import axios from 'axios';
import { demoAdapter } from './demo';

// Local dev: Vite proxies /api -> http://localhost:5000
// Production: set VITE_API_URL to your deployed backend origin (e.g. https://restro-backend.vercel.app).
// If not set on a deployed host, the app runs as a self-contained live demo (no DB / backend needed).
const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const baseURL = apiUrl.endsWith('/api') ? apiUrl : `${apiUrl}/api`;
const isLocal = typeof window !== 'undefined' && ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
const forceDemo = import.meta.env.VITE_DEMO === 'true';
const useDemo = forceDemo || (!apiUrl && !isLocal);

const api = axios.create({
  baseURL,
  ...(useDemo ? { adapter: demoAdapter } : {}),
});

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
