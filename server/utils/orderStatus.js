export const ORDER_STAGES = [
  'ORDER PLACED',
  'ORDER ACCEPTED',
  'FOOD PREPARING',
  'FOOD READY',
  'OUT FOR SERVING',
  'SERVED',
  'COMPLETED',
];

export const ORDER_STATUSES = [...ORDER_STAGES, 'CANCELLED'];

export const ORDER_STAGE_LABELS = {
  'ORDER PLACED': 'Order Placed',
  'ORDER ACCEPTED': 'Accepted',
  'FOOD PREPARING': 'Preparing',
  'FOOD READY': 'Ready for Serving',
  'OUT FOR SERVING': 'Out for Serving',
  SERVED: 'Served',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const ORDER_STATUS_MESSAGES = {
  'ORDER PLACED': 'Your order has been received successfully!',
  'ORDER ACCEPTED': 'The restaurant has confirmed your order.',
  'FOOD PREPARING': 'Our kitchen is preparing your delicious food!',
  'FOOD READY': 'Your food is ready for serving!',
  'OUT FOR SERVING': 'Your waiter is bringing your order to your table.',
  SERVED: 'Enjoy your meal! Thank you for choosing DineFlow.',
  COMPLETED: 'Your order is completed. Thank you for dining with DineFlow!',
  CANCELLED: 'This order has been cancelled. Please contact staff for assistance.',
};

// Accept both canonical status constants and human-friendly labels
const STATUS_ALIASES = {
  'ORDER PLACED': 'ORDER PLACED',
  ACCEPTED: 'ORDER ACCEPTED',
  'ACCEPT ORDER': 'ORDER ACCEPTED',
  'ORDER CONFIRMED': 'ORDER ACCEPTED',
  'ORDER ACCEPTED': 'ORDER ACCEPTED',
  PREPARING: 'FOOD PREPARING',
  'FOOD PREPARING': 'FOOD PREPARING',
  'PREPARING YOUR FOOD': 'FOOD PREPARING',
  'READY FOR SERVING': 'FOOD READY',
  'FOOD READY': 'FOOD READY',
  'OUT FOR SERVING': 'OUT FOR SERVING',
  SERVED: 'SERVED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

export const normalizeOrderStatus = (input) => {
  if (!input || typeof input !== 'string') return null;
  const key = input.trim().toUpperCase();
  return STATUS_ALIASES[key] || null;
};

// Map KOT status transitions to Order status stages
export const KOT_TO_ORDER_STATUS = {
  Pending: 'ORDER PLACED',
  Preparing: 'FOOD PREPARING',
  Ready: 'FOOD READY',
  Served: 'SERVED',
};
