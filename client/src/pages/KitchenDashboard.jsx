import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock,
  LogOut,
  RefreshCw,
  UtensilsCrossed,
} from 'lucide-react';
import api from '../services/api';
import socket, { connectStaffSocket } from '../utils/socket';
import { useAuth } from '../context/AuthContext';
import { getOrderStageLabel } from '../utils/orderStages';

const COLUMNS = ['Pending', 'Preparing', 'Ready', 'Served'];

const KITCHEN_STATUS_BUTTONS = [
  { status: 'ORDER ACCEPTED', label: 'Accept Order' },
  { status: 'FOOD PREPARING', label: 'Preparing' },
  { status: 'FOOD READY', label: 'Ready for Serving' },
  { status: 'OUT FOR SERVING', label: 'Out for Serving' },
  { status: 'SERVED', label: 'Served' },
  { status: 'COMPLETED', label: 'Completed' },
];

const KitchenDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [kots, setKots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [liveAlert, setLiveAlert] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());

  const fetchKots = useCallback(async () => {
    try {
      const res = await api.get('/kots');
      setKots(res.data?.data || []);
      setErrorMsg('');
    } catch (err) {
      console.error('Failed to load KOTs', err);
      setErrorMsg(err.response?.data?.message || 'Failed to load kitchen orders from MongoDB.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKots();
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    const pollTimer = setInterval(fetchKots, 10000);

    connectStaffSocket('kitchen');

    const onNewKot = (kot) => {
      setLiveAlert(
        `New Order ${kot.orderNumber || ''} (${kot.kotNumber}) received for Table ${String(
          kot.tableNumber
        ).padStart(2, '0')}!`
      );
      fetchKots();
    };

    const onKotUpdate = () => {
      fetchKots();
    };

    socket.on('kot:created', onNewKot);
    socket.on('new-order', onKotUpdate);
    socket.on('order:created', onKotUpdate);
    socket.on('kot:statusUpdated', onKotUpdate);
    socket.on('order-status-updated', onKotUpdate);
    socket.on('bill:paid', onKotUpdate);

    return () => {
      clearInterval(timer);
      clearInterval(pollTimer);
      socket.off('kot:created', onNewKot);
      socket.off('new-order', onKotUpdate);
      socket.off('order:created', onKotUpdate);
      socket.off('kot:statusUpdated', onKotUpdate);
      socket.off('order-status-updated', onKotUpdate);
      socket.off('bill:paid', onKotUpdate);
    };
  }, [fetchKots]);

  const handleOrderStageUpdate = async (kot, nextStage) => {
    if (updatingId) return;
    setUpdatingId(`${kot._id}-${nextStage}`);
    setErrorMsg('');
    try {
      if (kot.order?._id) {
        await api.patch(`/orders/${kot.order._id}/status`, { status: nextStage });
      } else {
        const fallbackMap = {
          'ORDER ACCEPTED': 'Pending',
          'FOOD PREPARING': 'Preparing',
          'FOOD READY': 'Ready',
          'OUT FOR SERVING': 'Ready',
          SERVED: 'Served',
          COMPLETED: 'Served',
        };
        await api.patch(`/kots/${kot._id}/status`, {
          status: fallbackMap[nextStage] || 'Pending',
        });
      }
      await fetchKots();
    } catch (err) {
      console.error('Failed to update order stage', err);
      setErrorMsg(err.response?.data?.message || 'Could not update order status.');
    } finally {
      setUpdatingId('');
    }
  };

  const formatElapsed = (createdAt) => {
    const mins = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 60000));
    return `${mins}m`;
  };

  const formatOrderTime = (kot) => {
    if (kot.order?.orderTime) return kot.order.orderTime;
    const dt = kot.order?.createdAt || kot.createdAt;
    return new Date(dt).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getPaymentBadgeStyle = (paymentStatus) => {
    if (paymentStatus === 'Paid') return 'bg-fresh/25 text-emerald-300';
    if (paymentStatus === 'CASH PENDING') return 'bg-amber-400/25 text-amber-200';
    if (paymentStatus === 'Failed' || paymentStatus === 'Cancelled') {
      return 'bg-burgundy-700/60 text-cream';
    }
    return 'bg-white/10 text-cream/75';
  };

  return (
    <div className="min-h-screen bg-charcoal text-cream flex flex-col">
      {/* KDS Top Bar */}
      <header className="bg-charcoal-950 border-b border-white/10 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center shadow-glow-amber">
            <ChefHat className="w-5 h-5 text-cream" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display font-bold text-lg text-cream">
                DINE<span className="text-gold-400">FLOW</span> Kitchen Display
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fresh/20 text-emerald-300 text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-fresh animate-pulse" />
                Live Socket.IO
              </span>
            </div>
            <p className="text-xs text-cream/60">
              {user?.name} {user?.employeeId ? `(${user.employeeId})` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchKots}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="px-3 py-2 rounded-xl bg-burgundy-700 text-cream text-xs font-semibold"
            >
              Owner Admin
            </Link>
          )}

          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 hover:bg-white/10 text-xs font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {liveAlert && (
        <div className="bg-saffron-500 text-charcoal px-4 sm:px-6 py-2.5 flex items-center justify-between text-xs font-bold">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4" />
            <span>{liveAlert}</span>
          </div>
          <button type="button" onClick={() => setLiveAlert('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-burgundy-700 text-cream px-4 sm:px-6 py-2.5 flex items-center justify-between text-xs font-bold">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 4-Column KDS Kanban */}
      <main className="flex-1 p-4 sm:p-6">
        {loading ? (
          <div className="text-center py-20 text-sm text-cream/65">
            Loading Kitchen Order Tickets...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {COLUMNS.map((status) => {
              const colTickets = kots.filter((k) => k.status === status);
              return (
                <section
                  key={status}
                  className="bg-charcoal-950/90 border border-white/10 rounded-2xl p-4 flex flex-col min-h-[70vh]"
                >
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          status === 'Pending'
                            ? 'bg-gold-400'
                            : status === 'Preparing'
                            ? 'bg-saffron-500'
                            : status === 'Ready'
                            ? 'bg-fresh'
                            : 'bg-cream/40'
                        }`}
                      />
                      <h2 className="text-sm font-bold uppercase tracking-wider">{status}</h2>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-bold">
                      {colTickets.length}
                    </span>
                  </div>

                  <div className="space-y-3.5 flex-1 overflow-y-auto">
                    {colTickets.length === 0 ? (
                      <div className="h-36 rounded-xl border border-dashed border-white/10 flex flex-col items-center justify-center text-xs text-cream/40 gap-2">
                        <UtensilsCrossed className="w-5 h-5" />
                        <span>No {status} Orders</span>
                      </div>
                    ) : (
                      colTickets.map((kot) => {
                        const orderStatus = kot.order?.status || 'ORDER PLACED';
                        const paymentStatus = kot.order?.paymentStatus || 'Pending';
                        const paymentMethod = kot.order?.paymentMethod || '';
                        const specialInstructions =
                          kot.specialInstructions || kot.order?.specialInstructions || '';

                        return (
                          <div
                            key={kot._id}
                            className="bg-charcoal-800 border border-white/10 rounded-xl p-4 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-gold-400">
                                    {kot.orderNumber} · {kot.kotNumber}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getPaymentBadgeStyle(
                                      paymentStatus
                                    )}`}
                                  >
                                    {paymentMethod ? `${paymentMethod} · ` : ''}
                                    {paymentStatus}
                                  </span>
                                </div>
                                <h3 className="text-lg font-bold text-cream">
                                  Table {String(kot.tableNumber).padStart(2, '0')}
                                </h3>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-cream/70">
                                  <span>Time: {formatOrderTime(kot)}</span>
                                  <span>·</span>
                                  <span className="font-bold text-saffron-400">
                                    Status: {getOrderStageLabel(orderStatus)}
                                  </span>
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs text-cream/70 bg-black/30 px-2 py-1 rounded-lg shrink-0">
                                <Clock className="w-3 h-3 text-saffron-400" />
                                {formatElapsed(kot.createdAt)}
                              </span>
                            </div>

                            <ul className="space-y-1.5 text-sm border-t border-white/10 pt-2.5">
                              {kot.items.map((item, idx) => (
                                <li key={idx} className="space-y-0.5">
                                  <div className="flex items-start gap-2">
                                    <span className="font-extrabold text-saffron-400">
                                      {item.quantity}×
                                    </span>
                                    <span className="font-medium text-cream">{item.name}</span>
                                  </div>
                                  {(item.customization || item.specialInstructions) && (
                                    <p className="text-[11px] text-gold-300 pl-6">
                                      {[item.customization, item.specialInstructions]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </p>
                                  )}
                                </li>
                              ))}
                            </ul>

                            {specialInstructions && (
                              <div className="p-2.5 rounded-lg bg-gold-400/15 border border-gold-400/35 text-xs text-gold-300 font-medium">
                                Special Note: {specialInstructions}
                              </div>
                            )}

                            {/* 6 Required Kitchen Status Controls */}
                            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/10">
                              {KITCHEN_STATUS_BUTTONS.map((btn) => {
                                const isCurrent = orderStatus === btn.status;
                                const isSaving = updatingId === `${kot._id}-${btn.status}`;
                                return (
                                  <button
                                    key={btn.status}
                                    type="button"
                                    disabled={Boolean(updatingId)}
                                    onClick={() => handleOrderStageUpdate(kot, btn.status)}
                                    className={`py-2 px-2.5 rounded-lg font-bold text-[11px] inline-flex items-center justify-center gap-1 transition-all ${
                                      isCurrent
                                        ? 'bg-fresh text-white shadow-sm ring-1 ring-emerald-300'
                                        : 'bg-white/10 hover:bg-saffron-500 hover:text-charcoal text-cream/90'
                                    }`}
                                  >
                                    {isCurrent && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                                    <span className="truncate">
                                      {isSaving ? 'Saving...' : btn.label}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default KitchenDashboard;
