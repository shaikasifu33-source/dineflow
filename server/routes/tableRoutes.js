import express from 'express';
import {
  verifyTableByUniqueId,
  getTables,
  createTable,
  updateTable,
  regenerateTableQR,
  updateTableStatus,
  deleteTable,
  downloadAllQRCodesPdf,
} from '../controllers/tableController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public QR table validation using unpredictable uniqueTableId
router.get('/verify/:uniqueTableId', verifyTableByUniqueId);

// Admin-only printable PDF export of all QR codes (must be before /:id routes)
router.get('/qr/pdf', protect, authorize('admin'), downloadAllQRCodesPdf);

// Waiter & Admin table access
router.get('/', protect, authorize('waiter', 'admin'), getTables);
router.patch('/:id/status', protect, authorize('waiter', 'admin'), updateTableStatus);

// Admin-only table & QR code management
router.post('/', protect, authorize('admin'), createTable);
router.put('/:id', protect, authorize('admin'), updateTable);
router.post('/:id/qr', protect, authorize('admin'), regenerateTableQR);
router.delete('/:id', protect, authorize('admin'), deleteTable);

export default router;
