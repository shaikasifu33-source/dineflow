const normalizeOrigin = (url) => String(url || '').trim().replace(/\/+$/, '');

const APPROVED_PRODUCTION_ORIGINS = [
  'https://dineflow-frontend-gamma.vercel.app',
];

export const getAllowedOrigins = () => {
  const configured = [
    process.env.CLIENT_URL,
    process.env.FRONTEND_URL,
    process.env.PUBLIC_CLIENT_URL,
    ...APPROVED_PRODUCTION_ORIGINS,
  ]
    .filter(Boolean)
    .flatMap((value) => String(value).split(','))
    .map(normalizeOrigin)
    .filter(Boolean);

  if (process.env.NODE_ENV !== 'production') {
    configured.push('http://localhost:5173', 'http://127.0.0.1:5173');
  }

  return [...new Set(configured)];
};

export const corsOriginValidator = (origin, callback) => {
  // Allow non-browser requests (health checks, server-to-server, mobile apps without Origin)
  if (!origin) {
    return callback(null, true);
  }

  const normalized = normalizeOrigin(origin);
  const allowed = getAllowedOrigins();

  if (allowed.includes(normalized)) {
    return callback(null, true);
  }

  return callback(new Error(`CORS blocked for origin: ${origin}`), false);
};
