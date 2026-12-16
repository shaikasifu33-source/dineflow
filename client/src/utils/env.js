const stripTrailingSlashes = (url) => String(url || '').trim().replace(/\/+$/, '');

const defaultOrigin = () => {
  if (import.meta.env.DEV) {
    return 'http://localhost:5000';
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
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
