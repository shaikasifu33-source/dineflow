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

export const getPublicClientBaseUrl = () => {
  const rawBase =
    process.env.PUBLIC_CLIENT_URL ||
    process.env.FRONTEND_URL ||
    (process.env.CLIENT_URL ? String(process.env.CLIENT_URL).split(',')[0] : '') ||
    (process.env.NODE_ENV === 'production'
      ? 'https://dineflow-frontend-gamma.vercel.app'
      : 'http://localhost:5173');
  return String(rawBase).trim().replace(/\/+$/, '');
};

/**
 * Generates a unique QR code PNG Data URL for a specific restaurant table
 * using its unpredictable uniqueTableId.
 */
export const generateTableQR = async (uniqueTableId, version = 1) => {
  const baseUrl = getPublicClientBaseUrl();

  const qrTargetUrl = `${baseUrl}/menu?table=${encodeURIComponent(uniqueTableId)}`;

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
