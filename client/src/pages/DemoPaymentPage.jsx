import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import api from '../services/api';
import socket, { connectOrderSocket, connectTableSocket } from '../utils/socket';

const PAYMENT_OPTIONS = [
  {
    id: 'upi_qr',
    title: 'UPI QR Code',
    subtitle: 'Scan restaurant UPI QR',
    icon: QrCode,
  },
  {
    id: 'upi_id',
    title: 'UPI ID',
    subtitle: 'Pay via UPI handle',
    icon: Smartphone,
  },
  {
    id: 'cash',
    title: 'Cash at Counter',
    subtitle: 'Pay cash to staff',
    icon: Banknote,
  },
  {
    id: 'demo',
    title: 'Demo Payment',
    subtitle: 'Project simulation',
    icon: Sparkles,
  },
];

const DemoPaymentPage = () => {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const uniqueTableId = searchParams.get('table') || '';
  const tableQuery = uniqueTableId ? `?table=${encodeURIComponent(uniqueTableId)}` : '';

  const [checkout, setCheckout] = useState(null);
  const [alreadyPaidData, setAlreadyPaidData] = useState(null);
  const [selectedOption, setSelectedOption] = useState('upi_qr');
  const [upiRefInput, setUpiRefInput] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null); // { type: 'pending' | 'failed' | 'cancelled', title, message, method, ref }
  const [error, setError] = useState('');

  const clearCartStorage = useCallback(() => {
    const tableKey = uniqueTableId || 'preview';
    try {
      localStorage.removeItem(`dineflow_cart_${tableKey}`);
      localStorage.removeItem(`dineflow_notes_${tableKey}`);
      sessionStorage.removeItem(`dineflow_checkout_token_${tableKey}`);
    } catch {
      // Ignore storage errors
    }
  }, [uniqueTableId]);

  const loadCheckout = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/payments/demo/initiate', {
        orderId,
        uniqueTableId,
      });
      const data = res.data?.data || null;
      setCheckout(data);
      setAlreadyPaidData(null);

      const latest = data?.latestPayment;
      const ordStatus = data?.order?.paymentStatus;
      if (ordStatus === 'Pending' && latest && latest.status === 'Pending') {
        setSelectedOption(latest.method === 'UPI ID' ? 'upi_id' : 'upi_qr');
        setStatusBanner({
          type: 'pending',
          title: 'Payment Pending Verification',
          message:
            'Your UPI payment reference has been submitted and is awaiting confirmation from DineFlow staff.',
          method: latest.method,
          ref: latest.transactionRef,
        });
      } else if (ordStatus === 'Failed') {
        setStatusBanner({
          type: 'failed',
          title: 'Payment Failed',
          message:
            'The previous payment attempt failed. No money was transferred. Choose a payment option below to retry.',
          method: latest?.method || 'Demo Payment',
        });
      } else if (ordStatus === 'Cancelled') {
        setStatusBanner({
          type: 'cancelled',
          title: 'Payment Cancelled',
          message:
            'Payment was cancelled before completion. No transaction occurred. You can retry anytime.',
          method: latest?.method || 'Demo Payment',
        });
      } else {
        setStatusBanner(null);
      }
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.alreadyPaid) {
        clearCartStorage();
        setAlreadyPaidData(err.response.data.data || null);
        setCheckout(null);
      } else {
        setError(
          err.response?.data?.message ||
            'Unable to initialize DineFlow payment screen.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, uniqueTableId, clearCartStorage]);

  useEffect(() => {
    loadCheckout();
  }, [loadCheckout]);

  // Listen for live staff verification when payment is Pending
  useEffect(() => {
    if (!checkout?.order?._id || !uniqueTableId) return;

    const storedSession = sessionStorage.getItem(`dineflow_session_${uniqueTableId}`) || '';
    connectTableSocket(uniqueTableId);
    connectOrderSocket(
      checkout.order._id,
      uniqueTableId,
      storedSession || checkout.order.customerSessionId
    );

    const onPaymentVerified = (payload) => {
      if (String(payload?.order?._id) === String(checkout.order._id)) {
        clearCartStorage();
        navigate(`/track/${checkout.order._id}${tableQuery}`, { replace: true });
      }
    };

    socket.on('payment:verified', onPaymentVerified);
    socket.on('bill:paid', onPaymentVerified);

    let pollTimer = null;
    if (statusBanner?.type === 'pending') {
      pollTimer = setInterval(async () => {
        try {
          const res = await api.get(`/bills/order/${checkout.order._id}`, {
            params: uniqueTableId ? { table: uniqueTableId } : {},
          });
          if (res.data?.data?.order?.paymentStatus === 'Paid') {
            clearCartStorage();
            navigate(`/track/${checkout.order._id}${tableQuery}`, { replace: true });
          }
        } catch {
          // Ignore polling error
        }
      }, 4000);
    }

    return () => {
      socket.off('payment:verified', onPaymentVerified);
      socket.off('bill:paid', onPaymentVerified);
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [checkout?.order?._id, checkout?.order?.customerSessionId, uniqueTableId, statusBanner?.type, clearCartStorage, navigate, tableQuery]);

  const handleCopyUpiId = async () => {
    if (!checkout?.upiId) return;
    try {
      await navigator.clipboard.writeText(checkout.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleSubmitUpiForVerification = async (methodName) => {
    if (!orderId || processing) return;
    setProcessing(true);
    setError('');
    try {
      const res = await api.post('/payments/upi/submit', {
        orderId,
        uniqueTableId,
        method: methodName,
        transactionRef: upiRefInput.trim(),
      });
      const payment = res.data?.data?.payment;
      setStatusBanner({
        type: 'pending',
        title: 'Payment Pending Verification',
        message:
          'Your UPI submission has been sent to DineFlow staff. This page will automatically redirect as soon as staff verifies receipt.',
        method: methodName,
        ref: payment?.transactionRef || '',
      });
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.alreadyPaid) {
        clearCartStorage();
        setAlreadyPaidData(err.response.data.data || null);
      } else {
        setError(err.response?.data?.message || 'Failed to submit UPI payment.');
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmCashAtCounter = async () => {
    if (!orderId || processing) return;
    setProcessing(true);
    setError('');
    try {
      await api.post('/payments/cash/confirm', {
        orderId,
        uniqueTableId,
      });
      clearCartStorage();
      navigate(`/track/${orderId}${tableQuery}`, { replace: true });
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.alreadyPaid) {
        clearCartStorage();
        setAlreadyPaidData(err.response.data.data || null);
      } else {
        setError(err.response?.data?.message || 'Failed to confirm Cash at Counter order.');
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulateSuccess = async () => {
    if (!orderId || processing) return;
    setProcessing(true);
    setError('');
    try {
      await api.post('/payments/demo/simulate', {
        orderId,
        uniqueTableId,
      });
      clearCartStorage();
      navigate(`/track/${orderId}${tableQuery}`, { replace: true });
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.alreadyPaid) {
        clearCartStorage();
        setAlreadyPaidData(err.response.data.data || null);
      } else {
        setError(
          err.response?.data?.message ||
            'Simulated payment failed backend validation. Please try again.'
        );
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulateFailure = async () => {
    if (!orderId || processing) return;
    setProcessing(true);
    setError('');
    try {
      const methodLabel =
        PAYMENT_OPTIONS.find((o) => o.id === selectedOption)?.title || 'Demo Payment';
      const res = await api.post('/payments/demo/fail', {
        orderId,
        uniqueTableId,
        method: methodLabel,
      });
      setStatusBanner({
        type: 'failed',
        title: 'Payment Failed',
        message:
          res.data?.data?.message ||
          'Payment failed. No money was transferred. Please retry or choose another method.',
        method: methodLabel,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not record failed payment.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelPayment = async () => {
    if (!orderId || processing) return;
    setProcessing(true);
    setError('');
    try {
      const methodLabel =
        PAYMENT_OPTIONS.find((o) => o.id === selectedOption)?.title || 'Demo Payment';
      const res = await api.post('/payments/demo/cancel', {
        orderId,
        uniqueTableId,
        method: methodLabel,
      });
      setStatusBanner({
        type: 'cancelled',
        title: 'Payment Cancelled',
        message:
          res.data?.data?.message ||
          'Payment was cancelled. No transaction occurred. You can retry anytime.',
        method: methodLabel,
      });
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.alreadyPaid) {
        clearCartStorage();
        setAlreadyPaidData(err.response.data.data || null);
      } else {
        setStatusBanner({
          type: 'cancelled',
          title: 'Payment Cancelled',
          message: 'Payment cancelled. No money was transferred.',
        });
      }
    } finally {
      setProcessing(false);
    }
  };

  const activeOptionMeta = PAYMENT_OPTIONS.find((o) => o.id === selectedOption);

  return (
    <div className="min-h-screen bg-cream text-charcoal pb-16">
      <header className="sticky top-0 z-40 bg-charcoal-950 text-cream border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/checkout${tableQuery}`}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-cream"
              aria-label="Back to Checkout"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center">
                <UtensilsCrossed className="w-4 h-4 text-cream" />
              </div>
              <div>
                <h1 className="font-display font-bold text-base sm:text-lg leading-none">
                  DineFlow Payment Selection
                </h1>
                <p className="text-[11px] text-gold-300 mt-0.5">
                  Choose how you want to pay for your order
                </p>
              </div>
            </div>
          </div>

          {checkout?.order?.orderNumber && (
            <span className="px-3 py-1 rounded-full bg-gold-400 text-charcoal text-xs font-extrabold">
              {checkout.order.orderNumber}
            </span>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-burgundy-700/10 shadow-card-soft">
            <Loader2 className="w-8 h-8 animate-spin text-burgundy-700 mx-auto mb-3" />
            <p className="text-sm font-semibold text-charcoal/70">
              Loading DineFlow payment options...
            </p>
          </div>
        ) : alreadyPaidData ? (
          <div className="bg-white rounded-3xl p-8 border border-fresh/40 shadow-warm text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-fresh mx-auto" />
            <h2 className="text-2xl font-bold font-display text-charcoal">
              Payment Completed
            </h2>
            <p className="text-sm text-charcoal/75 max-w-md mx-auto">
              Payment for Order <strong>{alreadyPaidData.order?.orderNumber}</strong> has
              already been confirmed. Duplicate payments are blocked.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to={`/track/${orderId}${tableQuery}`}
                className="px-5 py-3 rounded-xl bg-burgundy-700 text-cream text-sm font-bold"
              >
                Track Order Live
              </Link>
              <Link
                to={`/receipt/${alreadyPaidData.receipt?.receiptNumber || orderId}${tableQuery}`}
                className="px-5 py-3 rounded-xl bg-fresh text-white text-sm font-bold inline-flex items-center gap-2"
              >
                <FileText className="w-4 h-4" />
                <span>View Payment Receipt</span>
              </Link>
            </div>
          </div>
        ) : error && !checkout ? (
          <div className="bg-white rounded-3xl p-8 border border-burgundy-700/20 shadow-warm text-center space-y-4">
            <XCircle className="w-12 h-12 text-burgundy-700 mx-auto" />
            <h2 className="text-xl font-bold font-display text-charcoal">
              Unable to Load Payment Options
            </h2>
            <p className="text-sm text-charcoal/75">{error}</p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={loadCheckout}
                className="px-4 py-2.5 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
              >
                Try Again
              </button>
              <Link
                to={`/menu${tableQuery}`}
                className="px-4 py-2.5 rounded-xl bg-cream-200 text-charcoal text-xs font-bold"
              >
                Back to Menu
              </Link>
            </div>
          </div>
        ) : checkout ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl overflow-hidden border border-burgundy-700/15 shadow-2xl"
          >
            {/* Order & Amount Summary Banner */}
            <div className="bg-gradient-to-br from-burgundy-700 via-burgundy-900 to-charcoal-950 text-cream p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gold-300">
                    {checkout.restaurantName}
                  </p>
                  <h2 className="text-2xl font-bold font-display mt-1">
                    Table {String(checkout.order.tableNumber).padStart(2, '0')} ·{' '}
                    {checkout.order.orderNumber}
                  </h2>
                  <p className="text-xs text-cream/75 mt-1">
                    Bill Ref: {checkout.bill.billNumber} · Selected:{' '}
                    <strong className="text-gold-300">{activeOptionMeta?.title}</strong>
                  </p>
                </div>

                <div className="bg-black/30 border border-white/15 rounded-2xl px-5 py-3 text-left sm:text-right">
                  <p className="text-[11px] uppercase tracking-wider text-gold-300 font-bold">
                    Total Payable
                  </p>
                  <p className="text-3xl font-extrabold text-white">
                    ₹{checkout.bill.totalAmount}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {error && (
                <div className="p-3.5 rounded-2xl bg-burgundy-700/15 border border-burgundy-700/35 text-xs font-semibold text-burgundy-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-burgundy-700 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Payment Status Banners (Pending / Failed / Cancelled) */}
              {statusBanner && (
                <div
                  className={`p-4 rounded-2xl border space-y-3 ${
                    statusBanner.type === 'pending'
                      ? 'bg-amber-50 border-amber-400 text-amber-950'
                      : 'bg-burgundy-700/10 border-burgundy-700/30 text-burgundy-950'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {statusBanner.type === 'pending' ? (
                      <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5 animate-pulse" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-burgundy-700 shrink-0 mt-0.5" />
                    )}
                    <div className="text-xs space-y-1">
                      <p className="font-extrabold uppercase tracking-wider">
                        {statusBanner.title}
                        {statusBanner.method ? ` · ${statusBanner.method}` : ''}
                      </p>
                      <p>{statusBanner.message}</p>
                      {statusBanner.ref && (
                        <p className="font-mono font-bold">
                          Reference: {statusBanner.ref}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {statusBanner.type !== 'pending' && (
                      <button
                        type="button"
                        onClick={() => setStatusBanner(null)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry Payment</span>
                      </button>
                    )}
                    {statusBanner.type === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setStatusBanner(null);
                            setSelectedOption('demo');
                          }}
                          className="px-3.5 py-2 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold"
                        >
                          Use Demo Payment Instead
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelPayment}
                          disabled={processing}
                          className="px-3.5 py-2 rounded-xl bg-white border border-charcoal/15 text-charcoal text-xs font-bold"
                        >
                          Cancel Pending Payment
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* 4 Payment Options Selector */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-charcoal/60 mb-3">
                  Select Payment Method
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = selectedOption === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedOption(opt.id);
                          setError('');
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all flex flex-col gap-1.5 ${
                          active
                            ? 'bg-burgundy-700 text-cream border-burgundy-700 shadow-warm'
                            : 'bg-cream-100/80 hover:bg-cream-200/70 text-charcoal border-burgundy-700/15'
                        }`}
                      >
                        <Icon
                          className={`w-5 h-5 ${
                            active ? 'text-gold-300' : 'text-burgundy-700'
                          }`}
                        />
                        <span className="text-xs font-extrabold leading-tight">
                          {opt.title}
                        </span>
                        <span
                          className={`text-[10px] leading-tight ${
                            active ? 'text-cream/80' : 'text-charcoal/60'
                          }`}
                        >
                          {opt.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* OPTION 1: UPI QR CODE */}
              {selectedOption === 'upi_qr' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-amber-50 border border-amber-400 text-amber-950 p-3.5 flex items-start gap-2.5 text-xs">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">
                        Demonstration UPI QR Code — Verification Required
                      </p>
                      <p className="mt-0.5">
                        This QR encodes standard UPI payment details for{' '}
                        <strong>{checkout.restaurantName}</strong> ({checkout.upiId}). Because
                        no automated bank gateway is linked, payment is marked{' '}
                        <strong>Paid</strong> only after staff verifies receipt. For instant
                        project testing, choose <strong>Demo Payment</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="bg-cream-100 rounded-3xl p-6 border-2 border-dashed border-burgundy-700/25 flex flex-col items-center text-center space-y-4">
                    <div className="bg-white p-4 rounded-2xl shadow-card-soft border-2 border-gold-400">
                      <img
                        src={checkout.qrCodeDataUrl}
                        alt="DineFlow UPI Payment QR Code"
                        className="w-52 h-52 object-contain"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-charcoal">
                        {checkout.restaurantName} · ₹{checkout.bill.totalAmount}
                      </p>
                      <p className="text-[11px] text-charcoal/70">
                        Order Reference: <strong>{checkout.order.orderNumber}</strong> (
                        {checkout.bill.billNumber})
                      </p>
                      <div className="inline-flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-xl border border-burgundy-700/15">
                        <span className="text-xs font-extrabold font-mono text-burgundy-700">
                          {checkout.upiId}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyUpiId}
                          className="text-[11px] font-bold text-charcoal/70 hover:text-burgundy-700 inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>

                    <a
                      href={checkout.upiUri}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-burgundy-700/20 text-xs font-bold text-burgundy-700 hover:bg-burgundy-50"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open in UPI App</span>
                    </a>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65">
                      UPI Transaction / UTR Reference (Optional)
                    </label>
                    <input
                      type="text"
                      value={upiRefInput}
                      onChange={(e) => setUpiRefInput(e.target.value)}
                      placeholder="e.g., 432198765432"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleSubmitUpiForVerification('UPI QR Code')}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-extrabold text-sm shadow-warm hover:brightness-110 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    {processing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Clock className="w-4 h-4" />
                    )}
                    <span>I Have Paid via UPI QR — Submit for Verification</span>
                  </button>
                </div>
              )}

              {/* OPTION 2: UPI ID */}
              {selectedOption === 'upi_id' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-cream-100 p-5 border border-burgundy-700/15 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-charcoal/60">
                        Restaurant Demonstration UPI ID
                      </span>
                      <span className="text-xs font-bold text-burgundy-700">
                        Amount: ₹{checkout.bill.totalAmount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-burgundy-700/15">
                      <div>
                        <p className="font-mono font-extrabold text-base text-burgundy-700">
                          {checkout.upiId}
                        </p>
                        <p className="text-[11px] text-charcoal/65 mt-0.5">
                          Payee: {checkout.restaurantName} · Ref: {checkout.order.orderNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyUpiId}
                        className="px-3 py-1.5 rounded-lg bg-cream-200 hover:bg-burgundy-700 hover:text-cream text-xs font-bold inline-flex items-center gap-1 transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedUpi ? 'Copied' : 'Copy ID'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-charcoal/70">
                      Send ₹{checkout.bill.totalAmount} to the UPI ID above and submit your
                      transaction reference. Staff will verify receipt before marking it Paid.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65">
                      Enter UPI Transaction / UTR Number (Optional)
                    </label>
                    <input
                      type="text"
                      value={upiRefInput}
                      onChange={(e) => setUpiRefInput(e.target.value)}
                      placeholder="e.g., UTR1234567890"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleSubmitUpiForVerification('UPI ID')}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-extrabold text-sm shadow-warm hover:brightness-110 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    {processing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Clock className="w-4 h-4" />
                    )}
                    <span>Submit UPI ID Payment for Verification</span>
                  </button>
                </div>
              )}

              {/* OPTION 3: CASH AT COUNTER */}
              {selectedOption === 'cash' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-cream-100 p-5 border border-burgundy-700/15 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <Banknote className="w-5 h-5 text-burgundy-700" />
                      <h3 className="font-bold text-base text-charcoal">
                        Pay Cash at Counter
                      </h3>
                    </div>
                    <p className="text-xs text-charcoal/75 leading-relaxed">
                      Your order will be sent straight to the <strong>DineFlow Kitchen</strong>{' '}
                      immediately. Your payment status will be marked{' '}
                      <strong className="text-amber-800">CASH PENDING</strong> until a waiter
                      or cashier confirms cash collection of{' '}
                      <strong>₹{checkout.bill.totalAmount}</strong>.
                    </p>
                    <p className="text-[11px] text-charcoal/60">
                      Note: Official paid receipt is generated only after staff confirms cash
                      collection.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleConfirmCashAtCounter}
                    className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-extrabold text-sm shadow-warm hover:brightness-110 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    {processing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>
                      Confirm Order (Cash at Counter · ₹{checkout.bill.totalAmount})
                    </span>
                  </button>
                </div>
              )}

              {/* OPTION 4: DEMO PAYMENT (PROJECT DEMONSTRATION) */}
              {selectedOption === 'demo' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-amber-100 border-2 border-amber-500 text-amber-950 p-4 flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed">
                      <p className="font-extrabold uppercase tracking-wider text-amber-900">
                        DEMO PAYMENT – NO REAL MONEY TRANSFER
                      </p>
                      <p className="mt-0.5">
                        Simulated payment mode for project demonstration. Clicking{' '}
                        <strong>Simulate Successful Payment</strong> validates the order on
                        the backend, dispatches it to the kitchen, generates your official
                        receipt, and redirects you to Order Tracking.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-cream-200 p-4 text-xs space-y-1.5 bg-cream-100/50">
                    <div className="flex justify-between text-charcoal/70">
                      <span>Selected Method</span>
                      <span className="font-bold text-charcoal">Demo Payment (Simulated)</span>
                    </div>
                    <div className="flex justify-between text-charcoal/70">
                      <span>Items Subtotal ({checkout.bill.items.length} line(s))</span>
                      <span>₹{checkout.bill.subtotal}</span>
                    </div>
                    <div className="flex justify-between text-charcoal/70">
                      <span>
                        Taxes & Charges (GST {checkout.bill.taxRate}% + Svc{' '}
                        {checkout.bill.serviceChargeRate}%)
                      </span>
                      <span>
                        ₹{(checkout.bill.taxAmount || 0) + (checkout.bill.serviceCharge || 0)}
                      </span>
                    </div>
                    <div className="flex justify-between font-extrabold text-sm text-burgundy-700 pt-2 border-t border-cream-200">
                      <span>Amount Payable (Demo)</span>
                      <span>₹{checkout.bill.totalAmount}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleSimulateSuccess}
                    className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-fresh to-emerald-600 hover:brightness-110 disabled:opacity-50 text-white font-extrabold text-sm shadow-lg transition-all inline-flex items-center justify-center gap-2"
                  >
                    {processing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Validating Simulated Payment...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Simulate Successful Payment</span>
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={processing}
                      onClick={handleSimulateFailure}
                      className="py-3 px-4 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs transition-colors"
                    >
                      Simulate Failed Payment
                    </button>
                    <button
                      type="button"
                      disabled={processing}
                      onClick={handleCancelPayment}
                      className="py-3 px-4 rounded-xl bg-burgundy-700/10 hover:bg-burgundy-700/20 text-burgundy-800 font-bold text-xs transition-colors"
                    >
                      Cancel Payment
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-cream-200 flex items-center justify-between text-xs">
                <Link
                  to={`/checkout${tableQuery}`}
                  className="font-bold text-charcoal/70 hover:text-burgundy-700 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Checkout</span>
                </Link>
                <Link
                  to={`/menu${tableQuery}`}
                  className="font-bold text-burgundy-700 hover:underline"
                >
                  Back to Menu
                </Link>
              </div>
            </div>
          </motion.div>
        ) : null}
      </main>
    </div>
  );
};

export default DemoPaymentPage;
