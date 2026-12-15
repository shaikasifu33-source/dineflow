import QRCode from 'qrcode';

/**
 * Generates a unique QR code PNG Data URL for a specific restaurant table.
 * In production, set PUBLIC_CLIENT_URL to the deployed restaurant domain
 * (e.g. https://dineflow.in) instead of localhost.
 */
export const generateTableQR = async (tableNumber, version = 1) => {
  const baseUrl = (
    process.env.PUBLIC_CLIENT_URL ||
    process.env.CLIENT_URL ||
    'http://localhost:5173'
  ).replace(/\/+$/, '');

  const qrTargetUrl = `${baseUrl}/menu?table=${tableNumber}`;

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
    qrTargetUrl,
    qrCodeDataUrl,
    qrVersion: version,
    qrGeneratedAt: new Date(),
  };
};
