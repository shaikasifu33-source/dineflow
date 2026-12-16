import mongoose from 'mongoose';
import Order from '../models/Order.js';
import KOT from '../models/KOT.js';
import Table from '../models/Table.js';
import MenuItem from '../models/MenuItem.js';
import Bill from '../models/Bill.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';
import { createTableSessionId } from '../utils/qrGenerator.js';
import {
  ORDER_STATUSES,
  ORDER_STATUS_MESSAGES,
} from '../utils/orderStatus.js';
import {
  emitToRoles,
  emitToRooms,
} from '../sockets/socketHandler.js';

const nextCode = async (Model, field, prefix) => {
  const count = await Model.countDocuments();
  let seq = count + 1001;
  let candidate = `${prefix}-${seq}`;
  while (await Model.findOne({ [field]: candidate })) {
    seq += 1;
    candidate = `${prefix}-${seq}`;
  }
  return candidate;
};

const formatDateTimeParts = (date = new Date()) => {
  const orderDate = date.toISOString().split('T')[0];
  const orderTime = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { orderDate, orderTime };
};

/**
 * Shared order + automatic KOT creation helper used by both QR customers and Waiters.
 * Always creates a distinct Order document so multiple orders in one dining session
 * maintain separate order IDs.
 */
const processTableOrder = async ({
  req,
  table,
  customerSessionId,
  rawItems,
  specialInstructions = '',
  paymentMethod = 'Pay at Counter',
  source = 'qr',
  waiterId = null,
  customerId = null,
  actorLabel = 'Customer (QR)',
}) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    const err = new Error('Please add at least one dish to place an order.');
    err.statusCode = 400;
    throw err;
  }

  const allowedMethods = ['Pay at Counter', 'Cash', 'Card', 'UPI'];
  const resolvedPaymentMethod = allowedMethods.includes(paymentMethod)
    ? paymentMethod
    : 'Pay at Counter';

  // Validate prices and availability directly against MongoDB MenuItem documents
  const verifiedItems = [];
  for (const entry of rawItems) {
    const menuId = entry.menuItemId || entry.menuItem || entry._id;
    const dish = await MenuItem.findById(menuId);
    if (!dish) {
      const err = new Error(`Menu item not found (${menuId}).`);
      err.statusCode = 404;
      throw err;
    }
    if (!dish.isAvailable) {
      const err = new Error(`Sorry, ${dish.name} is currently unavailable.`);
      err.statusCode = 400;
      throw err;
    }

    const quantity = Math.max(1, Math.floor(Number(entry.quantity || entry.qty || 1)));
    verifiedItems.push({
      menuItem: dish._id,
      name: dish.name,
      price: dish.price,
      quantity,
      isVeg: dish.isVeg,
      customization: entry.customization || '',
      specialInstructions: entry.specialInstructions || entry.note || '',
    });
  }

  const subtotal = verifiedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const taxRate = Number(process.env.TAX_RATE || 5);
  const serviceChargeRate = Number(process.env.SERVICE_CHARGE_RATE || 5);
  const taxAmount = Math.round((subtotal * taxRate) / 100);
  const serviceCharge = Math.round((subtotal * serviceChargeRate) / 100);
  const totalAmount = subtotal + taxAmount + serviceCharge;

  const sessionId =
    table.activeSessionId || customerSessionId || createTableSessionId();
  const now = new Date();
  const { orderDate, orderTime } = formatDateTimeParts(now);

  const orderNumber = await nextCode(Order, 'orderNumber', 'ORD');
  const order = await Order.create({
    orderNumber,
    table: table._id,
    tableNumber: table.tableNumber,
    uniqueTableId: table.uniqueTableId,
    customerSessionId: sessionId,
    customer: customerId,
    waiter: waiterId,
    items: verifiedItems,
    specialInstructions: specialInstructions.trim(),
    subtotal,
    taxRate,
    taxAmount,
    serviceChargeRate,
    serviceCharge,
    totalAmount,
    orderDate,
    orderTime,
    status: 'ORDER PLACED',
    statusHistory: [
      {
        status: 'ORDER PLACED',
        message: ORDER_STATUS_MESSAGES['ORDER PLACED'],
        updatedBy: actorLabel,
        timestamp: now,
      },
    ],
    latestStatusAt: now,
    paymentMethod: resolvedPaymentMethod,
    paymentStatus: 'Pending',
    source,
  });

  // Increment real order popularity counts on MenuItem documents
  await Promise.all(
    verifiedItems.map((it) =>
      MenuItem.findByIdAndUpdate(it.menuItem, { $inc: { orderCount: it.quantity } })
    )
  );

  // Mark table Occupied & link latest active order and session
  table.status = 'Occupied';
  table.activeSessionId = sessionId;
  table.currentOrder = order._id;
  await table.save();

  // Automatically generate a Kitchen Order Ticket (KOT)
  const kotNumber = await nextCode(KOT, 'kotNumber', 'KOT');
  const kot = await KOT.create({
    kotNumber,
    order: order._id,
    orderNumber: order.orderNumber,
    table: table._id,
    tableNumber: table.tableNumber,
    items: verifiedItems.map((it) => ({
      name: it.name,
      quantity: it.quantity,
      isVeg: it.isVeg,
      customization: it.customization,
      specialInstructions: it.specialInstructions,
    })),
    specialInstructions: specialInstructions.trim(),
    status: 'Pending',
  });

  await Notification.create({
    recipientRole: 'kitchen',
    title: `New ${order.orderNumber} (${kot.kotNumber}) · ${table.label}`,
    message: `${verifiedItems.length} dish line(s) · ₹${totalAmount} (${source.toUpperCase()})`,
    type: 'order',
    tableNumber: table.tableNumber,
  });

  emitToRoles(req, ['kitchen', 'waiter', 'admin'], 'new-order', { order, kot });
  emitToRoles(req, ['kitchen', 'waiter', 'admin'], 'order:created', { order, kot });
  emitToRoles(req, ['kitchen'], 'kot:created', kot);
  emitToRooms(
    req,
    ['role:waiter', 'role:admin', `table:${table.uniqueTableId}`],
    'table-status-updated',
    table
  );
  emitToRoles(req, ['waiter', 'admin'], 'table:updated', table);
  emitToRooms(req, [`table:${table.uniqueTableId}`], 'table:orderUpdated', { order, kot });

  return { order, kot, table };
};

