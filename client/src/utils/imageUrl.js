import { getBackendOrigin } from './env';

export const resolveFoodImage = (imagePath) => {
  if (!imagePath) return '/images/menu/hyderabadi-chicken-biryani.jpg';
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  if (imagePath.startsWith('/uploads/')) {
    return `${getBackendOrigin()}${imagePath}`;
  }
  return imagePath;
};
