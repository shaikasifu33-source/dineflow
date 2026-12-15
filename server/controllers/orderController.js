import Order from '../models/Order.js';
import KOT from '../models/KOT.js';
import Table from '../models/Table.js';
import MenuItem from '../models/MenuItem.js';
import Notification from '../models/Notification.js';
import { emitToRoles, emitToTable } from '../sockets/socketHandler.js';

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

/**
 * Shared order + automatic KOT creation helper used by both QR customers and Waiters.
 */
const processTableOrder = async ({
  req,
  tableNumber,
  rawItems,
  specialInstructions = '',
  source = 'qr',
  waiterId = null,
  customerId = null,
}) => {
  const tableNum = Number(tableNumber);
  const table = await Table.findOne({ tableNumber: tableNum });
  if (!table) {
    const err = new Error(`Table ${tableNumber} does not exist.`);
    err.statusCode = 404;
    throw err;
  }

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    const err = new Error('Please add at least one dish to place an order.');
    err.statusCode = 400;
    throw err;
  }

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

    const quantity = Math.max(1, Number(entry.quantity || entry.qty || 1));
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

  // Check if the table already has an active open order to append to
  let order = null;
  if (table.currentOrder) {
    order = await Order.findById(table.currentOrder);
    if (order && ['Completed', 'Cancelled', 'Billed'].includes(order.status)) {
      order = null;
    }
  }

  const batchSubtotal = verifiedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if (order) {
    order.items.push(...verifiedItems);
    order.subtotal += batchSubtotal;
    if (specialInstructions.trim()) {
      order.specialInstructions = order.specialInstructions
        ? `${order.specialInstructions} | ${specialInstructions.trim()}`
        : specialInstructions.trim();
    }
    if (order.status === 'Served' || order.status === 'Ready') {
      order.status = 'Pending';
    }
    await order.save();
  } else {
    const orderNumber = await nextCode(Order, 'orderNumber', 'ORD');
    order = await Order.create({
      orderNumber,
      table: table._id,
      tableNumber: table.tableNumber,
      customer: customerId,
      waiter: waiterId,
      items: verifiedItems,
      specialInstructions: specialInstructions.trim(),
      subtotal: batchSubtotal,
      status: 'Pending',
      source,
    });
  }

  // Mark table Occupied & link active order
  table.status = 'Occupied';
  table.currentOrder = order._id;
  await table.save();

  // Automatically generate a Kitchen Order Ticket (KOT) for this batch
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
    title: `New ${kot.kotNumber} · ${table.label}`,
    message: `${verifiedItems.length} dish line(s) received (${source.toUpperCase()}).`,
    type: 'kot',
    tableNumber: table.tableNumber,
  });

  emitToRoles(req, ['kitchen', 'waiter', 'admin'], 'order:created', { order, kot });
  emitToRoles(req, ['kitchen'], 'kot:created', kot);
  emitToRoles(req, ['waiter', 'admin'], 'table:updated', table);
  emitToTable(req, table.tableNumber, 'table:orderUpdated', { order, kot });

  return { order, kot, table };
};

export const placeQrOrder = async (req, res, next) => {
  try {
    const { tableNumber, items, specialInstructions } = req.body;
    const result = await processTableOrder({
      req,
      tableNumber,
      rawItems: items,
      specialInstructions,
      source: 'qr',
    });

    res.status(201).json({
      success: true,
      message: `Order ${result.order.orderNumber} (${result.kot.kotNumber}) sent to DineFlow Kitchen!`,
      data: result,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

export const placeWaiterOrder = async (req, res, next) => {
  try {
    const { tableNumber, items, specialInstructions } = req.body;
    const result = await processTableOrder({
      req,
      tableNumber,
      rawItems: items,
      specialInstructions,
      source: 'waiter',
      waiterId: req.user._id,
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

export const getTableActiveOrder = async (req, res, next) => {
  try {
    const tableNum = Number(req.params.tableNumber);
    const table = await Table.findOne({ tableNumber: tableNum });
    if (!table) {
      res.status(404);
      throw new Error('Table not found.');
    }

    if (!table.currentOrder) {
      return res.json({ success: true, data: { order: null, kots: [] } });
    }

    const order = await Order.findById(table.currentOrder);
    const kots = order
      ? await KOT.find({ order: order._id }).sort({ createdAt: -1 })
      : [];

    res.json({ success: true, data: { order, kots } });
  } catch (error) {
    next(error);
  }
};

export const getAllOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'All' ? { status } : {};
    const orders = await Order.find(filter)
      .populate('waiter', 'name employeeId')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};
