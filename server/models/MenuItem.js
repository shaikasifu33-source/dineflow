import mongoose from 'mongoose';

const MenuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Dish name is required'],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price in INR is required'],
      min: [1, 'Price must be positive'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      required: [true, 'Food image path is required'],
      trim: true,
    },
    isVeg: {
      type: Boolean,
      default: true,
      index: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    prepTime: {
      type: String,
      default: '15 min',
    },
    spiceLevel: {
      type: String,
      enum: ['Mild', 'Medium', 'Spicy', 'Extra Spicy', 'Sweet', 'Cooling'],
      default: 'Medium',
    },
    isSignature: {
      type: Boolean,
      default: false,
    },
    isRecommended: {
      type: Boolean,
      default: false,
    },
    isTodaySpecial: {
      type: Boolean,
      default: false,
      index: true,
    },
    orderCount: {
      type: Number,
      default: 0,
    },
    customizations: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.model('MenuItem', MenuItemSchema);
