import PDFDocument from 'pdfkit';
import Table from '../models/Table.js';
import {
  createTableSessionId,
  createUniqueTableId,
  generateTableQR,
  syncTableQrIfNeeded,
} from '../utils/qrGenerator.js';
import { emitToRoles, emitToTable } from '../sockets/socketHandler.js';

const formatLabel = (num) => `Table ${String(num).padStart(2, '0')}`;

/**
 * Public endpoint to validate a scanned QR uniqueTableId against MongoDB.
 * Rejects predictable numeric IDs to prevent table manipulation.
 */
export const verifyTableByUniqueId = async (req, res, next) => {
  try {
    const rawId = String(req.params.uniqueTableId || '').trim();
    if (!rawId || /^\d+$/.test(rawId)) {
      res.status(400);
      throw new Error(
        'Invalid or tampered table QR identifier. Please scan the official QR code on your dining table.'
      );
    }

    const table = await Table.findOne({ uniqueTableId: rawId });
    if (!table) {
      res.status(404);
      throw new Error('Table QR code not recognized. Please scan a valid DineFlow table QR code.');
    }

    // Ensure an active dining session ID exists for this table
    if (!table.activeSessionId) {
      table.activeSessionId = createTableSessionId();
      await table.save();
    }

    res.json({
      success: true,
      data: {
        _id: table._id,
        tableNumber: table.tableNumber,
        uniqueTableId: table.uniqueTableId,
        label: table.label,
        capacity: table.capacity,
        status: table.status,
        qrVersion: table.qrVersion,
        customerSessionId: table.activeSessionId,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTables = async (req, res, next) => {
  try {
    const tables = await Table.find()
      .populate('currentOrder', 'orderNumber status subtotal totalAmount items paymentStatus')
      .sort({ tableNumber: 1 });
    await Promise.all(tables.map((tbl) => syncTableQrIfNeeded(tbl)));
    res.json({ success: true, data: tables });
  } catch (error) {
    next(error);
  }
};

export const createTable = async (req, res, next) => {
  try {
    const { tableNumber, capacity = 4, label } = req.body;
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

    const uniqueTableId = createUniqueTableId(num);
    const qrData = await generateTableQR(uniqueTableId, 1);

    const table = await Table.create({
      tableNumber: num,
      label: label?.trim() || formatLabel(num),
      capacity: Math.max(1, Number(capacity) || 4),
      status: 'Available',
      ...qrData,
    });

    emitToRoles(req, ['admin', 'waiter'], 'table-status-updated', table);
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

    const { tableNumber, capacity, status, label } = req.body;
    if (tableNumber !== undefined && Number(tableNumber) !== table.tableNumber) {
      const num = Number(tableNumber);
      if (!Number.isInteger(num) || num < 1) {
        res.status(400);
        throw new Error('Valid positive table number is required.');
      }
      const conflict = await Table.findOne({ tableNumber: num, _id: { $ne: table._id } });
      if (conflict) {
        res.status(400);
        throw new Error(`Table ${num} already exists.`);
      }
      table.tableNumber = num;
      if (label === undefined) {
        table.label = formatLabel(num);
      }
    }
    if (capacity !== undefined) table.capacity = Math.max(1, Number(capacity));
    if (status !== undefined) {
      table.status = status;
      if (status === 'Available') {
        table.currentOrder = null;
        table.activeSessionId = null;
      }
    }
    if (label !== undefined && label.trim()) table.label = label.trim();

    await table.save();
    emitToRoles(req, ['admin', 'waiter'], 'table-status-updated', table);
    emitToRoles(req, ['admin', 'waiter'], 'table:updated', table);
    emitToTable(req, table.uniqueTableId, 'table-status-updated', table);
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
    const newUniqueId = createUniqueTableId(table.tableNumber);
    const qrData = await generateTableQR(newUniqueId, nextVersion);

    table.uniqueTableId = qrData.uniqueTableId;
    table.qrTargetUrl = qrData.qrTargetUrl;
    table.qrCodeDataUrl = qrData.qrCodeDataUrl;
    table.qrVersion = qrData.qrVersion;
    table.qrGeneratedAt = qrData.qrGeneratedAt;
    table.activeSessionId = null;

    await table.save();
    emitToRoles(req, ['admin', 'waiter'], 'table-status-updated', table);
    emitToRoles(req, ['admin', 'waiter'], 'table:updated', table);

    res.json({
      success: true,
      message: `New unique QR code generated (v${nextVersion}) for ${table.label}.`,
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
      table.activeSessionId = null;
    } else if (status === 'Occupied' && !table.activeSessionId) {
      table.activeSessionId = createTableSessionId();
    }

    await table.save();
    emitToRoles(req, ['admin', 'waiter'], 'table-status-updated', table);
    emitToRoles(req, ['admin', 'waiter'], 'table:updated', table);
    emitToTable(req, table.uniqueTableId, 'table-status-updated', table);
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
    emitToRoles(req, ['admin', 'waiter'], 'table-status-updated', { deletedId: req.params.id });
    emitToRoles(req, ['admin', 'waiter'], 'table:updated', { deletedId: req.params.id });
    res.json({ success: true, message: 'Table deleted.' });
  } catch (error) {
    next(error);
  }
};

/**
 * Generates and streams a printable A4 PDF containing all restaurant table QR codes.
 */
export const downloadAllQRCodesPdf = async (req, res, next) => {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 });
    if (tables.length === 0) {
      res.status(404);
      throw new Error('No tables found to export.');
    }
    await Promise.all(tables.map((tbl) => syncTableQrIfNeeded(tbl)));

    const doc = new PDFDocument({ size: 'A4', margin: 36 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="dineflow-table-qr-codes.pdf"'
    );
    doc.pipe(res);

    const pageWidth = doc.page.width;
    const margin = 36;
    const colGap = 20;
    const rowGap = 20;
    const cardW = (pageWidth - margin * 2 - colGap) / 2;
    const cardH = 320;
    const startYFirstPage = 86;
    const startYNextPage = 44;

    const drawHeader = () => {
      doc
        .font('Helvetica-Bold')
        .fontSize(20)
        .fillColor('#641E35')
        .text('DINEFLOW — TABLE QR CODES', margin, 30, { align: 'center' });
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#555555')
        .text(
          'Print and place each unique QR tent card on its matching restaurant table.',
          margin,
          55,
          { align: 'center' }
        );
    };

    drawHeader();

    tables.forEach((tbl, index) => {
      const slot = index % 4;
      if (index > 0 && slot === 0) {
        doc.addPage();
      }

      const col = slot % 2;
      const row = Math.floor(slot / 2);
      const baseTop = index < 4 ? startYFirstPage : startYNextPage;
      const x = margin + col * (cardW + colGap);
      const y = baseTop + row * (cardH + rowGap);

      // Card container
      doc
        .roundedRect(x, y, cardW, cardH, 14)
        .fillAndStroke('#FFF7EC', '#641E35');

      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .fillColor('#641E35')
        .text('DINEFLOW', x, y + 16, { width: cardW, align: 'center' });

      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#EA6B1D')
        .text('AUTHENTIC INDIAN DINING', x, y + 34, { width: cardW, align: 'center' });

      if (tbl.qrCodeDataUrl && tbl.qrCodeDataUrl.includes(',')) {
        const base64 = tbl.qrCodeDataUrl.split(',')[1];
        const imgBuf = Buffer.from(base64, 'base64');
        const qrSize = 165;
        doc.image(imgBuf, x + (cardW - qrSize) / 2, y + 54, {
          width: qrSize,
          height: qrSize,
        });
      }

      doc
        .font('Helvetica-Bold')
        .fontSize(18)
        .fillColor('#202124')
        .text(tbl.label, x, y + 230, { width: cardW, align: 'center' });

      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#641E35')
        .text(`Seats: ${tbl.capacity}  ·  ID: ${tbl.uniqueTableId}`, x + 10, y + 256, {
          width: cardW - 20,
          align: 'center',
        });

      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#444444')
        .text('Scan QR Code to View Menu & Order', x + 10, y + 280, {
          width: cardW - 20,
          align: 'center',
        });
    });

    doc.end();
  } catch (error) {
    next(error);
  }
};
