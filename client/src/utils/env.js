const stripTrailingSlashes = (url) => String(url || '').trim().replace(/\/+$/, '');

const PRODUCTION_BACKEND_FALLBACK = 'https://dineflow-1-m9xh.onrender.com';

const defaultOrigin = () => {
  if (import.meta.env.DEV) {
    return 'http://localhost:5000';
  }
  return PRODUCTION_BACKEND_FALLBACK;
};

export const getBackendOrigin = () => {
  const rawApi = stripTrailingSlashes(import.meta.env.VITE_API_URL);
  if (rawApi) {
    return rawApi.replace(/\/api$/i, '');
  }
  const rawSocket = stripTrailingSlashes(import.meta.env.VITE_SOCKET_URL);
  if (rawSocket) {
    return rawSocket;
  }
  return defaultOrigin();
};

export const getApiBaseUrl = () => {
  const rawApi = stripTrailingSlashes(import.meta.env.VITE_API_URL);
  if (rawApi) {
    return /\/api$/i.test(rawApi) ? rawApi : `${rawApi}/api`;
  }
  const origin = getBackendOrigin();
  return origin ? `${origin}/api` : '/api';
};

export const getSocketUrl = () => {
  const rawSocket = stripTrailingSlashes(import.meta.env.VITE_SOCKET_URL);
  if (rawSocket) {
    return rawSocket;
  }
  return getBackendOrigin();
};
