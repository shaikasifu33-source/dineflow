import express from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  toggleMenuAvailability,
  deleteMenuItem,
} from '../controllers/menuController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadMenuImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Categories
router.get('/categories', getCategories);
router.post('/categories', protect, authorize('admin'), createCategory);
router.put('/categories/:id', protect, authorize('admin'), updateCategory);
router.delete('/categories/:id', protect, authorize('admin'), deleteCategory);

// Menu Items (also expose /dishes read aliases for compatibility)
router.get('/menu', getMenuItems);
router.get('/menu/:id', getMenuItemById);
router.get('/dishes', getMenuItems);
router.get('/dishes/:id', getMenuItemById);
router.post(
  '/menu',
  protect,
  authorize('admin'),
  uploadMenuImage.single('image'),
  createMenuItem
);
router.put(
  '/menu/:id',
  protect,
  authorize('admin'),
  uploadMenuImage.single('image'),
  updateMenuItem
);
router.patch(
  '/menu/:id/availability',
  protect,
  authorize('admin'),
  toggleMenuAvailability
);
router.delete('/menu/:id', protect, authorize('admin'), deleteMenuItem);

export default router;
