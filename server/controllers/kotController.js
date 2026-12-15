import KOT from '../models/KOT.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import { emitToRoles, emitToTable } from '../sockets/socketHandler.js';

export const getKOTs = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'All' ? { status } : {};
    const kots = await KOT.find(filter).sort({ createdAt: -1 }).limit(120);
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

    kot.status = status;
    if (status === 'Preparing' && !kot.startedAt) kot.startedAt = new Date();
    if (status === 'Ready' && !kot.readyAt) kot.readyAt = new Date();
    if (status === 'Served' && !kot.servedAt) kot.servedAt = new Date();
    await kot.save();

    // Derive overall Order status from all its KOTs
    const siblingKots = await KOT.find({ order: kot.order });
    const statuses = siblingKots.map((k) => k.status);
    let derivedOrderStatus = 'Pending';
    if (statuses.every((s) => s === 'Served')) {
      derivedOrderStatus = 'Served';
    } else if (statuses.some((s) => s === 'Ready')) {
      derivedOrderStatus = 'Ready';
    } else if (statuses.some((s) => s === 'Preparing')) {
      derivedOrderStatus = 'Preparing';
    }

    const order = await Order.findByIdAndUpdate(
      kot.order,
      { status: derivedOrderStatus },
      { new: true }
    );

    if (status === 'Ready') {
      await Notification.create({
        recipientRole: 'waiter',
        title: `${kot.kotNumber} Ready · Table ${String(kot.tableNumber).padStart(2, '0')}`,
        message: `Order ${kot.orderNumber} is plated and ready to serve.`,
        type: 'kot',
        tableNumber: kot.tableNumber,
      });
    }

    emitToRoles(req, ['kitchen', 'waiter', 'admin'], 'kot:statusUpdated', {
      kot,
      order,
    });
    emitToTable(req, kot.tableNumber, 'table:orderUpdated', { order, kot });

    res.json({ success: true, data: { kot, order } });
  } catch (error) {
    next(error);
  }
};
