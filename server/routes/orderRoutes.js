import express from 'express';
import {
  placeQrOrder,
  placeWaiterOrder,
  getTableActiveOrder,
  getAllOrders,
} from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public QR dine-in customer routes (validated by tableNumber in MongoDB)
router.post('/qr', placeQrOrder);
router.get('/table/:tableNumber', getTableActiveOrder);

// Staff & Admin routes
router.post('/waiter', protect, authorize('waiter', 'admin'), placeWaiterOrder);
router.get('/', protect, authorize('waiter', 'kitchen', 'admin'), getAllOrders);

export default router;
