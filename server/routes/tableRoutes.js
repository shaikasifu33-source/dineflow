import express from 'express';
import {
  verifyTableByNumber,
  getTables,
  createTable,
  updateTable,
  regenerateTableQR,
  updateTableStatus,
  deleteTable,
} from '../controllers/tableController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public QR table validation
router.get('/verify/:tableNumber', verifyTableByNumber);

// Waiter & Admin table access
router.get('/', protect, authorize('waiter', 'admin'), getTables);
router.patch('/:id/status', protect, authorize('waiter', 'admin'), updateTableStatus);

// Admin-only table & QR code management
router.post('/', protect, authorize('admin'), createTable);
router.put('/:id', protect, authorize('admin'), updateTable);
router.post('/:id/qr', protect, authorize('admin'), regenerateTableQR);
router.delete('/:id', protect, authorize('admin'), deleteTable);

export default router;
