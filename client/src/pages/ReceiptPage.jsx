import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Download,
  Loader2,
  Printer,
  ShieldCheck,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import api from '../services/api';

const ReceiptPage = () => {
  const { receiptId } = useParams();
  const [searchParams] = useSearchParams();
  const uniqueTableId = searchParams.get('table') || '';
  const tableQuery = uniqueTableId ? `?table=${encodeURIComponent(uniqueTableId)}` : '';

  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const fetchReceipt = useCallback(async () => {
    if (!receiptId) return;
    try {
      const res = await api.get(`/receipts/${receiptId}`, {
        params: uniqueTableId ? { table: uniqueTableId } : {},
      });
      setReceipt(res.data?.data || null);
      setError('');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load payment receipt. Verify your table QR session.'
      );
    } finally {
      setLoading(false);
    }
  }, [receiptId, uniqueTableId]);

  useEffect(() => {
    fetchReceipt();
  }, [fetchReceipt]);

  const handleDownloadPdf = async () => {
    if (!receipt || downloading) return;
    setDownloading(true);
    try {
      const res = await api.get(`/receipts/${receipt.receiptNumber}/pdf`, {
        params: uniqueTableId ? { table: uniqueTableId } : {},
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dineflow-receipt-${receipt.receiptNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download receipt PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-cream text-charcoal pb-20">
      <header className="no-print sticky top-0 z-40 bg-charcoal-950 text-cream border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to={`/menu${tableQuery}`}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-cream"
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
                  DINE<span className="text-gold-400">FLOW</span> Payment Receipt
                </h1>
                <p className="text-[11px] text-emerald-300 mt-0.5">
                  Digital Dining Receipt
                </p>
              </div>
            </div>
          </div>

          {receipt && (
            <span className="px-3 py-1 rounded-full bg-fresh text-white text-xs font-bold">
              PAID
            </span>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-burgundy-700/10">
            <Loader2 className="w-8 h-8 animate-spin text-burgundy-700 mx-auto mb-3" />
            <p className="text-sm font-semibold text-charcoal/70">
              Generating your official DineFlow receipt...
            </p>
          </div>
        ) : error || !receipt ? (
          <div className="bg-white rounded-3xl p-8 border border-burgundy-700/20 text-center space-y-4">
            <XCircle className="w-12 h-12 text-burgundy-700 mx-auto" />
            <h2 className="text-xl font-bold font-display">Receipt Not Found</h2>
            <p className="text-sm text-charcoal/75">{error}</p>
            <Link
              to={`/menu${tableQuery}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
            >
              Back to Menu
            </Link>
          </div>
        ) : (
          <>
            {/* Printable Receipt Card */}
            <motion.article
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="print-only-card bg-white rounded-3xl overflow-hidden border border-burgundy-700/15 shadow-2xl"
            >
              {/* Brand Header */}
              <div className="bg-gradient-to-r from-burgundy-700 via-burgundy-900 to-charcoal-950 text-cream p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold-400 to-saffron-500 text-charcoal flex items-center justify-center shadow-lg">
                      <UtensilsCrossed className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold font-display tracking-wide">
                        {receipt.restaurantName || 'DineFlow Restaurant'}
                      </h2>
                      <p className="text-xs text-gold-300">
                        Authentic Indian Dining · Plot 42, Jubilee Hills
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-fresh text-white text-xs font-extrabold self-start sm:self-auto">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{receipt.paymentStatus}</span>
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                {receipt.isSimulated && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      DEMO PAYMENT – NO REAL MONEY TRANSFER (Simulated Capstone Payment)
                    </span>
                  </div>
                )}

                {/* Receipt Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-cream-100 rounded-2xl p-4 border border-burgundy-700/10 text-xs">
                  <div>
                    <p className="text-charcoal/55 font-bold uppercase">Receipt Number</p>
                    <p className="text-sm font-extrabold text-burgundy-700 mt-0.5">
                      {receipt.receiptNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-charcoal/55 font-bold uppercase">
                      Transaction Reference
                    </p>
                    <p className="text-sm font-bold font-mono text-charcoal mt-0.5">
                      {receipt.transactionRef}
                    </p>
                  </div>
                  <div>
                    <p className="text-charcoal/55 font-bold uppercase">Order ID & Table</p>
                    <p className="font-bold text-charcoal mt-0.5">
                      {receipt.orderNumber} · Table{' '}
                      {String(receipt.tableNumber).padStart(2, '0')}
                    </p>
                  </div>
                  <div>
                    <p className="text-charcoal/55 font-bold uppercase">
                      Payment Date & Time
                    </p>
                    <p className="font-bold text-charcoal mt-0.5">
                      {new Date(receipt.paidAt || receipt.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-charcoal/55 font-bold uppercase">Payment Method</p>
                    <p className="font-bold text-charcoal mt-0.5">
                      {receipt.paymentMethod}
                      {receipt.upiId ? ` (${receipt.upiId})` : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-charcoal/55 font-bold uppercase">Payment Status</p>
                    <p className="font-extrabold text-fresh mt-0.5">
                      {receipt.paymentStatus}
                    </p>
                  </div>
                </div>

                {/* Itemized Foods */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal/60 mb-2.5">
                    Ordered Food Items
                  </h3>
                  <div className="border border-cream-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-cream-100 text-xs text-charcoal/70 uppercase">
                        <tr>
                          <th className="text-left px-4 py-2.5">Item</th>
                          <th className="text-center px-3 py-2.5">Qty</th>
                          <th className="text-right px-3 py-2.5">Unit Price</th>
                          <th className="text-right px-4 py-2.5">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-200">
                        {receipt.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-3 font-semibold text-charcoal">
                              {item.name}
                            </td>
                            <td className="px-3 py-3 text-center font-bold">
                              {item.quantity}
                            </td>
                            <td className="px-3 py-3 text-right text-charcoal/75">
                              ₹{item.price}
                            </td>
                            <td className="px-4 py-3 text-right font-bold">
                              ₹{item.lineTotal}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Totals */}
                <div className="bg-cream-100 rounded-2xl p-5 border border-burgundy-700/10 space-y-2 text-sm">
                  <div className="flex justify-between text-charcoal/75">
                    <span>Subtotal</span>
                    <span className="font-semibold">₹{receipt.subtotal}</span>
                  </div>
                  <div className="flex justify-between text-charcoal/75">
                    <span>GST ({receipt.taxRate || 5}%)</span>
                    <span className="font-semibold">₹{receipt.taxAmount}</span>
                  </div>
                  <div className="flex justify-between text-charcoal/75">
                    <span>Service Charge ({receipt.serviceChargeRate || 5}%)</span>
                    <span className="font-semibold">₹{receipt.serviceCharge}</span>
                  </div>
                  {receipt.discount > 0 && (
                    <div className="flex justify-between text-fresh font-semibold">
                      <span>Discount</span>
                      <span>- ₹{receipt.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-extrabold text-burgundy-700 pt-3 border-t border-burgundy-700/15">
                    <span>Grand Total Paid</span>
                    <span>₹{receipt.grandTotal}</span>
                  </div>
                </div>

                {/* Thank-you footer */}
                <div className="text-center pt-2 border-t border-dashed border-burgundy-700/20">
                  <p className="font-display font-bold text-base text-burgundy-700">
                    {receipt.thankYouMessage ||
                      'Thank you for dining at DineFlow Restaurant!'}
                  </p>
                  <p className="text-[11px] text-charcoal/55 mt-1">
                    Bill Reference: {receipt.billNumber} · DineFlow Digital Receipt
                  </p>
                </div>
              </div>
            </motion.article>

            {/* Required Receipt Action Buttons */}
            <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadPdf}
                className="py-3.5 px-5 rounded-2xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-bold text-sm shadow-warm hover:brightness-110 disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {downloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{downloading ? 'Preparing PDF...' : 'Download Receipt as PDF'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="py-3.5 px-5 rounded-2xl bg-charcoal hover:bg-charcoal-800 text-cream font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>

              <Link
                to={`/menu${tableQuery}`}
                className="py-3.5 px-5 rounded-2xl bg-white border border-burgundy-700/20 hover:bg-cream-100 text-burgundy-700 font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <UtensilsCrossed className="w-4 h-4" />
                <span>Back to Menu</span>
              </Link>

              <Link
                to={`/track/${receipt.order}${tableQuery}`}
                className="py-3.5 px-5 rounded-2xl bg-fresh/15 border border-fresh/35 hover:bg-fresh hover:text-white text-fresh font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ClipboardList className="w-4 h-4" />
                <span>Track Order</span>
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default ReceiptPage;
