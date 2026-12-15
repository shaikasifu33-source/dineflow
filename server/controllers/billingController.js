import Bill from '../models/Bill.js';
import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import Table from '../models/Table.js';
import { emitToRoles, emitToTable } from '../sockets/socketHandler.js';

const nextBillNumber = async () => {
  const count = await Bill.countDocuments();
  let seq = count + 5001;
  let candidate = `BILL-${seq}`;
  while (await Bill.findOne({ billNumber: candidate })) {
    seq += 1;
    candidate = `BILL-${seq}`;
  }
  return candidate;
};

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

    const taxRate = Number(process.env.TAX_RATE || 5);
    const serviceChargeRate = Number(process.env.SERVICE_CHARGE_RATE || 5);
    const subtotal = order.subtotal;
    const taxAmount = Math.round((subtotal * taxRate) / 100);
    const serviceCharge = Math.round((subtotal * serviceChargeRate) / 100);
    const discountAmount = Math.max(0, Math.min(Number(discount) || 0, subtotal));
    const totalAmount = Math.max(0, subtotal + taxAmount + serviceCharge - discountAmount);

    const billNumber = await nextBillNumber();
    const bill = await Bill.create({
      billNumber,
      order: order._id,
      table: order.table,
      tableNumber: order.tableNumber,
      items: order.items.map((it) => ({
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        lineTotal: it.price * it.quantity,
      })),
      subtotal,
      taxRate,
      taxAmount,
      serviceChargeRate,
      serviceCharge,
      discount: discountAmount,
      totalAmount,
      paymentStatus: 'Unpaid',
      generatedBy: req.user._id,
    });

    order.status = 'Billed';
    await order.save();

    const table = await Table.findByIdAndUpdate(
      order.table,
      { status: 'Billing' },
      { new: true }
    );

    emitToRoles(req, ['waiter', 'admin'], 'table:updated', table);
    res.status(201).json({ success: true, data: bill });
  } catch (error) {
    next(error);
  }
};

export const recordPayment = async (req, res, next) => {
  try {
    const { billId, method, transactionRef = '' } = req.body;
    if (!['Cash', 'Card', 'UPI'].includes(method)) {
      res.status(400);
      throw new Error('Payment method must be Cash, Card, or UPI.');
    }

    const bill = await Bill.findById(billId);
    if (!bill) {
      res.status(404);
      throw new Error('Bill not found.');
    }
    if (bill.paymentStatus === 'Paid') {
      res.status(400);
      throw new Error('Bill is already paid.');
    }

    const payment = await Payment.create({
      bill: bill._id,
      order: bill.order,
      tableNumber: bill.tableNumber,
      amount: bill.totalAmount,
      method,
      status: 'Completed',
      transactionRef:
        transactionRef || `${method.toUpperCase()}-${Date.now().toString().slice(-6)}`,
      recordedBy: req.user._id,
    });

    bill.paymentStatus = 'Paid';
    await bill.save();

    await Order.findByIdAndUpdate(bill.order, { status: 'Completed' });

    const table = await Table.findByIdAndUpdate(
      bill.table,
      { status: 'Available', currentOrder: null },
      { new: true }
    );

    emitToRoles(req, ['waiter', 'admin'], 'bill:paid', { bill, payment, table });
    emitToRoles(req, ['waiter', 'admin'], 'table:updated', table);
    emitToTable(req, bill.tableNumber, 'table:orderUpdated', { order: null, kots: [] });

    res.status(201).json({
      success: true,
      message: `Payment of ₹${bill.totalAmount} recorded via ${method}. Table ${bill.tableNumber} is now Available.`,
      data: { bill, payment, table },
    });
  } catch (error) {
    next(error);
  }
};

export const getBills = async (req, res, next) => {
  try {
    const bills = await Bill.find().sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: bills });
  } catch (error) {
    next(error);
  }
};

export const getPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('bill', 'billNumber')
      .populate('recordedBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
};
