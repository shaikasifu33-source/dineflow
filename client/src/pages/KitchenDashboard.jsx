import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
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

const COLUMNS = ['Pending', 'Preparing', 'Ready', 'Served'];

const NEXT_STATUS = {
  Pending: { next: 'Preparing', label: 'Start Preparing' },
  Preparing: { next: 'Ready', label: 'Mark Ready' },
  Ready: { next: 'Served', label: 'Mark Served' },
};

const KitchenDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [kots, setKots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveAlert, setLiveAlert] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());

  const fetchKots = useCallback(async () => {
    try {
      const res = await api.get('/kots');
      setKots(res.data?.data || []);
    } catch (err) {
      console.error('Failed to load KOTs', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKots();
    const timer = setInterval(() => setNowMs(Date.now()), 30000);

    connectStaffSocket('kitchen');

    const onNewKot = (kot) => {
      setLiveAlert(`New ${kot.kotNumber} received for Table ${String(kot.tableNumber).padStart(2, '0')}!`);
      fetchKots();
    };

    const onKotUpdate = () => {
      fetchKots();
    };

    socket.on('kot:created', onNewKot);
    socket.on('new-order', onKotUpdate);
    socket.on('kot:statusUpdated', onKotUpdate);
    socket.on('order-status-updated', onKotUpdate);

    return () => {
      clearInterval(timer);
      socket.off('kot:created', onNewKot);
      socket.off('new-order', onKotUpdate);
      socket.off('kot:statusUpdated', onKotUpdate);
      socket.off('order-status-updated', onKotUpdate);
    };
  }, [fetchKots]);

  const handleStatusChange = async (kotId, nextStatus) => {
    try {
      await api.patch(`/kots/${kotId}/status`, { status: nextStatus });
      fetchKots();
    } catch (err) {
      console.error('Failed to update KOT status', err);
    }
  };

  const formatElapsed = (createdAt) => {
    const mins = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 60000));
    return `${mins}m`;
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
                        <span>No {status} KOTs</span>
                      </div>
                    ) : (
                      colTickets.map((kot) => {
                        const action = NEXT_STATUS[kot.status];
                        return (
                          <div
                            key={kot._id}
                            className="bg-charcoal-800 border border-white/10 rounded-xl p-4 space-y-3"
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="text-xs font-extrabold text-gold-400">
                                  {kot.kotNumber} · {kot.orderNumber}
                                </span>
                                <h3 className="text-lg font-bold text-cream">
                                  Table {String(kot.tableNumber).padStart(2, '0')}
                                </h3>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs text-cream/70 bg-black/30 px-2 py-1 rounded-lg">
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

                            {kot.specialInstructions && (
                              <div className="p-2.5 rounded-lg bg-gold-400/15 border border-gold-400/35 text-xs text-gold-300 font-medium">
                                Special Note: {kot.specialInstructions}
                              </div>
                            )}

                            {action ? (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(kot._id, action.next)}
                                className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-all ${
                                  kot.status === 'Pending'
                                    ? 'bg-saffron-500 hover:bg-saffron-600 text-charcoal'
                                    : kot.status === 'Preparing'
                                    ? 'bg-fresh hover:bg-fresh-600 text-white'
                                    : 'bg-burgundy-700 hover:bg-burgundy-600 text-cream'
                                }`}
                              >
                                {kot.status === 'Ready' ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                  <ArrowRight className="w-4 h-4" />
                                )}
                                <span>{action.label}</span>
                              </button>
                            ) : (
                              <p className="text-[11px] text-center text-cream/45 pt-1">
                                Completed · Served to Table
                              </p>
                            )}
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
