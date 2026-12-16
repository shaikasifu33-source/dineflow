import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  FileText,
  Flame,
  PlusCircle,
  QrCode,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Truck,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import api from '../services/api';
import socket, { connectOrderSocket, connectTableSocket } from '../utils/socket';
import CallWaiterModal from '../components/CallWaiterModal';

const STAGES = [
  {
    key: 'ORDER PLACED',
    label: 'Order Placed',
    message: 'Your order has been received successfully!',
    icon: ShoppingBag,
  },
  {
    key: 'ORDER ACCEPTED',
    label: 'Accepted',
    message: 'The restaurant has accepted your order.',
    icon: CheckCircle2,
  },
  {
    key: 'FOOD PREPARING',
    label: 'Preparing',
    message: 'Our kitchen is preparing your delicious food!',
    icon: Flame,
  },
  {
    key: 'FOOD READY',
    label: 'Ready for Serving',
    message: 'Your food is ready for serving!',
    icon: ChefHat,
  },
  {
    key: 'OUT FOR SERVING',
    label: 'Out for Serving',
    message: 'Your waiter is bringing your order to your table.',
    icon: Truck,
  },
  {
    key: 'SERVED',
    label: 'Served',
    message: 'Enjoy your meal! Thank you for choosing DineFlow.',
    icon: Sparkles,
  },
  {
    key: 'COMPLETED',
    label: 'Completed',
    message: 'Your order is completed. Thank you for dining with DineFlow!',
    icon: CheckCircle2,
  },
];

