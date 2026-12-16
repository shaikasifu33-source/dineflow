import express from 'express';
import {
  createWaiterRequest,
  getTableWaiterRequest,
  getAllWaiterRequests,
  updateWaiterRequest,
} from '../controllers/waiterRequestController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Customer table assistance routes (validated by unpredictable uniqueTableId)
router.post('/', createWaiterRequest);
router.get('/table/:uniqueTableId', getTableWaiterRequest);

// Admin & Waiter management routes
router.get('/', protect, authorize('waiter', 'admin'), getAllWaiterRequests);
router.patch('/:id', protect, authorize('waiter', 'admin'), updateWaiterRequest);

export default router;
