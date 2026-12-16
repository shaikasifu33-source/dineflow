import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  CreditCard,
  FileText,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldCheck,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import api from '../services/api';
import CallWaiterModal from '../components/CallWaiterModal';

const BillPage = () => {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const uniqueTableId = searchParams.get('table') || '';

  const [bill, setBill] = useState(null);
  const [order, setOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [waiterModalOpen, setWaiterModalOpen] = useState(false);

  const storedSessionId = uniqueTableId
    ? sessionStorage.getItem(`dineflow_session_${uniqueTableId}`) || ''
    : '';

  const fetchBill = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await api.get(`/bills/order/${orderId}`, {
        params: uniqueTableId ? { table: uniqueTableId } : {},
      });
      const data = res.data?.data;
      setBill(data?.bill || null);
      setOrder(data?.order || null);
      setReceipt(data?.receipt || null);
      setError('');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to generate or load your bill. Please verify your table QR code.'
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, uniqueTableId]);

  useEffect(() => {
    fetchBill();
  }, [fetchBill]);

  const tableQuery = uniqueTableId ? `?table=${encodeURIComponent(uniqueTableId)}` : '';
  const isPaid = bill?.paymentStatus === 'Paid' || order?.paymentStatus === 'Paid';

  const validatedTableObj = order
    ? {
        _id: order.table,
        tableNumber: order.tableNumber,
        uniqueTableId: order.uniqueTableId || uniqueTableId,
        label: `Table ${String(order.tableNumber).padStart(2, '0')}`,
      }
    : null;

  return (
    <div className="min-h-screen bg-cream text-charcoal pb-20">
      <header className="sticky top-0 z-40 bg-charcoal-950 text-cream border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/track/${orderId}${tableQuery}`}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-cream"
              aria-label="Back to Order Tracker"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center">
                <UtensilsCrossed className="w-4 h-4 text-cream" />
              </div>
              <div>
                <h1 className="font-display font-bold text-base sm:text-lg leading-none">
                  DINE<span className="text-gold-400">FLOW</span> Restaurant Bill
                </h1>
                <p className="text-[11px] text-cream/65 mt-0.5">
                  Itemized Table Invoice & Payment
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {validatedTableObj && (
              <button
                type="button"
                onClick={() => setWaiterModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold"
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Call Waiter</span>
              </button>
            )}
            <button
              type="button"
              onClick={fetchBill}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15"
              title="Refresh bill"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-burgundy-700/10 shadow-card-soft">
            <div className="w-10 h-10 rounded-full border-4 border-burgundy-700/20 border-t-burgundy-700 animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-charcoal/70">
              Calculating your bill from kitchen order...
            </p>
          </div>
        ) : error || !bill || !order ? (
          <div className="bg-white rounded-3xl p-8 border border-burgundy-700/20 shadow-warm text-center space-y-4">
            <XCircle className="w-12 h-12 text-burgundy-700 mx-auto" />
            <h2 className="text-xl font-bold font-display text-charcoal">Bill Unavailable</h2>
            <p className="text-sm text-charcoal/75 max-w-md mx-auto">{error}</p>
            <Link
              to={`/menu${tableQuery}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
            >
              <QrCode className="w-4 h-4" />
              <span>Back to Digital Menu</span>
            </Link>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl overflow-hidden border border-burgundy-700/15 shadow-warm"
          >
            {/* Bill Header */}
            <div className="bg-gradient-to-r from-burgundy-700 via-burgundy-900 to-charcoal-950 text-cream p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-gold-300">
                  DineFlow Restaurant
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold font-display mt-1">
                  {bill.billNumber}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
                    Table {String(bill.tableNumber).padStart(2, '0')}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-gold-400 text-charcoal text-xs font-extrabold">
                    Order {order.orderNumber}
                  </span>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${
                    isPaid
                      ? 'bg-fresh text-white'
                      : 'bg-saffron-500 text-charcoal'
                  }`}
                >
                  {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Receipt className="w-3.5 h-3.5" />}
                  <span>{isPaid ? 'PAID' : 'UNPAID · READY TO PAY'}</span>
                </span>
                <p className="text-3xl font-extrabold text-gold-300 mt-2">
                  ₹{bill.totalAmount}
                </p>
              </div>
            </div>

            {/* Item Details */}
            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal/60 mb-3">
                  Ordered Items & Quantities
                </h3>
                <div className="rounded-2xl border border-cream-200 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-cream-100 text-xs text-charcoal/70 uppercase">
                      <tr>
                        <th className="text-left px-4 py-2.5">Dish</th>
                        <th className="text-center px-3 py-2.5">Qty</th>
                        <th className="text-right px-3 py-2.5">Price</th>
                        <th className="text-right px-4 py-2.5">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-200">
                      {bill.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-3 font-semibold text-charcoal">{item.name}</td>
                          <td className="px-3 py-3 text-center font-bold text-charcoal/80">
                            {item.quantity}
                          </td>
                          <td className="px-3 py-3 text-right text-charcoal/75">₹{item.price}</td>
                          <td className="px-4 py-3 text-right font-bold text-charcoal">
                            ₹{item.lineTotal}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tax & Totals */}
              <div className="bg-cream-100 rounded-2xl p-5 border border-burgundy-700/10 space-y-2 text-sm">
                <div className="flex justify-between text-charcoal/75">
                  <span>Subtotal</span>
                  <span className="font-semibold">₹{bill.subtotal}</span>
                </div>
                <div className="flex justify-between text-charcoal/75">
                  <span>GST ({bill.taxRate || 5}%)</span>
                  <span className="font-semibold">₹{bill.taxAmount}</span>
                </div>
                <div className="flex justify-between text-charcoal/75">
                  <span>Service Charge ({bill.serviceChargeRate || 5}%)</span>
                  <span className="font-semibold">₹{bill.serviceCharge}</span>
                </div>
                {bill.discount > 0 && (
                  <div className="flex justify-between text-fresh font-semibold">
                    <span>Discount</span>
                    <span>- ₹{bill.discount}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-extrabold text-burgundy-700 pt-3 border-t border-burgundy-700/15">
                  <span>Final Payable Amount</span>
                  <span>₹{bill.totalAmount}</span>
                </div>
              </div>

              {/* Demo Payment Info */}
              {!isPaid && (
                <div className="p-4 rounded-2xl bg-saffron-500/10 border border-saffron-500/35 flex items-start gap-3 text-xs text-charcoal/85">
                  <ShieldCheck className="w-5 h-5 text-saffron-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-charcoal">
                      Simulated DineFlow QR Payment Available
                    </p>
                    <p className="mt-0.5">
                      Click <strong>Pay Now</strong> to proceed to the DineFlow Demo UPI QR checkout
                      page. No real money is transferred.
                    </p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                {isPaid ? (
                  <Link
                    to={`/receipt/${receipt?.receiptNumber || order._id}${tableQuery}`}
                    className="flex-1 py-3.5 px-5 rounded-2xl bg-fresh hover:bg-fresh-600 text-white font-bold text-sm text-center inline-flex items-center justify-center gap-2 shadow-sm"
                  >
                    <FileText className="w-4 h-4" />
                    <span>View Payment Receipt</span>
                  </Link>
                ) : order.status === 'CANCELLED' ? (
                  <div className="flex-1 py-3.5 px-5 rounded-2xl bg-burgundy-700/15 text-burgundy-900 font-bold text-sm text-center">
                    Order Cancelled — Payment Disabled
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate(`/pay/${order._id}${tableQuery}`)}
                    className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-bold text-sm shadow-warm hover:brightness-110 transition-all inline-flex items-center justify-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Pay Now · ₹{bill.totalAmount}</span>
                  </button>
                )}

                <Link
                  to={`/track/${order._id}${tableQuery}`}
                  className="py-3.5 px-5 rounded-2xl bg-charcoal text-cream font-bold text-sm text-center hover:bg-charcoal-800 transition-colors"
                >
                  Track Order Status
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </main>

      {validatedTableObj && (
        <CallWaiterModal
          isOpen={waiterModalOpen}
          onClose={() => setWaiterModalOpen(false)}
          validatedTable={validatedTableObj}
          customerSessionId={storedSessionId || order?.customerSessionId || ''}
        />
      )}
    </div>
  );
};

export default BillPage;
