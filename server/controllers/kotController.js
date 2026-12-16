import KOT from '../models/KOT.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import {
  KOT_TO_ORDER_STATUS,
  ORDER_STATUS_MESSAGES,
} from '../utils/orderStatus.js';
import {
  emitToRoles,
  emitToRooms,
} from '../sockets/socketHandler.js';

export const getKOTs = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'All' ? { status } : {};
    const kots = await KOT.find(filter)
      .populate(
        'order',
        'orderNumber status paymentStatus paymentMethod totalAmount orderDate orderTime specialInstructions createdAt kitchenConfirmed'
      )
      .sort({ createdAt: -1 })
      .limit(120);
    res.json({ success: true, data: kots });
  } catch (error) {
    next(error);
  }
};

export const updateKOTStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'Preparing', 'Ready', 'Served'];
    if (!allowed.includes(status)) {
      res.status(400);
      throw new Error('Invalid KOT status.');
    }

    const kot = await KOT.findById(req.params.id);
    if (!kot) {
      res.status(404);
      throw new Error('KOT ticket not found.');
    }

    const now = new Date();
    kot.status = status;
    if (status === 'Preparing' && !kot.startedAt) kot.startedAt = now;
    if (status === 'Ready' && !kot.readyAt) kot.readyAt = now;
    if (status === 'Served' && !kot.servedAt) kot.servedAt = now;
    await kot.save();

    // Derive overall Order status from all its KOTs
    const siblingKots = await KOT.find({ order: kot.order });
    const statuses = siblingKots.map((k) => k.status);
    let derivedOrderStatus = KOT_TO_ORDER_STATUS.Pending;
    if (statuses.every((s) => s === 'Served')) {
      derivedOrderStatus = KOT_TO_ORDER_STATUS.Served;
    } else if (statuses.some((s) => s === 'Ready')) {
      derivedOrderStatus = KOT_TO_ORDER_STATUS.Ready;
    } else if (statuses.some((s) => s === 'Preparing')) {
      derivedOrderStatus = KOT_TO_ORDER_STATUS.Preparing;
    }

    const order = await Order.findById(kot.order);
    const shouldPreserveOrderStage =
      order &&
      ((status === 'Pending' && order.status === 'ORDER ACCEPTED') ||
        (status === 'Ready' && order.status === 'OUT FOR SERVING') ||
        (status === 'Served' && order.status === 'COMPLETED'));

    if (
      order &&
      order.status !== 'CANCELLED' &&
      !shouldPreserveOrderStage &&
      order.status !== derivedOrderStatus
    ) {
      order.status = derivedOrderStatus;
      order.latestStatusAt = now;
      order.statusHistory.push({
        status: derivedOrderStatus,
        message: ORDER_STATUS_MESSAGES[derivedOrderStatus],
        updatedBy: req.user?.name || 'Kitchen Display',
        timestamp: now,
      });
      await order.save();
    }

    if (status === 'Ready') {
      await Notification.create({
        recipientRole: 'waiter',
        title: `${kot.kotNumber} Ready · Table ${String(kot.tableNumber).padStart(2, '0')}`,
        message: `Order ${kot.orderNumber} is plated and ready to serve.`,
        type: 'kot',
        tableNumber: kot.tableNumber,
      });
    }

    const orderPayload = order
      ? {
          order,
          orderId: String(order._id),
          orderNumber: order.orderNumber,
          tableNumber: order.tableNumber,
          uniqueTableId: order.uniqueTableId,
          status: order.status,
          latestStatusAt: order.latestStatusAt,
        }
      : null;

    emitToRoles(req, ['kitchen', 'waiter', 'admin'], 'kot:statusUpdated', {
      kot,
      order,
    });

    if (orderPayload) {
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
        orderPayload
      );
      if (order.uniqueTableId) {
        emitToRooms(req, [`table:${order.uniqueTableId}`], 'table:orderUpdated', { order, kot });
      }
    }

    res.json({ success: true, data: { kot, order } });
  } catch (error) {
    next(error);
  }
};
