import express from 'express';
import {
  checkAvailability,
  createReservation,
  getReservationByCode,
  cancelReservationByCode,
  getAllReservations,
  updateReservationStatus,
} from '../controllers/reservationController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public customer reservation endpoints
router.get('/availability', checkAvailability);
router.post('/', createReservation);
router.get('/code/:code', getReservationByCode);
router.patch('/code/:code/cancel', cancelReservationByCode);

// Waiter & Admin management
router.get('/', protect, authorize('waiter', 'admin'), getAllReservations);
router.patch('/:id/status', protect, authorize('waiter', 'admin'), updateReservationStatus);

export default router;
