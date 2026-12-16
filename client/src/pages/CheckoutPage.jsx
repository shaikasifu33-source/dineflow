import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import api from '../services/api';
import { resolveFoodImage } from '../utils/imageUrl';

const generateCheckoutToken = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `chk-${crypto.randomUUID()}`;
  }
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const CheckoutPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawTableParam = searchParams.get('table') || '';
  const tableQuery = rawTableParam ? `?table=${encodeURIComponent(rawTableParam)}` : '';

  const cartStorageKey = rawTableParam
    ? `dineflow_cart_${rawTableParam}`
    : 'dineflow_cart_preview';
  const notesStorageKey = rawTableParam
    ? `dineflow_notes_${rawTableParam}`
    : 'dineflow_notes_preview';
  const checkoutTokenKey = `dineflow_checkout_token_${rawTableParam || 'preview'}`;

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(cartStorageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [orderNotes, setOrderNotes] = useState(() => {
    try {
      return localStorage.getItem(notesStorageKey) || '';
    } catch {
      return '';
    }
  });

  const [validatedTable, setValidatedTable] = useState(null);
  const [checkingTable, setCheckingTable] = useState(Boolean(rawTableParam));
  const [tableError, setTableError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart, cartStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(notesStorageKey, orderNotes);
    } catch {
      // Ignore storage quota issues
    }
  }, [orderNotes, notesStorageKey]);

  useEffect(() => {
    if (!rawTableParam) {
      setValidatedTable(null);
      setCheckingTable(false);
      setTableError(
        'No dining table QR code detected. Please scan the QR code on your table to confirm an order.'
      );
      return;
    }

    const verifyTable = async () => {
      setCheckingTable(true);
      setTableError('');
      try {
        const res = await api.get(`/tables/verify/${encodeURIComponent(rawTableParam)}`);
        const tbl = res.data?.data;
        setValidatedTable(tbl);
        if (tbl?.customerSessionId) {
          sessionStorage.setItem(
            `dineflow_session_${tbl.uniqueTableId}`,
            tbl.customerSessionId
          );
        }
      } catch (err) {
        setValidatedTable(null);
        setTableError(
          err.response?.data?.message ||
            'Invalid or unrecognized table QR code. Please scan your table QR code again.'
        );
      } finally {
        setCheckingTable(false);
      }
    };

    verifyTable();
  }, [rawTableParam]);

  const updateCartQty = (key, delta) => {
    setCart((prev) =>
      prev
        .map((entry) => (entry.key === key ? { ...entry, qty: entry.qty + delta } : entry))
        .filter((entry) => entry.qty > 0)
    );
  };

  const removeFromCart = (key) => {
    setCart((prev) => prev.filter((entry) => entry.key !== key));
  };

  const totals = useMemo(() => {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const taxAmount = Math.round((subtotal * 5) / 100);
    const serviceCharge = Math.round((subtotal * 5) / 100);
    const finalTotal = subtotal + taxAmount + serviceCharge;
    return { count, subtotal, taxAmount, serviceCharge, finalTotal };
  }, [cart]);

  const handleConfirmOrder = async () => {
    setError('');
    if (submitting) return;

    if (cart.length === 0) {
      setError('Cannot confirm an order with an empty cart. Please add food items first.');
      return;
    }

    if (!validatedTable) {
      setError('A verified table QR code is required before confirming your order.');
      return;
    }

    setSubmitting(true);
    try {
      let idempotencyKey = sessionStorage.getItem(checkoutTokenKey);
      if (!idempotencyKey) {
        idempotencyKey = generateCheckoutToken();
        sessionStorage.setItem(checkoutTokenKey, idempotencyKey);
      }

      const res = await api.post('/orders/qr', {
        uniqueTableId: validatedTable.uniqueTableId,
        customerSessionId:
          sessionStorage.getItem(`dineflow_session_${validatedTable.uniqueTableId}`) ||
          validatedTable.customerSessionId,
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          quantity: c.qty,
          customization: c.customization || '',
          specialInstructions: c.note || '',
        })),
        specialInstructions: orderNotes.trim(),
        paymentMethod: 'Pay at Counter',
        idempotencyKey,
        deferKitchenDispatch: true,
      });

      const createdOrder = res.data?.data?.order;
      if (!createdOrder?._id) {
        throw new Error('Order could not be initialized. Please try again.');
      }

      navigate(
        `/pay/${createdOrder._id}?table=${encodeURIComponent(validatedTable.uniqueTableId)}`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to confirm your order. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream text-charcoal pb-16">
      <header className="sticky top-0 z-40 bg-charcoal-950 text-cream border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/menu${tableQuery}`}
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
                  DineFlow Restaurant · Checkout
                </h1>
                <p className="text-[11px] text-gold-300 mt-0.5">
                  Review your table order before selecting payment
                </p>
              </div>
            </div>
          </div>

          {validatedTable && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-burgundy-700 border border-gold-400/40 text-xs font-bold text-gold-300">
              <Lock className="w-3 h-3" />
              <span>{validatedTable.label}</span>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {checkingTable ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-burgundy-700/10 shadow-card-soft">
            <Loader2 className="w-8 h-8 animate-spin text-burgundy-700 mx-auto mb-3" />
            <p className="text-sm font-semibold text-charcoal/70">
              Verifying your table QR code...
            </p>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* Restaurant & Table Header Card */}
            <section className="rounded-3xl bg-gradient-to-r from-burgundy-700 via-burgundy-900 to-charcoal-950 text-cream p-6 sm:p-7 shadow-warm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-gold-300">
                  DineFlow Restaurant
                </p>
                <h2 className="text-2xl font-bold font-display mt-1">
                  {validatedTable
                    ? `Table ${String(validatedTable.tableNumber).padStart(2, '0')} Order Checkout`
                    : 'Table Verification Required'}
                </h2>
                <p className="text-xs text-cream/80 mt-1">
                  {validatedTable
                    ? `Verified via QR (${validatedTable.label} · ${validatedTable.capacity} Seats)`
                    : 'Scan your table QR code to attach your order to your table.'}
                </p>
              </div>

              <div className="bg-black/25 border border-white/15 rounded-2xl px-5 py-3 text-left sm:text-right shrink-0">
                <p className="text-[11px] uppercase tracking-wider text-gold-300 font-bold">
                  Payable Amount
                </p>
                <p className="text-3xl font-extrabold text-white">₹{totals.finalTotal}</p>
              </div>
            </section>

            {tableError && (
              <div className="rounded-2xl bg-burgundy-700/10 border border-burgundy-700/30 p-4 flex items-start gap-3 text-xs text-burgundy-900">
                <AlertTriangle className="w-5 h-5 text-burgundy-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Table QR Not Verified</p>
                  <p className="mt-0.5">{tableError}</p>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-2xl bg-burgundy-700/15 border border-burgundy-700/35 p-4 text-xs font-semibold text-burgundy-900 flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-burgundy-700 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Empty Cart State */}
            {cart.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-burgundy-700/10 shadow-card-soft space-y-4">
                <ShoppingBag className="w-12 h-12 text-burgundy-700/40 mx-auto" />
                <h3 className="text-xl font-bold font-display text-charcoal">
                  Your Cart is Empty
                </h3>
                <p className="text-sm text-charcoal/70 max-w-md mx-auto">
                  You cannot confirm an order with an empty cart. Return to the DineFlow digital
                  menu to add dishes first.
                </p>
                <Link
                  to={`/menu${tableQuery}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-burgundy-700 text-cream text-sm font-bold shadow-warm hover:bg-burgundy-800 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Menu</span>
                </Link>
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-burgundy-700/15 shadow-card-soft space-y-6">
                <div className="flex items-center justify-between border-b border-cream-200 pb-3">
                  <h3 className="text-lg font-bold font-display text-charcoal">
                    Ordered Food Items ({totals.count})
                  </h3>
                  <span className="text-xs font-bold text-burgundy-700 bg-burgundy-50 px-3 py-1 rounded-full">
                    {validatedTable ? validatedTable.label : 'QR Required'}
                  </span>
                </div>

                {/* Items List */}
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-cream-100/70 border border-burgundy-700/10"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={resolveFoodImage(item.image)}
                          alt={item.name}
                          className="w-14 h-14 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-charcoal truncate">{item.name}</p>
                          <p className="text-xs text-charcoal/70 mt-0.5">
                            ₹{item.price} × {item.qty} ={' '}
                            <strong className="text-burgundy-700">
                              ₹{item.price * item.qty}
                            </strong>
                          </p>
                          {(item.customization || item.note) && (
                            <p className="text-[11px] text-charcoal/60 truncate mt-0.5">
                              {[item.customization, item.note].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="w-7 h-7 rounded-lg bg-white border border-burgundy-700/15 flex items-center justify-center hover:bg-burgundy-700 hover:text-cream"
                        >
                          {item.qty === 1 ? (
                            <Trash2 className="w-3.5 h-3.5" />
                          ) : (
                            <Minus className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span className="w-6 text-center text-xs font-bold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="w-7 h-7 rounded-lg bg-burgundy-700 text-cream flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cooking Instructions */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-1.5">
                    Special Kitchen Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="e.g., Serve starters first, less spicy, extra napkins..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm text-charcoal resize-none focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                  />
                </div>

                {/* Bill Breakdown */}
                <div className="bg-cream-100 rounded-2xl p-5 border border-burgundy-700/10 space-y-2 text-sm">
                  <div className="flex justify-between text-charcoal/75">
                    <span>Subtotal</span>
                    <span className="font-semibold">₹{totals.subtotal}</span>
                  </div>
                  <div className="flex justify-between text-charcoal/75">
                    <span>Applicable Taxes (GST 5%)</span>
                    <span className="font-semibold">₹{totals.taxAmount}</span>
                  </div>
                  <div className="flex justify-between text-charcoal/75">
                    <span>Service Charge (5%)</span>
                    <span className="font-semibold">₹{totals.serviceCharge}</span>
                  </div>
                  <div className="flex justify-between text-lg font-extrabold text-burgundy-700 pt-3 border-t border-burgundy-700/15">
                    <span>Final Payable Amount</span>
                    <span>₹{totals.finalTotal}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
                  <Link
                    to={`/menu${tableQuery}`}
                    className="sm:w-1/3 py-3.5 px-5 rounded-2xl bg-cream-200 hover:bg-cream-300 text-charcoal font-bold text-sm text-center inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Menu</span>
                  </Link>

                  <button
                    type="button"
                    disabled={submitting || !validatedTable || cart.length === 0}
                    onClick={handleConfirmOrder}
                    className="sm:w-2/3 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-extrabold text-sm shadow-warm hover:brightness-110 disabled:opacity-50 transition-all inline-flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Validating Order...</span>
                      </>
                    ) : validatedTable ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirm Order & Proceed to Payment · ₹{totals.finalTotal}</span>
                        <CreditCard className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <QrCode className="w-4 h-4" />
                        <span>Scan Table QR to Confirm Order</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default CheckoutPage;
