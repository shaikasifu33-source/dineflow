import mongoose from 'mongoose';

const TableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: Number,
      required: [true, 'Table number is required'],
      unique: true,
      min: 1,
    },
    uniqueTableId: {
      type: String,
      required: [true, 'Unique table QR identifier is required'],
      unique: true,
      trim: true,
      index: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
      default: 4,
    },
    status: {
      type: String,
      enum: ['Available', 'Reserved', 'Occupied', 'Billing', 'Cleaning'],
      default: 'Available',
      index: true,
    },
    activeSessionId: {
      type: String,
      default: null,
    },
    qrTargetUrl: {
      type: String,
      default: '',
    },
    qrCodeDataUrl: {
      type: String,
      default: '',
    },
    qrVersion: {
      type: Number,
      default: 1,
    },
    qrGeneratedAt: {
      type: Date,
      default: null,
    },
    currentOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Table', TableSchema);
