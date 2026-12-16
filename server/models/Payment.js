import mongoose from 'mongoose';

const PaymentSchema = new mongoose.Schema(
  {
    bill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bill',
      required: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    orderNumber: {
      type: String,
      default: '',
    },
    tableNumber: {
      type: Number,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    method: {
      type: String,
      enum: [
        'Cash',
        'Cash at Counter',
        'Pay at Counter',
        'Card',
        'UPI',
        'UPI QR Code',
        'UPI ID',
        'Dummy UPI',
        'Demo Payment',
      ],
      required: true,
      index: true,
    },
    paymentLabel: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'CASH PENDING', 'Paid', 'Failed', 'Cancelled', 'Refunded', 'Completed'],
      default: 'Paid',
      index: true,
    },
    isSimulated: {
      type: Boolean,
      default: false,
      index: true,
    },
    upiId: {
      type: String,
      default: '',
    },
    transactionRef: {
      type: String,
      default: '',
    },
    receiptNumber: {
      type: String,
      default: '',
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', PaymentSchema);
