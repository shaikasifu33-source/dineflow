import mongoose from 'mongoose';

const ReceiptItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const ReceiptSchema = new mongoose.Schema(
  {
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    transactionRef: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true,
    },
    bill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bill',
      required: true,
      unique: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: true,
    },
    orderNumber: {
      type: String,
      required: true,
      index: true,
    },
    billNumber: {
      type: String,
      required: true,
    },
    tableNumber: {
      type: Number,
      required: true,
    },
    uniqueTableId: {
      type: String,
      default: '',
      index: true,
    },
    restaurantName: {
      type: String,
      default: 'DineFlow Restaurant',
    },
    items: {
      type: [ReceiptItemSchema],
      required: true,
    },
    subtotal: { type: Number, required: true, min: 0 },
    taxRate: { type: Number, default: 5 },
    taxAmount: { type: Number, required: true, min: 0 },
    serviceChargeRate: { type: Number, default: 5 },
    serviceCharge: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      default: 'Dummy UPI / Demo Payment',
    },
    paymentStatus: {
      type: String,
      default: 'SUCCESSFUL – DEMO PAYMENT',
    },
    upiId: {
      type: String,
      default: 'dineflow@upi',
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
    paidAt: {
      type: Date,
      default: Date.now,
    },
    thankYouMessage: {
      type: String,
      default: 'Thank you for dining at DineFlow Restaurant! We look forward to serving you again.',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Receipt', ReceiptSchema);
