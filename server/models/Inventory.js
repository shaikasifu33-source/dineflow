import mongoose from 'mongoose';

const InventorySchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: [true, 'Ingredient name is required'],
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      default: 'Grains & Spices',
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    unit: {
      type: String,
      required: true,
      default: 'kg',
      trim: true,
    },
    reorderThreshold: {
      type: Number,
      default: 10,
      min: 0,
    },
    supplier: {
      type: String,
      default: 'Local Fresh Market',
      trim: true,
    },
    lastRestocked: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Inventory', InventorySchema);
