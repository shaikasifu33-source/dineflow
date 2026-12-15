import mongoose from 'mongoose';

const ReservationSchema = new mongoose.Schema(
  {
    confirmationCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    date: {
      type: String,
      required: [true, 'Reservation date is required'],
      index: true,
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      index: true,
    },
    guests: {
      type: Number,
      required: [true, 'Party size is required'],
      min: 1,
      max: 20,
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: true,
    },
    tableNumber: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Seated', 'Cancelled', 'Completed'],
      default: 'Confirmed',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

ReservationSchema.index({ table: 1, date: 1, timeSlot: 1 });

export default mongoose.model('Reservation', ReservationSchema);
