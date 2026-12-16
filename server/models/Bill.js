import mongoose from 'mongoose';

const BillItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const BillSchema = new mongoose.Schema(
  {
    billNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
    },
    orderNumber: {
      type: String,
      default: '',
      index: true,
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
    uniqueTableId: {
      type: String,
      default: '',
      index: true,
    },
    items: {
      type: [BillItemSchema],
      required: true,
    },
    subtotal: { type: Number, required: true, min: 0 },
    taxRate: { type: Number, default: 5 }, // 5% GST
    taxAmount: { type: Number, required: true, min: 0 },
    serviceChargeRate: { type: Number, default: 5 }, // 5% Service Charge
    serviceCharge: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Paid'],
      default: 'Unpaid',
      index: true,
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Bill', BillSchema);
