import express from 'express';
import {
  generateBill,
  recordPayment,
  getBills,
  getPayments,
} from '../controllers/billingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/bills', protect, authorize('waiter', 'admin'), generateBill);
router.get('/bills', protect, authorize('waiter', 'admin'), getBills);
router.post('/payments', protect, authorize('waiter', 'admin'), recordPayment);
router.get('/payments', protect, authorize('admin'), getPayments);

export default router;
