import mongoose from 'mongoose';
import { ORDER_STATUSES } from '../utils/orderStatus.js';

const OrderItemSchema = new mongoose.Schema(
  {
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    isVeg: {
      type: Boolean,
      default: true,
    },
    customization: {
      type: String,
      default: '',
    },
    specialInstructions: {
      type: String,
      default: '',
    },
  },
  { _id: false }
);

const StatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
    },
    message: {
      type: String,
      default: '',
    },
    updatedBy: {
      type: String,
      default: 'System',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: true,
      index: true,
    },
    tableNumber: {
      type: Number,
      required: true,
      index: true,
    },
    uniqueTableId: {
      type: String,
      default: '',
      index: true,
    },
    customerSessionId: {
      type: String,
      default: '',
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    waiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    items: {
      type: [OrderItemSchema],
      validate: [(v) => Array.isArray(v) && v.length > 0, 'Order must contain at least one item'],
    },
    specialInstructions: {
      type: String,
      trim: true,
      default: '',
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    taxRate: {
      type: Number,
      default: 5,
    },
    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    serviceChargeRate: {
      type: Number,
      default: 5,
    },
    serviceCharge: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    orderDate: {
      type: String,
      default: '',
    },
    orderTime: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'ORDER PLACED',
      index: true,
    },
    statusHistory: {
      type: [StatusHistorySchema],
      default: [],
    },
    latestStatusAt: {
      type: Date,
      default: Date.now,
    },
    paymentMethod: {
      type: String,
      enum: [
        'Pay at Counter',
        'Cash',
        'Cash at Counter',
        'Card',
        'UPI',
        'UPI QR Code',
        'UPI ID',
        'Dummy UPI',
        'Demo Payment',
      ],
      default: 'Pay at Counter',
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'CASH PENDING', 'Paid', 'Failed', 'Cancelled', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    kitchenConfirmed: {
      type: Boolean,
      default: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      default: '',
      index: true,
    },
    source: {
      type: String,
      enum: ['qr', 'waiter'],
      default: 'qr',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Order', OrderSchema);
