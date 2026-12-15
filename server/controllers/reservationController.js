import Reservation from '../models/Reservation.js';
import Table from '../models/Table.js';
import { emitToRoles } from '../sockets/socketHandler.js';

const generateConfirmationCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DFR-${suffix}`;
};

export const checkAvailability = async (req, res, next) => {
  try {
    const { date, timeSlot, guests = 2 } = req.query;
    if (!date || !timeSlot) {
      res.status(400);
      throw new Error('Date and timeSlot are required.');
    }

    const booked = await Reservation.find({
      date,
      timeSlot,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    }).select('table');

    const bookedIds = new Set(booked.map((b) => String(b.table)));
    const allTables = await Table.find({ capacity: { $gte: Number(guests) } }).sort({
      capacity: 1,
      tableNumber: 1,
    });

    const available = allTables.filter((t) => !bookedIds.has(String(t._id)));
    res.json({ success: true, data: available });
  } catch (error) {
    next(error);
  }
};

export const createReservation = async (req, res, next) => {
  try {
    const { customerName, phone, email = '', date, timeSlot, guests, notes = '' } = req.body;
    if (!customerName || !phone || !date || !timeSlot || !guests) {
      res.status(400);
      throw new Error('Name, phone, date, time slot, and party size are required.');
    }

    const booked = await Reservation.find({
      date,
      timeSlot,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    }).select('table');

    const bookedIds = new Set(booked.map((b) => String(b.table)));
    const candidateTables = await Table.find({
      capacity: { $gte: Number(guests) },
    }).sort({ capacity: 1, tableNumber: 1 });

    const assignedTable = candidateTables.find((t) => !bookedIds.has(String(t._id)));
    if (!assignedTable) {
      res.status(409);
      throw new Error(
        'No tables available for that party size at the selected date and time slot.'
      );
    }

    let confirmationCode = generateConfirmationCode();
    while (await Reservation.findOne({ confirmationCode })) {
      confirmationCode = generateConfirmationCode();
    }

    const reservation = await Reservation.create({
      confirmationCode,
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      date,
      timeSlot,
      guests: Number(guests),
      table: assignedTable._id,
      tableNumber: assignedTable.tableNumber,
      status: 'Confirmed',
      notes: notes.trim(),
    });

    emitToRoles(req, ['admin', 'waiter'], 'reservation:created', reservation);

    res.status(201).json({
      success: true,
      message: 'Table reservation confirmed!',
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};

export const getReservationByCode = async (req, res, next) => {
  try {
    const reservation = await Reservation.findOne({
      confirmationCode: req.params.code.trim().toUpperCase(),
    });
    if (!reservation) {
      res.status(404);
      throw new Error('Reservation not found for this confirmation code.');
    }
    res.json({ success: true, data: reservation });
  } catch (error) {
    next(error);
  }
};

export const cancelReservationByCode = async (req, res, next) => {
  try {
    const reservation = await Reservation.findOne({
      confirmationCode: req.params.code.trim().toUpperCase(),
    });
    if (!reservation) {
      res.status(404);
      throw new Error('Reservation not found.');
    }
    if (reservation.status === 'Seated' || reservation.status === 'Completed') {
      res.status(400);
      throw new Error('Cannot cancel an already seated or completed reservation.');
    }

    reservation.status = 'Cancelled';
    await reservation.save();

    emitToRoles(req, ['admin', 'waiter'], 'reservation:updated', reservation);
    res.json({ success: true, message: 'Reservation cancelled.', data: reservation });
  } catch (error) {
    next(error);
  }
};

export const getAllReservations = async (req, res, next) => {
  try {
    const reservations = await Reservation.find().sort({ date: -1, createdAt: -1 });
    res.json({ success: true, data: reservations });
  } catch (error) {
    next(error);
  }
};

export const updateReservationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'Confirmed', 'Seated', 'Cancelled', 'Completed'];
    if (!allowed.includes(status)) {
      res.status(400);
      throw new Error('Invalid reservation status.');
    }

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      res.status(404);
      throw new Error('Reservation not found.');
    }

    reservation.status = status;
    await reservation.save();

    if (status === 'Seated') {
      const table = await Table.findByIdAndUpdate(
        reservation.table,
        { status: 'Occupied' },
        { new: true }
      );
      if (table) emitToRoles(req, ['admin', 'waiter'], 'table:updated', table);
    }

    emitToRoles(req, ['admin', 'waiter'], 'reservation:updated', reservation);
    res.json({ success: true, data: reservation });
  } catch (error) {
    next(error);
  }
};
