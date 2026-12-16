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
  'Call Waiter',
  'Request Water',
  'Extra Plates',
  'Cutlery',
  'Tissue',
  'Request Bill',
  'Other Assistance',
];

const ACTIVE_STATUSES = ['Pending', 'Accepted', 'Waiter Assigned', 'In Progress'];

export const CallWaiterModal = ({
  isOpen,
  onClose,
  validatedTable,
  customerSessionId,
  onActiveRequestChange,
}) => {
  const [selectedType, setSelectedType] = useState(ASSISTANCE_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [activeRequests, setActiveRequests] = useState([]);
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const fetchActiveRequest = useCallback(async () => {
    if (!validatedTable?.uniqueTableId) return;
    setLoading(true);
    try {
      const res = await api.get(`/waiter-requests/table/${validatedTable.uniqueTableId}`);
      const data = res.data?.data || {};
      const activeList = data.activeRequests || (data.activeRequest ? [data.activeRequest] : []);
      setActiveRequests(activeList);
      setRecentRequests(data.recentRequests || []);
      onActiveRequestChange?.(activeList[0] || null);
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
        setFeedback(
          reqDoc.status === 'Completed'
            ? `Your "${reqDoc.requestType}" request has been completed!`
            : `Your "${reqDoc.requestType}" request was cancelled.`
        );
      }
      fetchActiveRequest();
    };

    socket.on('waiter-request-created', handleRequestUpdate);
    socket.on('waiter-request-accepted', handleRequestUpdate);
    socket.on('waiter-request-completed', handleRequestUpdate);

    return () => {
      socket.off('waiter-request-created', handleRequestUpdate);
      socket.off('waiter-request-accepted', handleRequestUpdate);
      socket.off('waiter-request-completed', handleRequestUpdate);
    };
  }, [validatedTable?.uniqueTableId, fetchActiveRequest]);

  if (!isOpen) return null;

  const submitRequest = async (typeToSend, noteToSend = '') => {
    if (!validatedTable?.uniqueTableId) return;
    setError('');
    setFeedback('');
    setSubmitting(true);

    try {
      const res = await api.post('/waiter-requests', {
        uniqueTableId: validatedTable.uniqueTableId,
        customerSessionId,
        requestType: typeToSend,
        message: noteToSend.trim(),
      });
      setMessage('');
      setFeedback(
        res.data?.message || `"${typeToSend}" sent! A waiter will assist you shortly.`
      );
      await fetchActiveRequest();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to send service request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await submitRequest(selectedType, message);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-cream rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-burgundy-700/15">
        <div className="bg-charcoal text-cream px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-saffron-500 text-charcoal flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-gold-300">
                Table Service Assistance
              </p>
              <h3 className="text-base font-bold font-display">
                Waiter Service · {validatedTable?.label}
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

        <div className="p-5 space-y-4 overflow-y-auto">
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

          {/* Service Request Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-2">
                Select Service Request
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ASSISTANCE_OPTIONS.map((option) => {
                  const isAlreadyActive = activeRequests.some(
                    (r) => r.requestType === option
                  );
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSelectedType(option)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold text-left border transition-all flex items-center justify-between gap-1 ${
                        selectedType === option
                          ? 'bg-burgundy-700 text-cream border-burgundy-700 shadow-warm'
                          : 'bg-white text-charcoal border-burgundy-700/15 hover:bg-cream-200'
                      }`}
                    >
                      <span>{option}</span>
                      {isAlreadyActive && (
                        <span className="w-2 h-2 rounded-full bg-saffron-400 shrink-0" title="Active" />
                      )}
                    </button>
                  );
                })}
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
                placeholder="e.g., 2 glasses of warm water, extra napkins..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-burgundy-700/15 text-xs text-charcoal resize-none focus:outline-none focus:ring-2 focus:ring-burgundy-700"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-saffron-500 to-burgundy-700 text-cream font-bold text-sm shadow-glow-amber hover:brightness-110 disabled:opacity-50 transition-all inline-flex items-center justify-center gap-2"
            >
              <Bell className="w-4 h-4" />
              <span>{submitting ? 'Sending Request...' : `Send "${selectedType}"`}</span>
            </button>
          </form>

          {/* Live Service Request Status List */}
          <div className="pt-3 border-t border-burgundy-700/15 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-charcoal/65">
              Your Table Request Status
            </p>
            {loading ? (
              <div className="py-4 flex items-center justify-center gap-2 text-xs text-charcoal/70">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking table assistance status...</span>
              </div>
            ) : recentRequests.length === 0 ? (
              <p className="text-xs text-charcoal/60">
                No service requests sent in this session yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {recentRequests.slice(0, 6).map((reqDoc) => {
                  const isActive = ACTIVE_STATUSES.includes(reqDoc.status);
                  return (
                    <div
                      key={reqDoc._id}
                      className={`bg-white rounded-2xl p-3.5 border space-y-1.5 ${
                        isActive ? 'border-saffron-500/60' : 'border-burgundy-700/10 opacity-80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-charcoal">
                          {reqDoc.requestType}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            reqDoc.status === 'Completed'
                              ? 'bg-fresh/15 text-fresh'
                              : isActive
                              ? 'bg-saffron-500/20 text-saffron-700'
                              : 'bg-charcoal/10 text-charcoal/70'
                          }`}
                        >
                          {isActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-saffron-500 animate-pulse" />
                          )}
                          {reqDoc.status}
                        </span>
                      </div>
                      {reqDoc.message && (
                        <p className="text-[11px] text-charcoal/70">"{reqDoc.message}"</p>
                      )}
                      <div className="flex items-center justify-between text-[10px] text-charcoal/55">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(reqDoc.createdAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {reqDoc.assignedStaffName && (
                          <span className="inline-flex items-center gap-1 font-semibold text-fresh">
                            <UserCheck className="w-3 h-3" />
                            {reqDoc.assignedStaffName}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CallWaiterModal;
