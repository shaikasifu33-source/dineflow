const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export const resolveFoodImage = (imagePath) => {
  if (!imagePath) return '/images/menu/hyderabadi-chicken-biryani.jpg';
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  if (imagePath.startsWith('/uploads/')) {
    return `${BACKEND_ORIGIN}${imagePath}`;
  }
  return imagePath;
};
