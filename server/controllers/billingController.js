import crypto from 'crypto';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import Bill from '../models/Bill.js';
import Payment from '../models/Payment.js';
import Receipt from '../models/Receipt.js';
import Order from '../models/Order.js';
import Table from '../models/Table.js';
import Notification from '../models/Notification.js';
import {
  emitToRoles,
  emitToRooms,
} from '../sockets/socketHandler.js';
import { dispatchOrderToKitchen } from './orderController.js';

const DEMO_UPI_ID = process.env.RESTAURANT_UPI_ID || 'dineflow@upi';
const RESTAURANT_NAME = 'DineFlow Restaurant';

const nextCode = async (Model, field, prefix, startAt) => {
  const count = await Model.countDocuments();
  let seq = count + startAt;
  let candidate = `${prefix}-${seq}`;
  while (await Model.findOne({ [field]: candidate })) {
    seq += 1;
    candidate = `${prefix}-${seq}`;
  }
  return candidate;
};

const resolveOrderByParam = async (orderIdOrNumber) => {
  const raw = String(orderIdOrNumber || '').trim();
  if (!raw) return null;
  if (mongoose.Types.ObjectId.isValid(raw)) {
    return Order.findById(raw);
  }
  return Order.findOne({ orderNumber: raw.toUpperCase() });
};

const verifyOrderTableOrStaffAccess = async (order, req) => {
  const isStaff = req.user && ['admin', 'waiter', 'kitchen'].includes(req.user.role);
  if (isStaff) return true;

  const uniqueTableId = String(
    req.query?.table || req.body?.uniqueTableId || ''
  ).trim();

  if (!uniqueTableId || /^\d+$/.test(uniqueTableId) || order.uniqueTableId !== uniqueTableId) {
    const err = new Error('Access denied: valid table QR verification is required for this order.');
    err.statusCode = 403;
    throw err;
  }
  return true;
};

export const ensureBillForOrder = async (order, discount = 0, generatedBy = null) => {
  const existingBill = await Bill.findOne({ order: order._id });
  if (existingBill) {
    return existingBill;
  }

  const taxRate = Number(order.taxRate ?? process.env.TAX_RATE ?? 5);
  const serviceChargeRate = Number(
    order.serviceChargeRate ?? process.env.SERVICE_CHARGE_RATE ?? 5
  );
  const items = order.items.map((it) => ({
    name: it.name,
    price: it.price,
    quantity: it.quantity,
    lineTotal: it.price * it.quantity,
  }));
  const subtotal = items.reduce((sum, it) => sum + it.lineTotal, 0);
  const taxAmount = Math.round((subtotal * taxRate) / 100);
  const serviceCharge = Math.round((subtotal * serviceChargeRate) / 100);
  const discountAmount = Math.max(0, Math.min(Number(discount) || 0, subtotal));
  const totalAmount = Math.max(0, subtotal + taxAmount + serviceCharge - discountAmount);

  const billNumber = await nextCode(Bill, 'billNumber', 'BILL', 5001);
  return Bill.create({
    billNumber,
    order: order._id,
    orderNumber: order.orderNumber,
    table: order.table,
    tableNumber: order.tableNumber,
    uniqueTableId: order.uniqueTableId || '',
    items,
    subtotal,
    taxRate,
    taxAmount,
    serviceChargeRate,
    serviceCharge,
    discount: discountAmount,
    totalAmount,
    paymentStatus: order.paymentStatus === 'Paid' ? 'Paid' : 'Unpaid',
    generatedBy,
  });
};

export const ensureReceiptForPayment = async ({
  bill,
  order,
  payment,
  methodLabel = 'Dummy UPI / Demo Payment',
  statusLabel = 'SUCCESSFUL – DEMO PAYMENT',
  isSimulated = true,
  upiId = DEMO_UPI_ID,
}) => {
  const existing = await Receipt.findOne({
    $or: [{ bill: bill._id }, { order: order._id }],
  });
  if (existing) {
    return existing;
  }

  const receiptNumber =
    payment.receiptNumber || (await nextCode(Receipt, 'receiptNumber', 'RCPT', 1001));
  if (!payment.receiptNumber) {
    payment.receiptNumber = receiptNumber;
    await payment.save();
  }

  let resolvedTxRef = payment.transactionRef;
  const txConflict = await Receipt.findOne({ transactionRef: resolvedTxRef });
  if (txConflict) {
    resolvedTxRef = `${resolvedTxRef}-${receiptNumber}`;
    payment.transactionRef = resolvedTxRef;
    await payment.save();
  }

  return Receipt.create({
    receiptNumber,
    transactionRef: resolvedTxRef,
    payment: payment._id,
    bill: bill._id,
    order: order._id,
    table: bill.table,
    orderNumber: order.orderNumber,
    billNumber: bill.billNumber,
    tableNumber: bill.tableNumber,
    uniqueTableId: order.uniqueTableId || bill.uniqueTableId || '',
    restaurantName: RESTAURANT_NAME,
    items: bill.items,
    subtotal: bill.subtotal,
    taxRate: bill.taxRate,
    taxAmount: bill.taxAmount,
    serviceChargeRate: bill.serviceChargeRate,
    serviceCharge: bill.serviceCharge,
    discount: bill.discount || 0,
    grandTotal: bill.totalAmount,
    paymentMethod: methodLabel,
    paymentStatus: statusLabel,
    upiId: isSimulated ? upiId : '',
    isSimulated,
    paidAt: payment.createdAt || new Date(),
  });
};

