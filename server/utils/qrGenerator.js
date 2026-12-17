import crypto from 'crypto';
import QRCode from 'qrcode';

/**
 * Generates an unpredictable, URL-safe unique table identifier.
 * Example: tbl-01-9f3a8c2d1e4b
 */
export const createUniqueTableId = (tableNumber) => {
  const padded = String(tableNumber).padStart(2, '0');
  const randomHex = crypto.randomBytes(6).toString('hex');
  return `tbl-${padded}-${randomHex}`;
};

/**
 * Generates a unique dining session ID for an active table occupancy.
 */
export const createTableSessionId = () => {
  return `sess-${crypto.randomBytes(8).toString('hex')}`;
};

const PRODUCTION_FRONTEND_URL = 'https://dineflow-frontend-gamma.vercel.app';
const LOCAL_FRONTEND_URL = 'http://localhost:5173';

const isLocalhostUrl = (url) => {
  try {
    const { hostname } = new URL(url);
    return ['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'].includes(
      hostname.toLowerCase()
    );
  } catch {
    return /(^|\/\/)(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/i.test(String(url || ''));
  }
};

export const getPublicClientBaseUrl = () => {
  const isProduction =
    process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);

  const candidates = [
    process.env.PUBLIC_CLIENT_URL,
    process.env.FRONTEND_URL,
    ...(process.env.CLIENT_URL ? String(process.env.CLIENT_URL).split(',') : []),
  ]
    .map((val) => String(val || '').trim().replace(/\/+$/, ''))
    .filter((val) => /^https?:\/\//i.test(val));

  if (isProduction) {
    const prodCandidate = candidates.find((url) => !isLocalhostUrl(url));
    return prodCandidate || PRODUCTION_FRONTEND_URL;
  }

  return candidates[0] || LOCAL_FRONTEND_URL;
};

export const buildTableMenuUrl = (uniqueTableId, baseUrl = getPublicClientBaseUrl()) => {
  return `${baseUrl}/menu?table=${encodeURIComponent(uniqueTableId)}`;
};

/**
 * Generates a unique QR code PNG Data URL for a specific restaurant table
 * using its unpredictable uniqueTableId.
 */
export const generateTableQR = async (uniqueTableId, version = 1) => {
  const baseUrl = getPublicClientBaseUrl();

  const qrTargetUrl = buildTableMenuUrl(uniqueTableId, baseUrl);

  const qrCodeDataUrl = await QRCode.toDataURL(qrTargetUrl, {
    width: 480,
    margin: 2,
    color: {
      dark: '#641E35', // DineFlow Deep Burgundy QR modules
      light: '#FFF7EC', // DineFlow Warm Cream background
    },
    errorCorrectionLevel: 'M',
  });

  return {
    uniqueTableId,
    qrTargetUrl,
    qrCodeDataUrl,
    qrVersion: version,
    qrGeneratedAt: new Date(),
  };
};

/**
 * Ensures an existing table document's stored QR target URL and PNG data URL
 * match the active environment base URL while preserving its uniqueTableId.
 */
export const syncTableQrIfNeeded = async (table) => {
  if (!table?.uniqueTableId) return false;
  const expectedUrl = buildTableMenuUrl(table.uniqueTableId);
  if (table.qrTargetUrl === expectedUrl && table.qrCodeDataUrl) {
    return false;
  }
  const qr = await generateTableQR(table.uniqueTableId, table.qrVersion || 1);
  table.qrTargetUrl = qr.qrTargetUrl;
  table.qrCodeDataUrl = qr.qrCodeDataUrl;
  table.qrGeneratedAt = qr.qrGeneratedAt;
  await table.save();
  return true;
};
