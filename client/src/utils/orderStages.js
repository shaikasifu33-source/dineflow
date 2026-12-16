export const ORDER_STAGES_META = [
  {
    key: 'ORDER PLACED',
    label: 'Order Placed',
    message: 'Your order has been received successfully!',
  },
  {
    key: 'ORDER ACCEPTED',
    label: 'Accepted',
    message: 'The restaurant has accepted your order.',
  },
  {
    key: 'FOOD PREPARING',
    label: 'Preparing',
    message: 'Our kitchen is preparing your delicious food!',
  },
  {
    key: 'FOOD READY',
    label: 'Ready for Serving',
    message: 'Your food is ready for serving!',
  },
  {
    key: 'OUT FOR SERVING',
    label: 'Out for Serving',
    message: 'Your waiter is bringing your order to your table.',
  },
  {
    key: 'SERVED',
    label: 'Served',
    message: 'Enjoy your meal! Thank you for choosing DineFlow.',
  },
  {
    key: 'COMPLETED',
    label: 'Completed',
    message: 'Your dining experience is complete. Thank you for visiting DineFlow!',
  },
];

export const getOrderStageLabel = (statusKey) => {
  if (statusKey === 'CANCELLED') return 'Cancelled';
  const found = ORDER_STAGES_META.find((s) => s.key === statusKey);
  return found ? found.label : statusKey;
};
