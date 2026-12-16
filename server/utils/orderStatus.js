export const ORDER_STAGES = [
  'ORDER PLACED',
  'ORDER ACCEPTED',
  'FOOD PREPARING',
  'FOOD READY',
  'OUT FOR SERVING',
  'SERVED',
];

export const ORDER_STATUSES = [...ORDER_STAGES, 'CANCELLED'];

export const ORDER_STATUS_MESSAGES = {
  'ORDER PLACED': 'Your order has been received successfully!',
  'ORDER ACCEPTED': 'The restaurant has accepted your order.',
  'FOOD PREPARING': 'Our kitchen is preparing your delicious food!',
  'FOOD READY': 'Your food is ready!',
  'OUT FOR SERVING': 'Your waiter is bringing your order.',
  SERVED: 'Enjoy your meal! Thank you for choosing DineFlow.',
  CANCELLED: 'This order has been cancelled. Please contact staff for assistance.',
};

// Map KOT status transitions to Order status stages
export const KOT_TO_ORDER_STATUS = {
  Pending: 'ORDER PLACED',
  Preparing: 'FOOD PREPARING',
  Ready: 'FOOD READY',
  Served: 'SERVED',
};
