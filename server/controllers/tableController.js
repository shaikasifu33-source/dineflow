import Table from '../models/Table.js';
import { generateTableQR } from '../utils/qrGenerator.js';
import { emitToRoles } from '../sockets/socketHandler.js';

const formatLabel = (num) => `Table ${String(num).padStart(2, '0')}`;

/**
 * Public endpoint to validate a scanned QR table number against MongoDB.
 */
export const verifyTableByNumber = async (req, res, next) => {
  try {
    const num = Number(req.params.tableNumber);
    if (!Number.isInteger(num) || num < 1) {
      res.status(400);
      throw new Error('Invalid table number in QR code.');
    }

    const table = await Table.findOne({ tableNumber: num }).select(
      'tableNumber label capacity status qrVersion'
    );
    if (!table) {
      res.status(404);
      throw new Error(`Table ${num} does not exist at DineFlow.`);
    }

    res.json({ success: true, data: table });
  } catch (error) {
    next(error);
  }
};

export const getTables = async (req, res, next) => {
  try {
    const tables = await Table.find()
      .populate('currentOrder', 'orderNumber status subtotal items')
      .sort({ tableNumber: 1 });
    res.json({ success: true, data: tables });
  } catch (error) {
    next(error);
  }
};

export const createTable = async (req, res, next) => {
  try {
    const { tableNumber, capacity = 4 } = req.body;
    const num = Number(tableNumber);
    if (!Number.isInteger(num) || num < 1) {
      res.status(400);
      throw new Error('Valid positive table number is required.');
    }

    const exists = await Table.findOne({ tableNumber: num });
    if (exists) {
      res.status(400);
      throw new Error(`Table ${num} already exists.`);
    }

    const qrData = await generateTableQR(num, 1);

    const table = await Table.create({
      tableNumber: num,
      label: formatLabel(num),
      capacity: Number(capacity) || 4,
      status: 'Available',
      ...qrData,
    });

    emitToRoles(req, ['admin', 'waiter'], 'table:updated', table);
    res.status(201).json({ success: true, data: table });
  } catch (error) {
    next(error);
  }
};

export const updateTable = async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      res.status(404);
      throw new Error('Table not found.');
    }

    const { capacity, status, label } = req.body;
    if (capacity !== undefined) table.capacity = Number(capacity);
    if (status !== undefined) table.status = status;
    if (label !== undefined) table.label = label.trim();

    await table.save();
    emitToRoles(req, ['admin', 'waiter'], 'table:updated', table);
    res.json({ success: true, data: table });
  } catch (error) {
    next(error);
  }
};

export const regenerateTableQR = async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      res.status(404);
      throw new Error('Table not found.');
    }

    const nextVersion = (table.qrVersion || 0) + 1;
    const qrData = await generateTableQR(table.tableNumber, nextVersion);

    table.qrTargetUrl = qrData.qrTargetUrl;
    table.qrCodeDataUrl = qrData.qrCodeDataUrl;
    table.qrVersion = qrData.qrVersion;
    table.qrGeneratedAt = qrData.qrGeneratedAt;

    await table.save();
    res.json({
      success: true,
      message: `QR code regenerated (v${nextVersion}) for ${table.label}.`,
      data: table,
    });
  } catch (error) {
    next(error);
  }
};

export const updateTableStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['Available', 'Reserved', 'Occupied', 'Billing', 'Cleaning'];
    if (!allowed.includes(status)) {
      res.status(400);
      throw new Error('Invalid table status.');
    }

    const table = await Table.findById(req.params.id);
    if (!table) {
      res.status(404);
      throw new Error('Table not found.');
    }

    table.status = status;
    if (status === 'Available') {
      table.currentOrder = null;
    }

    await table.save();
    emitToRoles(req, ['admin', 'waiter'], 'table:updated', table);
    res.json({ success: true, data: table });
  } catch (error) {
    next(error);
  }
};

export const deleteTable = async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      res.status(404);
      throw new Error('Table not found.');
    }
    if (table.status === 'Occupied' || table.status === 'Billing') {
      res.status(400);
      throw new Error('Cannot delete an occupied or billing table.');
    }

    await table.deleteOne();
    emitToRoles(req, ['admin', 'waiter'], 'table:updated', { deletedId: req.params.id });
    res.json({ success: true, message: 'Table deleted.' });
  } catch (error) {
    next(error);
  }
};