const buildDemoUpiPayload = async (order, bill) => {
  const amountFormatted = Number(bill.totalAmount || 0).toFixed(2);
  const upiUri = `upi://pay?pa=${encodeURIComponent(DEMO_UPI_ID)}&pn=${encodeURIComponent(
    RESTAURANT_NAME
  )}&am=${amountFormatted}&cu=INR&tn=${encodeURIComponent(
    `DineFlow Order ${order.orderNumber}`
  )}&tr=${encodeURIComponent(bill.billNumber)}`;

  const qrCodeDataUrl = await QRCode.toDataURL(upiUri, {
    width: 360,
    margin: 2,
    color: {
      dark: '#202124',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });

  return {
    restaurantName: RESTAURANT_NAME,
    upiId: DEMO_UPI_ID,
    demoLabel: 'DEMONSTRATION UPI QR – NO AUTOMATED GATEWAY CONNECTED',
    upiUri,
    qrCodeDataUrl,
  };
};

// ---------------- STAFF BILLING & PAYMENT CONTROLLERS ----------------

export const generateBill = async (req, res, next) => {
  try {
    const { orderId, discount = 0 } = req.body;
    const order = await Order.findById(orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    const existingBill = await Bill.findOne({ order: order._id });
    if (existingBill) {
      return res.json({ success: true, data: existingBill });
    }

    const bill = await ensureBillForOrder(order, discount, req.user._id);

    const table = await Table.findByIdAndUpdate(
      order.table,
      { status: 'Billing' },
      { new: true }
    );

    emitToRoles(req, ['waiter', 'admin'], 'table-status-updated', table);
    emitToRoles(req, ['waiter', 'admin'], 'table:updated', table);
    res.status(201).json({ success: true, data: bill });
  } catch (error) {
    next(error);
  }
};

export const recordPayment = async (req, res, next) => {
  try {
    const { billId, method, transactionRef = '' } = req.body;
    const allowedMethods = [
      'Cash',
      'Cash at Counter',
      'Pay at Counter',
      'Card',
      'UPI',
      'UPI QR Code',
      'UPI ID',
      'Dummy UPI',
      'Demo Payment',
    ];
    if (!allowedMethods.includes(method)) {
      res.status(400);
      throw new Error('Invalid payment method.');
    }

    const existingBill = await Bill.findById(billId);
    if (!existingBill) {
      res.status(404);
      throw new Error('Bill not found.');
    }

    const bill = await Bill.findOneAndUpdate(
      { _id: billId, paymentStatus: 'Unpaid' },
      { $set: { paymentStatus: 'Paid' } },
      { new: true }
    );

    if (!bill) {
      res.status(409);
      throw new Error('Bill is already paid.');
    }

    const order = await Order.findByIdAndUpdate(
      bill.order,
      { paymentStatus: 'Paid', paymentMethod: method },
      { new: true }
    );

    if (order && !order.kitchenConfirmed) {
      await dispatchOrderToKitchen({ req, order });
    }

    const isSimulated = ['Dummy UPI', 'Demo Payment'].includes(method);
    const isUpi = ['UPI', 'UPI QR Code', 'UPI ID'].includes(method);
    const receiptNumber = await nextCode(Receipt, 'receiptNumber', 'RCPT', 1001);
    const resolvedRef =
      transactionRef ||
      `${isSimulated ? 'DEMO-UPI' : method.replace(/\s+/g, '').toUpperCase()}-${crypto
        .randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

    let payment = await Payment.findOne({
      order: bill.order,
      status: { $in: ['Pending', 'CASH PENDING'] },
    }).sort({ createdAt: -1 });

    if (payment) {
      payment.method = method;
      payment.paymentLabel = isSimulated
        ? 'Demo Payment (Simulated)'
        : isUpi
        ? `${method} (Staff Verified)`
        : `${method} (Counter/Staff)`;
      payment.status = 'Paid';
      payment.isSimulated = isSimulated;
      payment.upiId = isSimulated || isUpi ? DEMO_UPI_ID : '';
      if (!payment.transactionRef) payment.transactionRef = resolvedRef;
      payment.receiptNumber = receiptNumber;
      payment.recordedBy = req.user._id;
      await payment.save();
    } else {
      payment = await Payment.create({
        bill: bill._id,
        order: bill.order,
        orderNumber: order?.orderNumber || bill.orderNumber || '',
        tableNumber: bill.tableNumber,
        amount: bill.totalAmount,
        method,
        paymentLabel: isSimulated
          ? 'Demo Payment (Simulated)'
          : isUpi
          ? `${method} (Staff Verified)`
          : `${method} (Counter/Staff)`,
        status: 'Paid',
        isSimulated,
        upiId: isSimulated || isUpi ? DEMO_UPI_ID : '',
        transactionRef: resolvedRef,
        receiptNumber,
        recordedBy: req.user._id,
      });
    }

    const receipt = order
      ? await ensureReceiptForPayment({
          bill,
          order,
          payment,
          methodLabel: isSimulated ? 'Demo Payment (Simulated)' : method,
          statusLabel: isSimulated
            ? 'SUCCESSFUL – DEMO PAYMENT'
            : isUpi
            ? 'PAID (UPI VERIFIED)'
            : 'PAID AT COUNTER',
          isSimulated,
          upiId: isSimulated || isUpi ? DEMO_UPI_ID : '',
        })
      : null;

    const table = await Table.findByIdAndUpdate(
      bill.table,
      { status: 'Available', currentOrder: null, activeSessionId: null },
      { new: true }
    );

    emitToRoles(req, ['waiter', 'admin'], 'bill:paid', { bill, payment, receipt, table });
    if (order) {
      emitToRooms(
        req,
        [order.uniqueTableId ? `table:${order.uniqueTableId}` : null, `order:${order._id}`],
        'payment:verified',
        { order, receipt, payment }
      );
    }
    emitToRooms(
      req,
      ['role:waiter', 'role:admin', table?.uniqueTableId ? `table:${table.uniqueTableId}` : null],
      'table-status-updated',
      table
    );
    emitToRoles(req, ['waiter', 'admin'], 'table:updated', table);
    if (order) {
      emitToRooms(
        req,
        [
          'role:kitchen',
          'role:waiter',
          'role:admin',
          order.uniqueTableId ? `table:${order.uniqueTableId}` : null,
          `order:${order._id}`,
        ],
        'order-status-updated',
        { order }
      );
    }

    res.status(201).json({
      success: true,
      message: `Payment of ₹${bill.totalAmount} recorded via ${method}. Table ${bill.tableNumber} is now Available.`,
      data: { bill, payment, receipt, table },
    });
  } catch (error) {
    next(error);
  }
};

export const getBills = async (req, res, next) => {
  try {
    const bills = await Bill.find().sort({ createdAt: -1 }).limit(150);
    res.json({ success: true, data: bills });
  } catch (error) {
    next(error);
  }
};

export const getPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('bill', 'billNumber subtotal taxAmount serviceCharge discount totalAmount')
      .populate('order', 'orderNumber status tableNumber')
      .populate('recordedBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(150);
    res.json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
};

// ---------------- CUSTOMER BILL, DUMMY QR PAYMENT & RECEIPT CONTROLLERS ----------------

/**
 * Generates (if needed) and returns the backend-calculated Bill for a customer order.
 */
export const getCustomerOrderBill = async (req, res, next) => {
  try {
    const order = await resolveOrderByParam(req.params.orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    await verifyOrderTableOrStaffAccess(order, req);

    const bill = await ensureBillForOrder(order, 0, req.user?._id || null);
    const receipt = await Receipt.findOne({ order: order._id });
    const payment = await Payment.findOne({
      order: order._id,
      status: { $in: ['Paid', 'Completed'] },
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        bill,
        order,
        receipt,
        payment,
        restaurantName: RESTAURANT_NAME,
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

/**
 * Generates the DineFlow Dummy UPI QR code and checkout payload for a verified order bill.
 */
export const initiateDemoPayment = async (req, res, next) => {
  try {
    const orderId = req.body?.orderId || req.params?.orderId;
    const order = await resolveOrderByParam(orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    await verifyOrderTableOrStaffAccess(order, req);

    if (order.status === 'CANCELLED') {
      res.status(400);
      throw new Error('Cannot initiate payment for a cancelled order.');
    }

    const bill = await ensureBillForOrder(order, 0, req.user?._id || null);
    const existingReceipt = await Receipt.findOne({ order: order._id });

    if (bill.paymentStatus === 'Paid' || order.paymentStatus === 'Paid') {
      return res.status(409).json({
        success: false,
        alreadyPaid: true,
        message: 'This bill has already been paid.',
        data: {
          bill,
          order,
          receipt: existingReceipt,
        },
      });
    }

    // Reflect Billing state gently if table is currently Occupied
    await Table.findOneAndUpdate(
      { _id: order.table, status: 'Occupied' },
      { $set: { status: 'Billing' } }
    );

    const demoPayment = await buildDemoUpiPayload(order, bill);
    const latestPayment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        ...demoPayment,
        bill,
        order,
        latestPayment,
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

/**
 * Validates and processes a simulated successful payment on the backend,
 * updates Bill & Order payment status to Paid, and generates a Receipt in MongoDB.
 */
export const simulateDemoPayment = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    const order = await resolveOrderByParam(orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    await verifyOrderTableOrStaffAccess(order, req);

    if (order.status === 'CANCELLED') {
      res.status(400);
      throw new Error('Payment rejected: this order has been cancelled.');
    }

    const bill = await ensureBillForOrder(order, 0, req.user?._id || null);

    // Atomic guard to strictly prevent duplicate payment processing
    const lockedBill = await Bill.findOneAndUpdate(
      { _id: bill._id, paymentStatus: 'Unpaid' },
      { $set: { paymentStatus: 'Paid' } },
      { new: true }
    );

    if (!lockedBill) {
      const existingReceipt = await Receipt.findOne({
        $or: [{ bill: bill._id }, { order: order._id }],
      });
      return res.status(409).json({
        success: false,
        alreadyPaid: true,
        message: 'Duplicate payment prevented: this bill is already marked Paid.',
        data: {
          bill,
          order,
          receipt: existingReceipt,
        },
      });
    }

    const receiptNumber = await nextCode(Receipt, 'receiptNumber', 'RCPT', 1001);
    const transactionRef = `DEMO-UPI-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const payment = await Payment.create({
      bill: lockedBill._id,
      order: order._id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      amount: lockedBill.totalAmount,
      method: 'Demo Payment',
      paymentLabel: 'Demo Payment (Simulated)',
      status: 'Paid',
      isSimulated: true,
      upiId: DEMO_UPI_ID,
      transactionRef,
      receiptNumber,
      recordedBy: req.user?._id || null,
    });

    const updatedOrder = await Order.findByIdAndUpdate(
      order._id,
      {
        $set: {
          paymentStatus: 'Paid',
          paymentMethod: 'Demo Payment',
        },
      },
      { new: true }
    );

    if (updatedOrder && !updatedOrder.kitchenConfirmed) {
      await dispatchOrderToKitchen({ req, order: updatedOrder });
    }

    const receipt = await ensureReceiptForPayment({
      bill: lockedBill,
      order: updatedOrder,
      payment,
      methodLabel: 'Demo Payment (Simulated)',
      statusLabel: 'SUCCESSFUL – DEMO PAYMENT',
      isSimulated: true,
      upiId: DEMO_UPI_ID,
    });

    const table = await Table.findById(order.table);
    if (table && table.status === 'Billing') {
      table.status = ['SERVED', 'COMPLETED'].includes(updatedOrder.status)
        ? 'Available'
        : 'Occupied';
      if (table.status === 'Available') {
        table.currentOrder = null;
      }
      await table.save();
    }

    try {
      await Notification.create({
        recipientRole: 'admin',
        title: `Demo Payment Received · ${updatedOrder.orderNumber}`,
        message: `Table ${String(updatedOrder.tableNumber).padStart(
          2,
          '0'
        )} · ₹${lockedBill.totalAmount} (Dummy UPI / Simulated) · ${receipt.receiptNumber}`,
        type: 'payment',
        tableNumber: updatedOrder.tableNumber,
      });
    } catch {
      // Non-fatal notification logging
    }

    emitToRoles(req, ['admin', 'waiter', 'kitchen'], 'bill:paid', {
      bill: lockedBill,
      payment,
      receipt,
      order: updatedOrder,
      table,
    });
    emitToRooms(
      req,
      [
        'role:admin',
        'role:waiter',
        'role:kitchen',
        updatedOrder.uniqueTableId ? `table:${updatedOrder.uniqueTableId}` : null,
        `order:${updatedOrder._id}`,
      ],
      'order-status-updated',
      {
        order: updatedOrder,
        orderId: String(updatedOrder._id),
        orderNumber: updatedOrder.orderNumber,
        tableNumber: updatedOrder.tableNumber,
        uniqueTableId: updatedOrder.uniqueTableId,
        status: updatedOrder.status,
        paymentStatus: updatedOrder.paymentStatus,
      }
    );
    if (table) {
      emitToRoles(req, ['admin', 'waiter'], 'table:updated', table);
      emitToRoles(req, ['admin', 'waiter'], 'table-status-updated', table);
    }

    res.status(201).json({
      success: true,
      message: 'Simulated demo payment validated and recorded successfully.',
      data: {
        bill: lockedBill,
        payment,
        receipt,
        order: updatedOrder,
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

/**
 * Records a failed payment attempt without marking the bill paid or dispatching to kitchen.
 */
export const failDemoPayment = async (req, res, next) => {
  try {
    const { orderId, method = 'Demo Payment' } = req.body;
    const order = await resolveOrderByParam(orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    await verifyOrderTableOrStaffAccess(order, req);

    const bill = await ensureBillForOrder(order, 0, req.user?._id || null);
    if (bill.paymentStatus === 'Paid' || order.paymentStatus === 'Paid') {
      const existingReceipt = await Receipt.findOne({ order: order._id });
      return res.status(409).json({
        success: false,
        alreadyPaid: true,
        message: 'This bill has already been paid.',
        data: { bill, order, receipt: existingReceipt },
      });
    }

    order.paymentStatus = 'Failed';
    await order.save();

    const payment = await Payment.create({
      bill: bill._id,
      order: order._id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      amount: bill.totalAmount,
      method: ['UPI QR Code', 'UPI ID', 'Demo Payment', 'Dummy UPI'].includes(method)
        ? method
        : 'Demo Payment',
      paymentLabel: `${method} (Failed)`,
      status: 'Failed',
      isSimulated: true,
      upiId: DEMO_UPI_ID,
      transactionRef: `FAIL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    });

    res.json({
      success: true,
      data: {
        status: 'Failed',
        message: 'Payment failed. No money was transferred and no kitchen order was confirmed.',
        bill,
        order,
        payment,
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

/**
 * Records a cancelled payment attempt without marking the bill or order paid.
 */
export const cancelDemoPayment = async (req, res, next) => {
  try {
    const { orderId, method = 'Demo Payment' } = req.body;
    const order = await resolveOrderByParam(orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    await verifyOrderTableOrStaffAccess(order, req);

    const bill = await ensureBillForOrder(order, 0, req.user?._id || null);
    if (bill.paymentStatus === 'Paid' || order.paymentStatus === 'Paid') {
      const existingReceipt = await Receipt.findOne({ order: order._id });
      return res.status(409).json({
        success: false,
        alreadyPaid: true,
        message: 'This bill has already been paid and cannot be cancelled.',
        data: { bill, order, receipt: existingReceipt },
      });
    }

    order.paymentStatus = 'Cancelled';
    await order.save();

    const payment = await Payment.create({
      bill: bill._id,
      order: order._id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      amount: bill.totalAmount,
      method: ['UPI QR Code', 'UPI ID', 'Cash at Counter', 'Demo Payment', 'Dummy UPI'].includes(method)
        ? method
        : 'Demo Payment',
      paymentLabel: `${method} (Cancelled)`,
      status: 'Cancelled',
      isSimulated: true,
      upiId: DEMO_UPI_ID,
      transactionRef: `CANCEL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    });

    res.json({
      success: true,
      data: {
        status: 'Cancelled',
        message: 'Payment cancelled. No transaction was processed. You can retry anytime.',
        bill,
        order,
        payment,
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

/**
 * Confirms an order with Cash at Counter (sets CASH PENDING and dispatches to kitchen).
 * Does NOT generate a paid receipt until staff confirms cash collection.
 */
export const confirmCashPayment = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    const order = await resolveOrderByParam(orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    await verifyOrderTableOrStaffAccess(order, req);

    if (order.status === 'CANCELLED') {
      res.status(400);
      throw new Error('Cannot confirm payment for a cancelled order.');
    }

    const bill = await ensureBillForOrder(order, 0, req.user?._id || null);
    if (bill.paymentStatus === 'Paid' || order.paymentStatus === 'Paid') {
      const existingReceipt = await Receipt.findOne({ order: order._id });
      return res.status(409).json({
        success: false,
        alreadyPaid: true,
        message: 'This order is already paid.',
        data: { bill, order, receipt: existingReceipt },
      });
    }

    order.paymentMethod = 'Cash at Counter';
    order.paymentStatus = 'CASH PENDING';
    await order.save();

    let payment = await Payment.findOne({
      order: order._id,
      status: 'CASH PENDING',
    });

    if (!payment) {
      payment = await Payment.create({
        bill: bill._id,
        order: order._id,
        orderNumber: order.orderNumber,
        tableNumber: order.tableNumber,
        amount: bill.totalAmount,
        method: 'Cash at Counter',
        paymentLabel: 'Cash at Counter (Pending Collection)',
        status: 'CASH PENDING',
        isSimulated: false,
        transactionRef: `CASH-PEND-${order.orderNumber}`,
      });
    }

    const dispatched = await dispatchOrderToKitchen({ req, order });

    try {
      await Notification.create({
        recipientRole: 'waiter',
        title: `Cash Pending · ${order.orderNumber}`,
        message: `Table ${String(order.tableNumber).padStart(2, '0')} · ₹${bill.totalAmount} to collect at counter`,
        type: 'payment',
        tableNumber: order.tableNumber,
      });
    } catch {
      // Non-fatal
    }

    emitToRoles(req, ['admin', 'waiter'], 'order-status-updated', { order: dispatched.order });

    res.status(201).json({
      success: true,
      message: 'Order confirmed! Cash payment is pending at the counter.',
      data: {
        order: dispatched.order,
        kot: dispatched.kot,
        bill,
        payment,
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

/**
 * Submits a customer UPI QR or UPI ID payment for trusted staff/gateway verification.
 * Never marks payment Paid from the client without verification.
 */
export const submitUpiPaymentForVerification = async (req, res, next) => {
  try {
    const { orderId, method = 'UPI QR Code', transactionRef = '' } = req.body;
    const order = await resolveOrderByParam(orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    await verifyOrderTableOrStaffAccess(order, req);

    if (order.status === 'CANCELLED') {
      res.status(400);
      throw new Error('Cannot submit payment for a cancelled order.');
    }

    const bill = await ensureBillForOrder(order, 0, req.user?._id || null);
    if (bill.paymentStatus === 'Paid' || order.paymentStatus === 'Paid') {
      const existingReceipt = await Receipt.findOne({ order: order._id });
      return res.status(409).json({
        success: false,
        alreadyPaid: true,
        message: 'This bill is already paid.',
        data: { bill, order, receipt: existingReceipt },
      });
    }

    const resolvedMethod = method === 'UPI ID' ? 'UPI ID' : 'UPI QR Code';
    const cleanRef =
      String(transactionRef || '').trim() ||
      `UPI-PEND-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    order.paymentMethod = resolvedMethod;
    order.paymentStatus = 'Pending';
    await order.save();

    const payment = await Payment.create({
      bill: bill._id,
      order: order._id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      amount: bill.totalAmount,
      method: resolvedMethod,
      paymentLabel: `${resolvedMethod} (Awaiting Verification)`,
      status: 'Pending',
      isSimulated: false,
      upiId: DEMO_UPI_ID,
      transactionRef: cleanRef,
    });

    try {
      await Notification.create({
        recipientRole: 'waiter',
        title: `UPI Verification Needed · ${order.orderNumber}`,
        message: `Table ${String(order.tableNumber).padStart(2, '0')} · ₹${bill.totalAmount} · Ref: ${cleanRef}`,
        type: 'payment',
        tableNumber: order.tableNumber,
      });
    } catch {
      // Non-fatal
    }

    emitToRoles(req, ['admin', 'waiter'], 'payment:pending', { order, bill, payment });

    res.status(201).json({
      success: true,
      message: 'UPI payment submitted. Awaiting verification from DineFlow staff.',
      data: {
        status: 'Pending',
        order,
        bill,
        payment,
        upiId: DEMO_UPI_ID,
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

/**
 * Staff-only trusted verification of a pending UPI or Cash Pending payment.
 */
export const verifyPendingPayment = async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    const payment = await Payment.findById(paymentId);
    if (!payment) {
      res.status(404);
      throw new Error('Payment record not found.');
    }

    const order = await Order.findById(payment.order);
    const bill = await Bill.findById(payment.bill);
    if (!order || !bill) {
      res.status(404);
      throw new Error('Associated order or bill not found.');
    }

    if (bill.paymentStatus === 'Paid' || order.paymentStatus === 'Paid') {
      const existingReceipt = await Receipt.findOne({ order: order._id });
      return res.json({
        success: true,
        message: 'Payment already verified.',
        data: { order, bill, payment, receipt: existingReceipt },
      });
    }

    bill.paymentStatus = 'Paid';
    await bill.save();

    order.paymentStatus = 'Paid';
    order.paymentMethod = payment.method;
    await order.save();

    if (!order.kitchenConfirmed) {
      await dispatchOrderToKitchen({ req, order });
    }

    const isUpi = ['UPI', 'UPI QR Code', 'UPI ID'].includes(payment.method);
    payment.status = 'Paid';
    payment.recordedBy = req.user._id;
    payment.paymentLabel = isUpi
      ? `${payment.method} (Verified)`
      : `${payment.method} (Cash Confirmed)`;
    await payment.save();

    const receipt = await ensureReceiptForPayment({
      bill,
      order,
      payment,
      methodLabel: payment.method,
      statusLabel: isUpi ? 'PAID (UPI VERIFIED)' : 'PAID AT COUNTER',
      isSimulated: false,
      upiId: isUpi ? payment.upiId || DEMO_UPI_ID : '',
    });

    emitToRoles(req, ['admin', 'waiter', 'kitchen'], 'bill:paid', {
      bill,
      payment,
      receipt,
      order,
    });
    emitToRooms(
      req,
      [
        'role:admin',
        'role:waiter',
        'role:kitchen',
        order.uniqueTableId ? `table:${order.uniqueTableId}` : null,
        `order:${order._id}`,
      ],
      'order-status-updated',
      { order }
    );
    emitToRooms(
      req,
      [order.uniqueTableId ? `table:${order.uniqueTableId}` : null, `order:${order._id}`],
      'payment:verified',
      { order, receipt, payment }
    );

    res.json({
      success: true,
      message: `Payment verified for ${order.orderNumber}.`,
      data: { order, bill, payment, receipt },
    });
  } catch (error) {
    next(error);
  }
};

const findReceiptByIdentifier = async (identifier) => {
  const raw = String(identifier || '').trim();
  if (!raw) return null;

  if (mongoose.Types.ObjectId.isValid(raw)) {
    const byIdOrRefs = await Receipt.findOne({
      $or: [{ _id: raw }, { order: raw }, { bill: raw }, { payment: raw }],
    });
    if (byIdOrRefs) return byIdOrRefs;
  }

  return Receipt.findOne({
    $or: [
      { receiptNumber: raw.toUpperCase() },
      { orderNumber: raw.toUpperCase() },
      { transactionRef: raw.toUpperCase() },
    ],
  });
};

export const getReceiptById = async (req, res, next) => {
  try {
    const receipt = await findReceiptByIdentifier(req.params.receiptId);
    if (!receipt) {
      const unpaidOrder = await resolveOrderByParam(req.params.receiptId);
      if (unpaidOrder && unpaidOrder.paymentStatus !== 'Paid') {
        res.status(403);
        throw new Error(
          `Receipt cannot be generated while payment status is "${unpaidOrder.paymentStatus}". Complete or verify payment first.`
        );
      }
      res.status(404);
      throw new Error('Payment receipt not found.');
    }

    const isStaff = req.user && ['admin', 'waiter', 'kitchen'].includes(req.user.role);
    if (!isStaff) {
      const uniqueTableId = String(req.query?.table || '').trim();
      if (!uniqueTableId || /^\d+$/.test(uniqueTableId) || receipt.uniqueTableId !== uniqueTableId) {
        res.status(403);
        throw new Error('Access denied: valid table QR verification is required to view this receipt.');
      }
    }

    res.json({ success: true, data: receipt });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

export const getAllReceipts = async (req, res, next) => {
  try {
    const receipts = await Receipt.find().sort({ createdAt: -1 }).limit(150);
    res.json({ success: true, data: receipts });
  } catch (error) {
    next(error);
  }
};

export const downloadReceiptPdf = async (req, res, next) => {
  try {
    const receipt = await findReceiptByIdentifier(req.params.receiptId);
    if (!receipt) {
      const unpaidOrder = await resolveOrderByParam(req.params.receiptId);
      if (unpaidOrder && unpaidOrder.paymentStatus !== 'Paid') {
        res.status(403);
        throw new Error(
          `Receipt PDF is unavailable while payment status is "${unpaidOrder.paymentStatus}".`
        );
      }
      res.status(404);
      throw new Error('Payment receipt not found.');
    }

    const isStaff = req.user && ['admin', 'waiter', 'kitchen'].includes(req.user.role);
    if (!isStaff) {
      const uniqueTableId = String(req.query?.table || '').trim();
      if (!uniqueTableId || /^\d+$/.test(uniqueTableId) || receipt.uniqueTableId !== uniqueTableId) {
        res.status(403);
        throw new Error('Access denied: valid table QR verification is required to download this receipt.');
      }
    }

    const doc = new PDFDocument({ size: 'A4', margin: 42 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="dineflow-receipt-${receipt.receiptNumber}.pdf"`
    );
    doc.pipe(res);

    const left = 42;
    const width = doc.page.width - 84;

    // Header Band
    doc.roundedRect(left, 36, width, 86, 12).fill('#641E35');
    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor('#FFF7EC')
      .text(receipt.restaurantName || 'DineFlow Restaurant', left + 20, 52);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#FFD27D')
      .text('AUTHENTIC INDIAN DINING · OFFICIAL DIGITAL RECEIPT', left + 20, 80);
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#FFFFFF')
      .text(receipt.receiptNumber, left, 58, { width: width - 20, align: 'right' });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#FFE8C2')
      .text(receipt.paymentStatus, left, 76, { width: width - 20, align: 'right' });

    // Demo Notice Banner
    doc.roundedRect(left, 134, width, 28, 8).fillAndStroke('#FFF3CD', '#E6A100');
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#7A4F01')
      .text(
        receipt.isSimulated
          ? 'DEMO PAYMENT – NO REAL MONEY TRANSFER (Simulated Capstone Receipt)'
          : 'CONFIRMED RESTAURANT PAYMENT RECEIPT',
        left,
        143,
        { width, align: 'center' }
      );

    // Metadata Grid
    let y = 178;
    const paidDate = new Date(receipt.paidAt || receipt.createdAt).toLocaleString('en-IN');
    const metaRows = [
      ['Receipt Number:', receipt.receiptNumber, 'Order ID:', receipt.orderNumber],
      ['Transaction Ref:', receipt.transactionRef, 'Table Number:', `Table ${String(receipt.tableNumber).padStart(2, '0')}`],
      ['Payment Method:', receipt.paymentMethod, 'Payment Date:', paidDate],
      ['Payment Status:', receipt.paymentStatus, 'Bill Reference:', receipt.billNumber],
    ];

    doc.fontSize(9.5);
    metaRows.forEach(([l1, v1, l2, v2]) => {
      doc.font('Helvetica-Bold').fillColor('#555555').text(l1, left, y);
      doc.font('Helvetica').fillColor('#202124').text(String(v1), left + 95, y);
      doc.font('Helvetica-Bold').fillColor('#555555').text(l2, left + width / 2 + 10, y);
      doc.font('Helvetica').fillColor('#202124').text(String(v2), left + width / 2 + 100, y);
      y += 18;
    });

    y += 10;
    doc.moveTo(left, y).lineTo(left + width, y).strokeColor('#D9C6AF').stroke();
    y += 12;

    // Table Header
    doc.roundedRect(left, y, width, 24, 6).fill('#F6ECE0');
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#641E35')
      .text('Item Description', left + 10, y + 7)
      .text('Qty', left + width - 190, y + 7, { width: 40, align: 'right' })
      .text('Unit Price', left + width - 140, y + 7, { width: 65, align: 'right' })
      .text('Amount', left + width - 70, y + 7, { width: 60, align: 'right' });

    y += 30;
    receipt.items.forEach((it) => {
      if (y > 700) {
        doc.addPage();
        y = 48;
      }
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#202124')
        .text(it.name, left + 10, y, { width: width - 210 })
        .text(String(it.quantity), left + width - 190, y, { width: 40, align: 'right' })
        .text(`INR ${it.price}`, left + width - 140, y, { width: 65, align: 'right' })
        .font('Helvetica-Bold')
        .text(`INR ${it.lineTotal}`, left + width - 70, y, { width: 60, align: 'right' });
      y += 22;
    });

    y += 6;
    doc.moveTo(left, y).lineTo(left + width, y).strokeColor('#D9C6AF').stroke();
    y += 14;

    // Totals
    const totalRows = [
      ['Subtotal', `INR ${receipt.subtotal}`],
      [`GST (${receipt.taxRate || 5}%)`, `INR ${receipt.taxAmount}`],
      [`Service Charge (${receipt.serviceChargeRate || 5}%)`, `INR ${receipt.serviceCharge}`],
    ];
    if (receipt.discount > 0) {
      totalRows.push(['Discount', `- INR ${receipt.discount}`]);
    }

    totalRows.forEach(([label, val]) => {
      doc.font('Helvetica').fontSize(10).fillColor('#444444').text(label, left + width - 220, y);
      doc
        .font('Helvetica-Bold')
        .fillColor('#202124')
        .text(val, left + width - 100, y, { width: 90, align: 'right' });
      y += 18;
    });

    y += 4;
    doc.roundedRect(left + width - 230, y, 230, 32, 8).fill('#641E35');
    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor('#FFF7EC')
      .text('GRAND TOTAL', left + width - 218, y + 9)
      .text(`INR ${receipt.grandTotal}`, left + width - 110, y + 9, {
        width: 100,
        align: 'right',
      });

    y += 56;
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#641E35')
      .text(
        receipt.thankYouMessage ||
          'Thank you for dining at DineFlow Restaurant!',
        left,
        y,
        { width, align: 'center' }
      );
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#666666')
      .text(
        `Generated by DineFlow MERN Management System · ${
          receipt.isSimulated ? 'Simulated Demo UPI: dineflow@upi' : 'Restaurant Counter Billing'
        }`,
        left,
        y + 18,
        { width, align: 'center' }
      );

    doc.end();
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};
