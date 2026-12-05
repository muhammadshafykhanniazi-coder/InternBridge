// One axios instance for the whole app.
// - Adds "Authorization: Bearer <token>" to every request.
// - When the server says 401 (token expired or signed out elsewhere), it tells the app to log out.
import axios from 'axios';

const TOKEN_KEY = 'internbridge.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const api = axios.create({ baseURL: '/api/v1' });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && tokenStore.get()) {
      tokenStore.clear();
      window.dispatchEvent(new Event('internbridge:logout'));
    }
    return Promise.reject(error);
  }
);

const SERVER_DOWN = 'Cannot reach the server. Check that "npm run dev" is running in the server folder and says "InternBridge API running".';

// Turns any API error into one readable sentence (the server sends { error: { message, details } }).
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) return error?.message === 'Network Error' ? SERVER_DOWN : error?.message || fallback;
  const body = error.response.data?.error;
  // No error body from our API: in development this means the Vite proxy could not reach the server.
  if (!body) return error.response.status >= 500 ? SERVER_DOWN : fallback;
  if (body.details?.length) return body.details.map((d) => d.message).join(' ');
  return body.message || fallback;
}

export const errorCode = (error) => error?.response?.data?.error?.code;