export const placeQrOrder = async (req, res, next) => {
  try {
    const {
      uniqueTableId,
      customerSessionId,
      items,
      specialInstructions,
      paymentMethod,
    } = req.body;

    if (!uniqueTableId || /^\d+$/.test(String(uniqueTableId).trim())) {
      res.status(400);
      throw new Error(
        'Valid table QR identifier is required. Please scan your table QR code.'
      );
    }

    const table = await Table.findOne({ uniqueTableId: String(uniqueTableId).trim() });
    if (!table) {
      res.status(404);
      throw new Error('Table QR code could not be verified.');
    }

    if (
      table.activeSessionId &&
      customerSessionId &&
      table.activeSessionId !== String(customerSessionId).trim()
    ) {
      res.status(403);
      throw new Error('Table session mismatch. Please re-scan your table QR code.');
    }

    const result = await processTableOrder({
      req,
      table,
      customerSessionId,
      rawItems: items,
      specialInstructions,
      paymentMethod,
      source: 'qr',
      actorLabel: 'Customer (QR)',
    });

    res.status(201).json({
      success: true,
      message: `Order ${result.order.orderNumber} placed! Redirecting to live order tracker.`,
      data: result,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

export const placeWaiterOrder = async (req, res, next) => {
  try {
    const { tableNumber, items, specialInstructions, paymentMethod } = req.body;
    const table = await Table.findOne({ tableNumber: Number(tableNumber) });
    if (!table) {
      res.status(404);
      throw new Error(`Table ${tableNumber} does not exist.`);
    }

    const result = await processTableOrder({
      req,
      table,
      customerSessionId: table.activeSessionId,
      rawItems: items,
      specialInstructions,
      paymentMethod,
      source: 'waiter',
      waiterId: req.user._id,
      actorLabel: `Waiter (${req.user.name})`,
    });

    res.status(201).json({
      success: true,
      message: `Order ${result.order.orderNumber} (${result.kot.kotNumber}) dispatched.`,
      data: result,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

export const getTableSessionOrders = async (req, res, next) => {
  try {
    const rawId = String(req.params.uniqueTableId || '').trim();
    const table = await Table.findOne({ uniqueTableId: rawId });
    if (!table) {
      res.status(404);
      throw new Error('Table not found.');
    }

    if (!table.activeSessionId) {
      return res.json({ success: true, data: { orders: [], kots: [] } });
    }

    const orders = await Order.find({
      table: table._id,
      customerSessionId: table.activeSessionId,
    }).sort({ createdAt: -1 });

    const orderIds = orders.map((o) => o._id);
    const kots = orderIds.length
      ? await KOT.find({ order: { $in: orderIds } }).sort({ createdAt: -1 })
      : [];

    res.json({ success: true, data: { orders, kots } });
  } catch (error) {
    next(error);
  }
};

export const trackOrderById = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { table: uniqueTableId } = req.query;

    const query = mongoose.Types.ObjectId.isValid(orderId)
      ? { _id: orderId }
      : { orderNumber: String(orderId).trim().toUpperCase() };

    const order = await Order.findOne(query).populate('table', 'tableNumber label uniqueTableId');
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    // Customers must provide the verified uniqueTableId matching this order
    const isStaff = req.user && ['admin', 'waiter', 'kitchen'].includes(req.user.role);
    if (!isStaff) {
      if (!uniqueTableId || order.uniqueTableId !== String(uniqueTableId).trim()) {
        res.status(403);
        throw new Error('Access denied: this order belongs to another table.');
      }
    }

    const kots = await KOT.find({ order: order._id }).sort({ createdAt: -1 });
    const sessionOrders = order.customerSessionId
      ? await Order.find({
          table: order.table._id,
          customerSessionId: order.customerSessionId,
        })
          .select('orderNumber status totalAmount createdAt orderTime')
          .sort({ createdAt: -1 })
      : [];

    res.json({
      success: true,
      data: {
        order,
        kots,
        sessionOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      res.status(400);
      throw new Error(`Invalid order status. Allowed: ${ORDER_STATUSES.join(', ')}`);
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    const now = new Date();
    order.status = status;
    order.latestStatusAt = now;
    order.statusHistory.push({
      status,
      message: ORDER_STATUS_MESSAGES[status] || `Status updated to ${status}`,
      updatedBy: req.user?.name || 'Staff',
      timestamp: now,
    });
    await order.save();

    // Sync KOT status when relevant
    let kotStatus = null;
    if (status === 'FOOD PREPARING') kotStatus = 'Preparing';
    else if (status === 'FOOD READY') kotStatus = 'Ready';
    else if (status === 'SERVED') kotStatus = 'Served';

    if (kotStatus) {
      const kotUpdate = { status: kotStatus };
      if (kotStatus === 'Preparing') kotUpdate.startedAt = now;
      if (kotStatus === 'Ready') kotUpdate.readyAt = now;
      if (kotStatus === 'Served') kotUpdate.servedAt = now;
      await KOT.updateMany({ order: order._id }, { $set: kotUpdate });
    }

    const payload = {
      order,
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      uniqueTableId: order.uniqueTableId,
      status: order.status,
      latestStatusAt: order.latestStatusAt,
    };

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
      payload
    );
    emitToRoles(req, ['admin', 'waiter', 'kitchen'], 'kot:statusUpdated', { order });
    if (order.uniqueTableId) {
      emitToRooms(req, [`table:${order.uniqueTableId}`], 'table:orderUpdated', { order });
    }

    res.json({
      success: true,
      message: `Order ${order.orderNumber} updated to ${status}.`,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderPayment = async (req, res, next) => {
  try {
    const { paymentStatus, paymentMethod } = req.body;
    const allowedStatuses = ['Pending', 'Paid', 'Failed', 'Refunded'];
    const allowedMethods = ['Pay at Counter', 'Cash', 'Card', 'UPI'];

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found.');
    }

    if (paymentStatus) {
      if (!allowedStatuses.includes(paymentStatus)) {
        res.status(400);
        throw new Error('Invalid payment status.');
      }
      order.paymentStatus = paymentStatus;
    }

    if (paymentMethod) {
      if (!allowedMethods.includes(paymentMethod)) {
        res.status(400);
        throw new Error('Invalid payment method.');
      }
      order.paymentMethod = paymentMethod;
    }

    await order.save();

    // Ensure Bill & Payment history exist when marked Paid directly from Order Management
    if (order.paymentStatus === 'Paid') {
      let bill = await Bill.findOne({ order: order._id });
      if (!bill) {
        const billCount = await Bill.countDocuments();
        bill = await Bill.create({
          billNumber: `BILL-${billCount + 5001}`,
          order: order._id,
          table: order.table,
          tableNumber: order.tableNumber,
          items: order.items.map((it) => ({
            name: it.name,
            price: it.price,
            quantity: it.quantity,
            lineTotal: it.price * it.quantity,
          })),
          subtotal: order.subtotal,
          taxRate: order.taxRate,
          taxAmount: order.taxAmount,
          serviceChargeRate: order.serviceChargeRate,
          serviceCharge: order.serviceCharge,
          discount: 0,
          totalAmount: order.totalAmount,
          paymentStatus: 'Paid',
          generatedBy: req.user._id,
        });
      } else if (bill.paymentStatus !== 'Paid') {
        bill.paymentStatus = 'Paid';
        await bill.save();
      }

      const existingPayment = await Payment.findOne({ order: order._id, status: { $in: ['Paid', 'Completed'] } });
      if (!existingPayment) {
        await Payment.create({
          bill: bill._id,
          order: order._id,
          tableNumber: order.tableNumber,
          amount: order.totalAmount,
          method: order.paymentMethod,
          status: 'Paid',
          transactionRef: `${order.paymentMethod.replace(/\s+/g, '').toUpperCase()}-${Date.now().toString().slice(-6)}`,
          recordedBy: req.user._id,
        });
      }
    }

    emitToRooms(
      req,
      [
        'role:admin',
        'role:waiter',
        order.uniqueTableId ? `table:${order.uniqueTableId}` : null,
        `order:${order._id}`,
      ],
      'order-status-updated',
      { order }
    );

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const getAllOrders = async (req, res, next) => {
  try {
    const { status, search, paymentStatus } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (paymentStatus && paymentStatus !== 'All') filter.paymentStatus = paymentStatus;
    if (search && search.trim()) {
      const q = search.trim();
      const num = Number(q);
      filter.$or = [
        { orderNumber: new RegExp(q, 'i') },
        ...(Number.isInteger(num) ? [{ tableNumber: num }] : []),
      ];
    }

    const orders = await Order.find(filter)
      .populate('waiter', 'name employeeId')
      .sort({ createdAt: -1 })
      .limit(150);
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};
