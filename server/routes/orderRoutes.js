import express from 'express';
import {
  placeQrOrder,
  placeWaiterOrder,
  getTableSessionOrders,
  trackOrderById,
  updateOrderStatus,
  updateOrderPayment,
  getAllOrders,
} from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Optional auth check helper for tracking route (staff can view any order; customers scoped by uniqueTableId)
const optionalAuth = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return protect(req, res, next);
  }
  return next();
};

// Public QR dine-in customer routes (validated by unpredictable uniqueTableId in MongoDB)
router.post('/qr', placeQrOrder);
router.get('/session/:uniqueTableId', getTableSessionOrders);
router.get('/track/:orderId', optionalAuth, trackOrderById);

// Staff & Admin routes
router.post('/waiter', protect, authorize('waiter', 'admin'), placeWaiterOrder);
router.get('/', protect, authorize('waiter', 'kitchen', 'admin'), getAllOrders);
router.patch(
  '/:id/status',
  protect,
  authorize('waiter', 'kitchen', 'admin'),
  updateOrderStatus
);
router.patch(
  '/:id/payment',
  protect,
  authorize('waiter', 'admin'),
  updateOrderPayment
);

export default router;
