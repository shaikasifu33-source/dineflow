import express from 'express';
import {
  generateBill,
  recordPayment,
  getBills,
  getPayments,
  getCustomerOrderBill,
  initiateDemoPayment,
  simulateDemoPayment,
  failDemoPayment,
  cancelDemoPayment,
  confirmCashPayment,
  submitUpiPaymentForVerification,
  verifyPendingPayment,
  getReceiptById,
  getAllReceipts,
  downloadReceiptPdf,
} from '../controllers/billingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

const optionalAuth = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return protect(req, res, next);
  }
  return next();
};

// Staff & Admin billing routes
router.post('/bills', protect, authorize('waiter', 'admin'), generateBill);
router.get('/bills', protect, authorize('waiter', 'admin'), getBills);
router.post('/payments', protect, authorize('waiter', 'admin'), recordPayment);
router.post('/payments/:paymentId/verify', protect, authorize('waiter', 'admin'), verifyPendingPayment);
router.get('/payments', protect, authorize('admin'), getPayments);
router.get('/receipts', protect, authorize('waiter', 'admin'), getAllReceipts);

// Customer QR-verified (or Staff JWT) Bill, Payment Selection & Receipt routes
router.get('/bills/order/:orderId', optionalAuth, getCustomerOrderBill);
router.post('/payments/demo/initiate', optionalAuth, initiateDemoPayment);
router.post('/payments/demo/simulate', optionalAuth, simulateDemoPayment);
router.post('/payments/demo/fail', optionalAuth, failDemoPayment);
router.post('/payments/demo/cancel', optionalAuth, cancelDemoPayment);
router.post('/payments/cash/confirm', optionalAuth, confirmCashPayment);
router.post('/payments/upi/submit', optionalAuth, submitUpiPaymentForVerification);
router.get('/receipts/:receiptId/pdf', optionalAuth, downloadReceiptPdf);
router.get('/receipts/:receiptId', optionalAuth, getReceiptById);

export default router;
