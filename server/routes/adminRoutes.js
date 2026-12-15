import express from 'express';
import {
  getStaffList,
  createStaffAccount,
  toggleStaffStatus,
  getInventory,
  createInventoryItem,
  updateInventoryItem,
  getAdminOverview,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

// Staff
router.get('/staff', getStaffList);
router.post('/staff', createStaffAccount);
router.patch('/staff/:id/toggle', toggleStaffStatus);

// Inventory
router.get('/inventory', getInventory);
router.post('/inventory', createInventoryItem);
router.put('/inventory/:id', updateInventoryItem);

// Reports & Overview
router.get('/reports/overview', getAdminOverview);

export default router;
