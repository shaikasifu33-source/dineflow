const stripTrailingSlashes = (url) => String(url || '').trim().replace(/\/+$/, '');

const PRODUCTION_BACKEND_FALLBACK = 'https://dineflow-1-m9xh.onrender.com';
const PRODUCTION_FRONTEND_FALLBACK = 'https://dineflow-frontend-gamma.vercel.app';
const LOCAL_FRONTEND_FALLBACK = 'http://localhost:5173';

const isLocalhostOrigin = (url) => {
  try {
    const { hostname } = new URL(url);
    return ['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'].includes(
      hostname.toLowerCase()
    );
  } catch {
    return /(^|\/\/)(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/i.test(String(url || ''));
  }
};

const defaultOrigin = () => {
  if (import.meta.env.DEV) {
    return 'http://localhost:5000';
  }
  return PRODUCTION_BACKEND_FALLBACK;
};

export const getFrontendBaseUrl = () => {
  const configured = stripTrailingSlashes(import.meta.env.VITE_FRONTEND_URL);
  const windowOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? stripTrailingSlashes(window.location.origin)
      : '';

  const candidate = configured || windowOrigin;

  if (import.meta.env.PROD) {
    if (candidate && !isLocalhostOrigin(candidate)) {
      return candidate;
    }
    return PRODUCTION_FRONTEND_FALLBACK;
  }

  return candidate || LOCAL_FRONTEND_FALLBACK;
};

export const getTableMenuUrl = (uniqueTableId) => {
  return `${getFrontendBaseUrl()}/menu?table=${encodeURIComponent(uniqueTableId)}`;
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
