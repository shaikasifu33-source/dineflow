import express from 'express';
import { getKOTs, updateKOTStatus } from '../controllers/kotController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, authorize('kitchen', 'waiter', 'admin'), getKOTs);
router.patch(
  '/:id/status',
  protect,
  authorize('kitchen', 'waiter', 'admin'),
  updateKOTStatus
);

export default router;
