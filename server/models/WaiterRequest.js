import mongoose from 'mongoose';

const WaiterRequestSchema = new mongoose.Schema(
  {
    requestId: {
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
      required: true,
      trim: true,
    },
    customerSessionId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    requestType: {
      type: String,
      enum: [
        'Call Waiter',
        'Request Water',
        'Extra Plates',
        'Cutlery',
        'Tissue',
        'Request Bill',
        'Other Assistance',
        'Need assistance',
        'Need drinking water',
        'Need extra plates or spoons',
        'Need cutlery',
        'Need menu assistance',
        'Need bill',
        'Other assistance',
      ],
      required: [true, 'Request type is required'],
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedStaffName: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Waiter Assigned', 'In Progress', 'Completed', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('WaiterRequest', WaiterRequestSchema);
