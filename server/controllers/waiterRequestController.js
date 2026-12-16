import WaiterRequest from '../models/WaiterRequest.js';
import Table from '../models/Table.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { createTableSessionId } from '../utils/qrGenerator.js';
import { emitToRooms } from '../sockets/socketHandler.js';

const ACTIVE_STATUSES = ['Pending', 'Accepted', 'Waiter Assigned', 'In Progress'];
const ALL_STATUSES = [...ACTIVE_STATUSES, 'Completed', 'Cancelled'];

const nextRequestId = async () => {
  const count = await WaiterRequest.countDocuments();
  let seq = count + 1001;
  let candidate = `WR-${seq}`;
  while (await WaiterRequest.findOne({ requestId: candidate })) {
    seq += 1;
    candidate = `WR-${seq}`;
  }
  return candidate;
};

/**
 * Customer submits a service assistance request from their verified table QR session.
 * Prevents duplicate identical active requests while allowing distinct assistance types.
 */
export const createWaiterRequest = async (req, res, next) => {
  try {
    const { uniqueTableId, customerSessionId, requestType, message = '' } = req.body;

    if (!uniqueTableId || /^\d+$/.test(String(uniqueTableId).trim())) {
      res.status(400);
      throw new Error('Valid table QR identifier is required.');
    }

    if (!requestType || !String(requestType).trim()) {
      res.status(400);
      throw new Error('Service request type is required.');
    }

    const table = await Table.findOne({ uniqueTableId: String(uniqueTableId).trim() });
    if (!table) {
      res.status(404);
      throw new Error('Table QR code could not be verified.');
    }

    const sessionId =
      table.activeSessionId || customerSessionId || createTableSessionId();
    if (!table.activeSessionId) {
      table.activeSessionId = sessionId;
      await table.save();
    }

    // Prevent duplicate active request of the exact same type in the same session
    const existingSameType = await WaiterRequest.findOne({
      table: table._id,
      customerSessionId: sessionId,
      requestType: String(requestType).trim(),
      status: { $in: ACTIVE_STATUSES },
    }).populate('assignedStaff', 'name employeeId');

    if (existingSameType) {
      res.status(409);
      return res.json({
        success: false,
        message: `Your "${requestType}" request is already active for this table.`,
        data: existingSameType,
      });
    }

    const requestId = await nextRequestId();
    const requestDoc = await WaiterRequest.create({
      requestId,
      table: table._id,
      tableNumber: table.tableNumber,
      uniqueTableId: table.uniqueTableId,
      customerSessionId: sessionId,
      requestType: String(requestType).trim(),
      message: String(message || '').trim(),
      status: 'Pending',
    });

    await Notification.create({
      recipientRole: 'waiter',
      title: `Service Request · ${table.label}`,
      message: `${requestDoc.requestType}${requestDoc.message ? ` — "${requestDoc.message}"` : ''}`,
      type: 'waiter_request',
      tableNumber: table.tableNumber,
    });

    emitToRooms(
      req,
      ['role:admin', 'role:waiter', `table:${table.uniqueTableId}`],
      'waiter-request-created',
      requestDoc
    );

    res.status(201).json({
      success: true,
      message: 'Your request has been sent! A waiter will assist you shortly.',
      data: requestDoc,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Retrieves active and recent waiter requests for a verified table session.
 */
export const getTableWaiterRequest = async (req, res, next) => {
  try {
    const rawId = String(req.params.uniqueTableId || '').trim();
    const table = await Table.findOne({ uniqueTableId: rawId });
    if (!table) {
      res.status(404);
      throw new Error('Table not found.');
    }

    const filter = table.activeSessionId
      ? { table: table._id, customerSessionId: table.activeSessionId }
      : { table: table._id };

    const requests = await WaiterRequest.find(filter)
      .populate('assignedStaff', 'name employeeId')
      .sort({ createdAt: -1 })
      .limit(15);

    const activeRequests = requests.filter((r) => ACTIVE_STATUSES.includes(r.status));
    const activeRequest = activeRequests[0] || null;

    res.json({
      success: true,
      data: { activeRequest, activeRequests, recentRequests: requests },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllWaiterRequests = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'All' ? { status } : {};
    const requests = await WaiterRequest.find(filter)
      .populate('assignedStaff', 'name employeeId role')
      .sort({ createdAt: -1 })
      .limit(150);

    res.json({ success: true, data: requests });
  } catch (error) {
    next(error);
  }
};

export const updateWaiterRequest = async (req, res, next) => {
  try {
    const { status, assignedStaffId } = req.body;
    const requestDoc = await WaiterRequest.findById(req.params.id);
    if (!requestDoc) {
      res.status(404);
      throw new Error('Waiter request not found.');
    }

    const now = new Date();

    if (assignedStaffId !== undefined) {
      if (!assignedStaffId) {
        requestDoc.assignedStaff = null;
        requestDoc.assignedStaffName = '';
      } else {
        const staff = await User.findById(assignedStaffId).select('name role');
        if (!staff) {
          res.status(404);
          throw new Error('Assigned staff member not found.');
        }
        requestDoc.assignedStaff = staff._id;
        requestDoc.assignedStaffName = staff.name;
        if (!status && requestDoc.status === 'Pending') {
          requestDoc.status = 'Waiter Assigned';
          requestDoc.acceptedAt = requestDoc.acceptedAt || now;
        }
      }
    }

    if (status) {
      if (!ALL_STATUSES.includes(status)) {
        res.status(400);
        throw new Error('Invalid waiter request status.');
      }
      requestDoc.status = status;
      if (['Accepted', 'Waiter Assigned', 'In Progress'].includes(status)) {
        requestDoc.acceptedAt = requestDoc.acceptedAt || now;
        if (!requestDoc.assignedStaff && req.user) {
          requestDoc.assignedStaff = req.user._id;
          requestDoc.assignedStaffName = req.user.name;
        }
      }
      if (status === 'Completed') {
        requestDoc.completedAt = now;
      }
    }

    await requestDoc.save();
    await requestDoc.populate('assignedStaff', 'name employeeId role');

    const eventName = ['Completed', 'Cancelled'].includes(requestDoc.status)
      ? 'waiter-request-completed'
      : 'waiter-request-accepted';

    emitToRooms(
      req,
      ['role:admin', 'role:waiter', `table:${requestDoc.uniqueTableId}`],
      eventName,
      requestDoc
    );

    res.json({
      success: true,
      message: `Request ${requestDoc.requestId} updated to ${requestDoc.status}.`,
      data: requestDoc,
    });
  } catch (error) {
    next(error);
  }
};