const OrderTracking = () => {
  const { orderId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const uniqueTableId = searchParams.get('table') || '';

  const [order, setOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [sessionOrders, setSessionOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liveConnected, setLiveConnected] = useState(false);

  const [waiterModalOpen, setWaiterModalOpen] = useState(false);
  const [activeWaiterRequest, setActiveWaiterRequest] = useState(null);

  const storedSessionId = uniqueTableId
    ? sessionStorage.getItem(`dineflow_session_${uniqueTableId}`) || ''
    : '';

  const fetchOrder = useCallback(async () => {
    try {
      if (orderId) {
        const res = await api.get(`/orders/track/${orderId}`, {
          params: uniqueTableId ? { table: uniqueTableId } : {},
        });
        const data = res.data?.data;
        setOrder(data?.order || null);
        setReceipt(data?.receipt || null);
        setSessionOrders(data?.sessionOrders || []);
        setError('');
        return;
      }

      if (uniqueTableId) {
        const sessRes = await api.get(`/orders/session/${encodeURIComponent(uniqueTableId)}`);
        const list = sessRes.data?.data?.orders || [];
        setSessionOrders(list);
        if (list.length > 0) {
          const latest = list[0];
          const res = await api.get(`/orders/track/${latest._id}`, {
            params: { table: uniqueTableId },
          });
          const data = res.data?.data;
          setOrder(data?.order || latest);
          setReceipt(data?.receipt || null);
          setSessionOrders(data?.sessionOrders || list);
        } else {
          setOrder(null);
          setReceipt(null);
        }
        setError('');
      } else {
        setError('Please scan your table QR code to view your orders.');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load order tracking details. Make sure you scanned your table QR code.'
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, uniqueTableId]);

  useEffect(() => {
    fetchOrder();
    const pollTimer = setInterval(fetchOrder, 5000);
    return () => clearInterval(pollTimer);
  }, [fetchOrder]);

  useEffect(() => {
    if (!order?._id || !uniqueTableId) return;

    connectTableSocket(uniqueTableId);
    connectOrderSocket(order._id, uniqueTableId, storedSessionId || order.customerSessionId);
    setLiveConnected(true);

    const onOrderStatusUpdated = (payload) => {
      const updated = payload?.order;
      if (!updated) {
        fetchOrder();
        return;
      }
      if (String(updated._id) === String(order._id) || updated.orderNumber === order.orderNumber) {
        setOrder((prev) => ({ ...(prev || {}), ...updated }));
        if (updated.paymentStatus === 'Paid') {
          fetchOrder();
        }
      }
      setSessionOrders((prev) =>
        prev.map((o) =>
          String(o._id) === String(updated._id)
            ? { ...o, status: updated.status, paymentStatus: updated.paymentStatus }
            : o
        )
      );
    };

    const onConnect = () => {
      setLiveConnected(true);
      connectOrderSocket(order._id, uniqueTableId, storedSessionId || order.customerSessionId);
      fetchOrder();
    };

    const onDisconnect = () => setLiveConnected(false);

    socket.on('order-status-updated', onOrderStatusUpdated);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    return () => {
      socket.off('order-status-updated', onOrderStatusUpdated);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, [order?._id, order?.orderNumber, order?.customerSessionId, uniqueTableId, storedSessionId, fetchOrder]);

  const activeStageIndex = order
    ? STAGES.findIndex((s) => s.key === order.status)
    : 0;
  const isCancelled = order?.status === 'CANCELLED';
  const currentStageObj =
    STAGES[activeStageIndex >= 0 ? activeStageIndex : 0] || STAGES[0];

  const validatedTableObj = order?.table
    ? {
        _id: order.table._id || order.table,
        tableNumber: order.tableNumber,
        uniqueTableId: order.uniqueTableId || uniqueTableId,
        label:
          order.table.label || `Table ${String(order.tableNumber).padStart(2, '0')}`,
      }
    : uniqueTableId
    ? {
        uniqueTableId,
        tableNumber: order?.tableNumber,
        label: order?.tableNumber
          ? `Table ${String(order.tableNumber).padStart(2, '0')}`
          : 'Your Table',
      }
    : null;

  return (
    <div className="min-h-screen bg-cream text-charcoal pb-20">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-charcoal-950 text-cream border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={uniqueTableId ? `/menu?table=${encodeURIComponent(uniqueTableId)}` : '/menu'}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-cream transition-colors"
              aria-label="Back to Menu"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center">
                <UtensilsCrossed className="w-4 h-4 text-cream" />
              </div>
              <div>
                <h1 className="font-display font-bold text-base sm:text-lg leading-none">
                  DINE<span className="text-gold-400">FLOW</span> Order Tracker
                </h1>
                <p className="text-[11px] text-cream/70 mt-0.5 inline-flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      liveConnected ? 'bg-fresh animate-pulse' : 'bg-gold-400'
                    }`}
                  />
                  <span>{liveConnected ? 'Live Socket.IO Updates Active' : 'Connecting...'}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {validatedTableObj && (
              <button
                type="button"
                onClick={() => setWaiterModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-charcoal text-xs font-bold shadow-glow-amber transition-all"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{activeWaiterRequest ? `Waiter: ${activeWaiterRequest.status}` : 'Call Waiter'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={fetchOrder}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15"
              title="Refresh order status"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-burgundy-700/10 shadow-card-soft">
            <div className="w-10 h-10 rounded-full border-4 border-burgundy-700/20 border-t-burgundy-700 animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-charcoal/70">
              Loading real-time order tracker...
            </p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-3xl p-8 border border-burgundy-700/20 shadow-warm text-center space-y-4">
            <XCircle className="w-12 h-12 text-burgundy-700 mx-auto" />
            <h2 className="text-xl font-bold font-display text-charcoal">Order Not Accessible</h2>
            <p className="text-sm text-charcoal/75 max-w-md mx-auto">{error}</p>
            <Link
              to={uniqueTableId ? `/menu?table=${encodeURIComponent(uniqueTableId)}` : '/menu'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
            >
              <QrCode className="w-4 h-4" />
              <span>Return to Digital Menu</span>
            </Link>
          </div>
        ) : !order ? (
          <div className="bg-white rounded-3xl p-8 border border-burgundy-700/15 shadow-warm text-center space-y-4">
            <ShoppingBag className="w-12 h-12 text-burgundy-700/45 mx-auto" />
            <h2 className="text-xl font-bold font-display text-charcoal">No Orders Placed Yet</h2>
            <p className="text-sm text-charcoal/75 max-w-md mx-auto">
              You have not confirmed an order for this table session yet. Browse the menu to
              add dishes and complete checkout.
            </p>
            <Link
              to={uniqueTableId ? `/menu?table=${encodeURIComponent(uniqueTableId)}` : '/menu'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>Browse Digital Menu</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Multiple Session Orders Switcher */}
            {sessionOrders.length > 1 && (
              <div className="bg-white rounded-2xl p-3.5 border border-burgundy-700/10 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-charcoal/65 uppercase tracking-wider mr-1">
                  Your Table Orders:
                </span>
                {sessionOrders.map((so) => (
                  <Link
                    key={so._id}
                    to={`/track/${so._id}?table=${encodeURIComponent(uniqueTableId)}`}
                    onClick={() => setSearchParams({ table: uniqueTableId })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      String(so._id) === String(order._id)
                        ? 'bg-burgundy-700 text-cream shadow-warm'
                        : 'bg-cream-100 text-charcoal hover:bg-cream-200'
                    }`}
                  >
                    {so.orderNumber} · ₹{so.totalAmount} ({so.status})
                  </Link>
                ))}
              </div>
            )}

            {/* Hero Status Banner */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-3xl p-6 sm:p-8 text-cream shadow-2xl relative overflow-hidden ${
                isCancelled
                  ? 'bg-gradient-to-br from-burgundy-900 to-charcoal-950'
                  : 'bg-gradient-to-br from-burgundy-700 via-burgundy-900 to-charcoal-950'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-gold-400 text-charcoal text-xs font-extrabold">
                      {order.orderNumber}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/15 text-cream text-xs font-bold">
                      Table {String(order.tableNumber).padStart(2, '0')}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/10 text-gold-300 text-xs font-semibold">
                      Placed {order.orderDate} · {order.orderTime}
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-bold font-display">
                    {isCancelled ? 'Order Cancelled' : currentStageObj.label}
                  </h2>
                  <p className="text-sm text-cream/85 max-w-xl">
                    {isCancelled
                      ? 'This order was cancelled. Please contact our staff or call a waiter for assistance.'
                      : currentStageObj.message}
                  </p>
                </div>

                <div className="bg-black/25 border border-white/15 rounded-2xl px-5 py-3.5 text-left md:text-right shrink-0">
                  <p className="text-[11px] uppercase tracking-wider text-gold-300 font-bold">
                    Latest Update
                  </p>
                  <p className="text-sm font-bold text-cream mt-0.5">
                    {new Date(order.latestStatusAt || order.updatedAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </p>
                  <p className="text-xs text-cream/70 mt-1">
                    Payment: <strong className="text-gold-300">{order.paymentStatus}</strong> ({order.paymentMethod})
                  </p>
                </div>
              </div>
            </motion.section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Animated Order Progress Tracker */}
              <section className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-burgundy-700/10 shadow-card-soft space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold font-display text-charcoal">
                    Live Kitchen & Service Progress
                  </h3>
                  <span className="text-xs font-bold text-burgundy-700 bg-burgundy-50 px-3 py-1 rounded-full">
                    {order.status}
                  </span>
                </div>

                {isCancelled ? (
                  <div className="p-5 rounded-2xl bg-burgundy-700/10 border border-burgundy-700/25 text-burgundy-900 text-sm font-medium">
                    Order was marked as Cancelled. Tap <strong>Call Waiter</strong> above if you need assistance.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {STAGES.map((stage, idx) => {
                      const StageIcon = stage.icon;
                      const isDone =
                        idx < activeStageIndex ||
                        order.status === 'COMPLETED' ||
                        (order.status === 'SERVED' && stage.key === 'SERVED');
                      const isCurrent =
                        idx === activeStageIndex && order.status !== 'COMPLETED';
                      const historyEntry = [...(order.statusHistory || [])]
                        .reverse()
                        .find((h) => h.status === stage.key);

                      return (
                        <div key={stage.key} className="relative flex gap-4 pb-6 last:pb-0">
                          {/* Vertical connector line */}
                          {idx < STAGES.length - 1 && (
                            <div
                              className={`absolute left-5 top-10 bottom-0 w-0.5 transition-colors duration-500 ${
                                idx < activeStageIndex ? 'bg-fresh' : 'bg-cream-300'
                              }`}
                            />
                          )}

                          {/* Animated status node */}
                          <motion.div
                            animate={isCurrent ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                            transition={
                              isCurrent ? { repeat: Infinity, duration: 1.8 } : { duration: 0.3 }
                            }
                            className={`relative z-10 w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border-2 transition-all ${
                              isDone
                                ? 'bg-fresh border-fresh text-white shadow-sm'
                                : isCurrent
                                ? 'bg-saffron-500 border-gold-400 text-charcoal shadow-glow-amber'
                                : 'bg-cream-100 border-cream-300 text-charcoal/40'
                            }`}
                          >
                            {isDone ? (
                              <Check className="w-5 h-5" />
                            ) : (
                              <StageIcon className="w-5 h-5" />
                            )}
                          </motion.div>

                          <div className="flex-1 pt-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p
                                className={`text-sm font-bold ${
                                  isDone || isCurrent ? 'text-charcoal' : 'text-charcoal/45'
                                }`}
                              >
                                {stage.label}
                              </p>
                              {historyEntry?.timestamp && (
                                <span className="text-[11px] font-semibold text-charcoal/55 inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {new Date(historyEntry.timestamp).toLocaleTimeString('en-IN', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-xs mt-0.5 ${
                                isCurrent
                                  ? 'text-burgundy-700 font-semibold'
                                  : isDone
                                  ? 'text-charcoal/70'
                                  : 'text-charcoal/40'
                              }`}
                            >
                              {stage.message}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Order Summary & Actions */}
              <aside className="lg:col-span-5 space-y-5">
                <div className="bg-white rounded-3xl p-6 border border-burgundy-700/10 shadow-card-soft space-y-4">
                  <div className="flex items-center gap-2 border-b border-cream-200 pb-3">
                    <Receipt className="w-5 h-5 text-burgundy-700" />
                    <h3 className="text-lg font-bold font-display text-charcoal">Order Summary</h3>
                  </div>

                  <div className="space-y-2.5">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex items-start justify-between gap-3 text-sm">
                        <div>
                          <p className="font-semibold text-charcoal">
                            {it.quantity}× {it.name}
                          </p>
                          {(it.customization || it.specialInstructions) && (
                            <p className="text-[11px] text-charcoal/60">
                              {[it.customization, it.specialInstructions].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-charcoal shrink-0">
                          ₹{it.price * it.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.specialInstructions && (
                    <div className="p-3 rounded-xl bg-cream-100 border border-burgundy-700/10 text-xs text-charcoal/80">
                      <strong>Instructions:</strong> {order.specialInstructions}
                    </div>
                  )}

                  <div className="border-t border-cream-200 pt-3 space-y-1.5 text-xs text-charcoal/75">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>₹{order.subtotal}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST ({order.taxRate || 5}%)</span>
                      <span>₹{order.taxAmount || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Service Charge ({order.serviceChargeRate || 5}%)</span>
                      <span>₹{order.serviceCharge || 0}</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-burgundy-700 pt-2 border-t border-cream-200">
                      <span>Final Total</span>
                      <span>₹{order.totalAmount}</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                  {order.paymentStatus === 'Paid' ? (
                    <Link
                      to={`/receipt/${receipt?.receiptNumber || order._id}${
                        uniqueTableId ? `?table=${encodeURIComponent(uniqueTableId)}` : ''
                      }`}
                      className="w-full py-3.5 px-4 rounded-2xl bg-fresh hover:bg-fresh-600 text-white font-bold text-sm shadow-sm transition-all inline-flex items-center justify-center gap-2"
                    >
                      <FileText className="w-4 h-4" />
                      <span>View Payment Receipt</span>
                    </Link>
                  ) : !isCancelled ? (
                    <div className="space-y-2.5">
                      {order.paymentStatus === 'CASH PENDING' && (
                        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs">
                          <p className="font-extrabold uppercase tracking-wider">
                            Payment Status: CASH PENDING
                          </p>
                          <p className="mt-0.5">
                            Please pay ₹{order.totalAmount} in cash at the counter or to your
                            waiter. Your paid receipt will unlock after staff confirms receipt.
                          </p>
                        </div>
                      )}
                      <Link
                        to={`/pay/${order._id}${
                          uniqueTableId ? `?table=${encodeURIComponent(uniqueTableId)}` : ''
                        }`}
                        className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-saffron-500 to-amber-500 text-charcoal font-extrabold text-sm shadow-glow-amber hover:brightness-105 transition-all inline-flex items-center justify-center gap-2"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>
                          {order.paymentStatus === 'CASH PENDING'
                            ? `Switch to Online / Demo Payment · ₹${order.totalAmount}`
                            : `Complete Payment · ₹${order.totalAmount}`}
                        </span>
                      </Link>
                    </div>
                  ) : null}

                  <Link
                    to={uniqueTableId ? `/menu?table=${encodeURIComponent(uniqueTableId)}` : '/menu'}
                    className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-bold text-sm shadow-warm hover:brightness-110 transition-all inline-flex items-center justify-center gap-2"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Order More Dishes</span>
                  </Link>

                  {validatedTableObj && (
                    <button
                      type="button"
                      onClick={() => setWaiterModalOpen(true)}
                      className="w-full py-3.5 px-4 rounded-2xl bg-charcoal text-cream font-bold text-sm hover:bg-charcoal-800 transition-all inline-flex items-center justify-center gap-2"
                    >
                      <Bell className="w-4 h-4 text-gold-400" />
                      <span>
                        {activeWaiterRequest
                          ? `Waiter Request (${activeWaiterRequest.status})`
                          : '🔔 Call Waiter for Assistance'}
                      </span>
                    </button>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </main>

      {validatedTableObj && (
        <CallWaiterModal
          isOpen={waiterModalOpen}
          onClose={() => setWaiterModalOpen(false)}
          validatedTable={validatedTableObj}
          customerSessionId={storedSessionId || order?.customerSessionId || ''}
          onActiveRequestChange={setActiveWaiterRequest}
        />
      )}
    </div>
  );
};

export default OrderTracking;
