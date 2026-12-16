import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Loader2,
  UserCheck,
  X,
} from 'lucide-react';
import api from '../services/api';
import socket, { connectTableSocket } from '../utils/socket';

const ASSISTANCE_OPTIONS = [
  'Need assistance',
  'Need drinking water',
  'Need extra plates or spoons',
  'Need cutlery',
  'Need menu assistance',
  'Need bill',
  'Other assistance',
];

export const CallWaiterModal = ({
  isOpen,
  onClose,
  validatedTable,
  customerSessionId,
  onActiveRequestChange,
}) => {
  const [selectedType, setSelectedType] = useState(ASSISTANCE_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [activeRequest, setActiveRequest] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const fetchActiveRequest = useCallback(async () => {
    if (!validatedTable?.uniqueTableId) return;
    setLoading(true);
    try {
      const res = await api.get(`/waiter-requests/table/${validatedTable.uniqueTableId}`);
      const active = res.data?.data?.activeRequest || null;
      setActiveRequest(active);
      onActiveRequestChange?.(active);
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [validatedTable?.uniqueTableId, onActiveRequestChange]);

  useEffect(() => {
    if (!validatedTable?.uniqueTableId) return;
    fetchActiveRequest();
    connectTableSocket(validatedTable.uniqueTableId);

    const handleRequestUpdate = (reqDoc) => {
      if (reqDoc?.uniqueTableId !== validatedTable.uniqueTableId) return;
      if (['Completed', 'Cancelled'].includes(reqDoc.status)) {
        setActiveRequest(null);
        setFeedback(
          reqDoc.status === 'Completed'
            ? `Your "${reqDoc.requestType}" request has been completed!`
            : 'Your previous waiter request was cancelled.'
        );
        onActiveRequestChange?.(null);
      } else {
        setActiveRequest(reqDoc);
        onActiveRequestChange?.(reqDoc);
      }
    };

    socket.on('waiter-request-created', handleRequestUpdate);
    socket.on('waiter-request-accepted', handleRequestUpdate);
    socket.on('waiter-request-completed', handleRequestUpdate);

    return () => {
      socket.off('waiter-request-created', handleRequestUpdate);
      socket.off('waiter-request-accepted', handleRequestUpdate);
      socket.off('waiter-request-completed', handleRequestUpdate);
    };
  }, [validatedTable?.uniqueTableId, fetchActiveRequest, onActiveRequestChange]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validatedTable?.uniqueTableId) return;
    setError('');
    setFeedback('');
    setSubmitting(true);

    try {
      const res = await api.post('/waiter-requests', {
        uniqueTableId: validatedTable.uniqueTableId,
        customerSessionId,
        requestType: selectedType,
        message: message.trim(),
      });
      setActiveRequest(res.data?.data || null);
      onActiveRequestChange?.(res.data?.data || null);
      setMessage('');
      setFeedback(
        res.data?.message || 'Your request has been sent! A waiter will assist you shortly.'
      );
    } catch (err) {
      const existing = err.response?.data?.data;
      if (err.response?.status === 409 && existing) {
        setActiveRequest(existing);
        onActiveRequestChange?.(existing);
      }
      setError(
        err.response?.data?.message || 'Unable to send waiter request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-cream rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-burgundy-700/15">
        <div className="bg-charcoal text-cream px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-saffron-500 text-charcoal flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-gold-300">
                Table Service Assistance
              </p>
              <h3 className="text-base font-bold font-display">
                Call Waiter · {validatedTable?.label}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/15"
            aria-label="Close Call Waiter dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {feedback && (
            <div className="p-3.5 rounded-2xl bg-fresh/15 border border-fresh/40 text-charcoal text-xs font-semibold flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-fresh shrink-0 mt-0.5" />
              <span>{feedback}</span>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-2xl bg-burgundy-700/15 border border-burgundy-700/35 text-burgundy-900 text-xs font-semibold">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-charcoal/70">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Checking table assistance status...</span>
            </div>
          ) : activeRequest ? (
            <div className="bg-white rounded-2xl p-5 border border-burgundy-700/15 space-y-3.5 shadow-card-soft">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-burgundy-700">
                  {activeRequest.requestId}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-saffron-500/20 text-saffron-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-saffron-500 animate-pulse" />
                  {activeRequest.status}
                </span>
              </div>

              <div>
                <p className="text-sm font-bold text-charcoal">{activeRequest.requestType}</p>
                {activeRequest.message && (
                  <p className="text-xs text-charcoal/70 mt-1">"{activeRequest.message}"</p>
                )}
              </div>

              {activeRequest.assignedStaffName && (
                <div className="p-2.5 rounded-xl bg-fresh/10 border border-fresh/30 flex items-center gap-2 text-xs font-semibold text-charcoal">
                  <UserCheck className="w-4 h-4 text-fresh shrink-0" />
                  <span>Assigned Waiter: {activeRequest.assignedStaffName}</span>
                </div>
              )}

              <div className="flex items-center gap-1.5 text-[11px] text-charcoal/60 pt-1 border-t border-cream-200">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Sent at{' '}
                  {new Date(activeRequest.createdAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  · You can submit another request once this one is completed.
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-2">
                  Select Assistance Option
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ASSISTANCE_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSelectedType(option)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold text-left border transition-all ${
                        selectedType === option
                          ? 'bg-burgundy-700 text-cream border-burgundy-700 shadow-warm'
                          : 'bg-white text-charcoal border-burgundy-700/15 hover:bg-cream-200'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-1.5">
                  Additional Note (Optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g., 2 glasses of warm water, extra spoons..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-burgundy-700/15 text-xs text-charcoal resize-none focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-saffron-500 to-burgundy-700 text-cream font-bold text-sm shadow-glow-amber hover:brightness-110 disabled:opacity-50 transition-all inline-flex items-center justify-center gap-2"
              >
                <Bell className="w-4 h-4" />
                <span>{submitting ? 'Sending Request...' : 'Send Request to Waiter'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default CallWaiterModal;
