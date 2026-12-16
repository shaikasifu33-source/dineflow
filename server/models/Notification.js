import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema(
  {
    recipientRole: {
      type: String,
      enum: ['waiter', 'kitchen', 'admin', 'customer', 'all'],
      default: 'all',
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['order', 'kot', 'table', 'reservation', 'inventory', 'billing', 'payment', 'waiter_request'],
      default: 'order',
    },
    tableNumber: {
      type: Number,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Notification', NotificationSchema);
