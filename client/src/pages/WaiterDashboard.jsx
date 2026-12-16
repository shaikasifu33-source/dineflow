import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  CreditCard,
  LogOut,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import api from '../services/api';
import socket, { connectStaffSocket } from '../utils/socket';
import { useAuth } from '../context/AuthContext';
import { getOrderStageLabel, ORDER_STAGES_META } from '../utils/orderStages';

const TABLE_STATUS_COLORS = {
  Available: 'bg-fresh/15 text-fresh border-fresh/40',
  Reserved: 'bg-gold-400/20 text-amber-800 border-gold-400/50',
  Occupied: 'bg-burgundy-700/15 text-burgundy-700 border-burgundy-700/35',
  Billing: 'bg-saffron-500/20 text-saffron-700 border-saffron-500/45',
  Cleaning: 'bg-charcoal/10 text-charcoal border-charcoal/25',
};

const WaiterDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('tables'); // tables | orders | order | requests | billing
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [kots, setKots] = useState([]);
  const [bills, setBills] = useState([]);
  const [waiterRequests, setWaiterRequests] = useState([]);
  const [notice, setNotice] = useState('');

  // Order POS state
  const [selectedTableNumber, setSelectedTableNumber] = useState('');
  const [menuSearch, setMenuSearch] = useState('');
  const [orderCart, setOrderCart] = useState([]);
  const [orderNote, setOrderNote] = useState('');

  // Billing state
  const [discountInput, setDiscountInput] = useState(0);
  const [activeBill, setActiveBill] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');

  const loadWorkspace = useCallback(async () => {
    try {
      const [tblRes, menuRes, kotRes, billRes, reqRes, ordRes] = await Promise.all([
        api.get('/tables'),
        api.get('/menu?availableOnly=true'),
        api.get('/kots'),
        api.get('/bills'),
        api.get('/waiter-requests'),
        api.get('/orders'),
      ]);
      const tblList = tblRes.data?.data || [];
      setTables(tblList);
      if (!selectedTableNumber && tblList.length > 0) {
        setSelectedTableNumber(String(tblList[0].tableNumber));
      }
      setMenu(menuRes.data?.data || []);
      setKots(kotRes.data?.data || []);
      setBills(billRes.data?.data || []);
      setWaiterRequests(reqRes.data?.data || []);
      setOrders(ordRes.data?.data || []);
    } catch (err) {
      console.error('Failed to load waiter workspace', err);
    }
  }, [selectedTableNumber]);

  useEffect(() => {
    loadWorkspace();
    const pollTimer = setInterval(loadWorkspace, 15000);
    connectStaffSocket('waiter');

    const handleKotReady = ({ kot }) => {
      if (kot?.status === 'Ready') {
        setNotice(
          `READY TO SERVE: ${kot.kotNumber} for Table ${String(kot.tableNumber).padStart(2, '0')}!`
        );
      }
      loadWorkspace();
    };

    const handleNewWaiterRequest = (reqDoc) => {
      setNotice(
        `CALL WAITER · Table ${String(reqDoc.tableNumber).padStart(2, '0')}: ${reqDoc.requestType}`
      );
      loadWorkspace();
    };

    const handlePendingPayment = ({ order, payment }) => {
      if (order?.orderNumber) {
        setNotice(
          `PAYMENT VERIFICATION NEEDED · ${order.orderNumber} (Table ${String(
            order.tableNumber
          ).padStart(2, '0')}) · ${payment?.method || 'UPI'} ₹${order.totalAmount}`
        );
      }
      loadWorkspace();
    };

    const handleRefresh = () => loadWorkspace();

    socket.on('kot:statusUpdated', handleKotReady);
    socket.on('table-status-updated', handleRefresh);
    socket.on('table:updated', handleRefresh);
    socket.on('new-order', handleRefresh);
    socket.on('order:created', handleRefresh);
    socket.on('order-status-updated', handleRefresh);
    socket.on('bill:paid', handleRefresh);
    socket.on('payment:pending', handlePendingPayment);
    socket.on('payment:verified', handleRefresh);
    socket.on('waiter-request-created', handleNewWaiterRequest);
    socket.on('waiter-request-accepted', handleRefresh);
    socket.on('waiter-request-completed', handleRefresh);

    return () => {
      clearInterval(pollTimer);
      socket.off('kot:statusUpdated', handleKotReady);
      socket.off('table-status-updated', handleRefresh);
      socket.off('table:updated', handleRefresh);
      socket.off('new-order', handleRefresh);
      socket.off('order:created', handleRefresh);
      socket.off('order-status-updated', handleRefresh);
      socket.off('bill:paid', handleRefresh);
      socket.off('payment:pending', handlePendingPayment);
      socket.off('payment:verified', handleRefresh);
      socket.off('waiter-request-created', handleNewWaiterRequest);
      socket.off('waiter-request-accepted', handleRefresh);
      socket.off('waiter-request-completed', handleRefresh);
    };
  }, [loadWorkspace]);

  const handleWaiterRequestAction = async (reqId, status) => {
    try {
      await api.patch(`/waiter-requests/${reqId}`, { status });
      loadWorkspace();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not update waiter request.');
    }
  };

  const handleOrderStageUpdate = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      loadWorkspace();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not update order status.');
    }
  };

  const handleConfirmOrderPayment = async (orderId) => {
    try {
      await api.patch(`/orders/${orderId}/payment`, { paymentStatus: 'Paid' });
      setNotice('Payment confirmed and receipt generated.');
      loadWorkspace();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not confirm payment.');
    }
  };

  const handleTableStatus = async (tableId, status) => {
    try {
      await api.patch(`/tables/${tableId}/status`, { status });
      loadWorkspace();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not update table status.');
    }
  };

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menu.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q)
    );
  }, [menu, menuSearch]);

  const addItemToOrder = (dish) => {
    setOrderCart((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === dish._id);
      if (idx > -1) {
        return prev.map((i, k) => (k === idx ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        { menuItemId: dish._id, name: dish.name, price: dish.price, quantity: 1 },
      ];
    });
  };

  const dispatchWaiterOrder = async (e) => {
    e.preventDefault();
    if (!selectedTableNumber || orderCart.length === 0) return;

    try {
      const res = await api.post('/orders/waiter', {
        tableNumber: Number(selectedTableNumber),
        items: orderCart,
        specialInstructions: orderNote,
      });
      setOrderCart([]);
      setOrderNote('');
      setNotice(res.data?.message || 'Order dispatched to kitchen!');
      loadWorkspace();
      setTab('tables');
    } catch (err) {
      setNotice(err.response?.data?.message || 'Failed to place waiter order.');
    }
  };

  const handleGenerateBill = async (orderId) => {
    try {
      const res = await api.post('/bills', {
        orderId,
        discount: Number(discountInput) || 0,
      });
      setActiveBill(res.data?.data);
      setTab('billing');
      loadWorkspace();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Unable to generate bill.');
    }
  };

  const handleRecordPayment = async (billId) => {
    try {
      const res = await api.post('/payments', {
        billId,
        method: paymentMethod,
      });
      setNotice(res.data?.message || 'Payment recorded!');
      setActiveBill(res.data?.data?.bill || null);
      loadWorkspace();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Payment recording failed.');
    }
  };

  const handlePrintBill = (bill) => {
    const win = window.open('', '_blank', 'width=420,height=650');
    if (!win) return;
    win.document.write(`
      <html>
        <head><title>${bill.billNumber} - DineFlow</title></head>
        <body style="font-family: sans-serif; padding: 24px; color: #202124;">
          <h2 style="margin:0; color:#641E35;">DINEFLOW RESTAURANT</h2>
          <p style="margin:4px 0 16px; font-size:12px;">Plot 42, Jubilee Hills, Hyderabad · ${bill.billNumber} · Table ${String(bill.tableNumber).padStart(2, '0')}</p>
          <hr/>
          <table style="width:100%; font-size:13px; border-collapse:collapse; margin:12px 0;">
            ${bill.items
              .map(
                (i) =>
                  `<tr><td style="padding:4px 0;">${i.quantity}x ${i.name}</td><td style="text-align:right;">₹${i.lineTotal}</td></tr>`
              )
              .join('')}
          </table>
          <hr/>
          <p style="display:flex;justify-content:space-between;font-size:13px;"><span>Subtotal</span><span>₹${bill.subtotal}</span></p>
          <p style="display:flex;justify-content:space-between;font-size:13px;"><span>GST (${bill.taxRate}%)</span><span>₹${bill.taxAmount}</span></p>
          <p style="display:flex;justify-content:space-between;font-size:13px;"><span>Service Charge (${bill.serviceChargeRate}%)</span><span>₹${bill.serviceCharge}</span></p>
          <p style="display:flex;justify-content:space-between;font-size:13px;"><span>Discount</span><span>- ₹${bill.discount}</span></p>
          <h3 style="display:flex;justify-content:space-between;border-top:1px solid #ccc;padding-top:8px;"><span>Total Payable</span><span>₹${bill.totalAmount}</span></h3>
          <p style="text-align:center;font-size:12px;margin-top:24px;">Thank you for dining at DineFlow!</p>
          <script>window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="min-h-screen bg-cream text-charcoal flex flex-col">
      {/* Waiter Header */}
      <header className="bg-charcoal-950 text-cream px-4 sm:px-6 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5 text-cream" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg">
              DINE<span className="text-gold-400">FLOW</span> Waiter Workspace
            </h1>
            <p className="text-xs text-cream/65">
              {user?.name} {user?.employeeId ? `(${user.employeeId})` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'tables', label: 'Floor & Tables', icon: Users },
            {
              id: 'orders',
              label: `Orders (${
                orders.filter((o) => !['COMPLETED', 'CANCELLED'].includes(o.status)).length
              })`,
              icon: ClipboardList,
            },
            { id: 'order', label: 'Take Order', icon: Plus },
            {
              id: 'requests',
              label: `Calls (${
                waiterRequests.filter((r) =>
                  ['Pending', 'Accepted', 'Waiter Assigned', 'In Progress'].includes(r.status)
                ).length
              })`,
              icon: Bell,
            },
            { id: 'billing', label: 'Bills & Payments', icon: Receipt },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  tab === item.id
                    ? 'bg-saffron-500 text-charcoal'
                    : 'bg-white/10 text-cream hover:bg-white/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="px-3 py-2 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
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
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 text-xs font-semibold hover:bg-white/10"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {notice && (
        <div className="bg-fresh text-white px-4 sm:px-6 py-2.5 flex items-center justify-between text-xs font-bold">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* TAB 1: FLOOR PLAN & LIVE KOTS */}
        {tab === 'tables' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold font-display">Restaurant Floor Plan</h2>
                <button
                  type="button"
                  onClick={loadWorkspace}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-burgundy-700/15 text-xs font-bold"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {tables.map((tbl) => (
                  <div
                    key={tbl._id}
                    className="bg-white rounded-2xl p-4 border border-burgundy-700/10 shadow-card-soft flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-charcoal">{tbl.label}</h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            TABLE_STATUS_COLORS[tbl.status] || ''
                          }`}
                        >
                          {tbl.status}
                        </span>
                      </div>
                      <p className="text-xs text-charcoal/60 mt-0.5">
                        Capacity: {tbl.capacity} Seats
                      </p>

                      {tbl.currentOrder && (
                        <div className="mt-3 p-2.5 rounded-xl bg-cream-100 border border-burgundy-700/10 text-xs space-y-1.5">
                          <p className="font-bold text-burgundy-700">
                            {tbl.currentOrder.orderNumber} · ₹{tbl.currentOrder.totalAmount || tbl.currentOrder.subtotal}
                          </p>
                          <p className="text-charcoal/70">
                            Status: <strong>{getOrderStageLabel(tbl.currentOrder.status)}</strong> ·{' '}
                            <span
                              className={
                                tbl.currentOrder.paymentStatus === 'Paid'
                                  ? 'text-fresh font-bold'
                                  : 'text-amber-700 font-bold'
                              }
                            >
                              {tbl.currentOrder.paymentStatus || 'Pending'}
                            </span>
                          </p>
                          {tbl.currentOrder.status === 'FOOD READY' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOrderStageUpdate(tbl.currentOrder._id, 'OUT FOR SERVING')
                              }
                              className="w-full py-1 rounded-lg bg-saffron-500 text-charcoal text-[11px] font-bold"
                            >
                              Mark Out for Serving
                            </button>
                          )}
                          {tbl.currentOrder.status === 'OUT FOR SERVING' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOrderStageUpdate(tbl.currentOrder._id, 'SERVED')
                              }
                              className="w-full py-1 rounded-lg bg-fresh text-white text-[11px] font-bold"
                            >
                              Mark Served
                            </button>
                          )}
                          {tbl.currentOrder.status === 'SERVED' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOrderStageUpdate(tbl.currentOrder._id, 'COMPLETED')
                              }
                              className="w-full py-1 rounded-lg bg-burgundy-700 text-cream text-[11px] font-bold"
                            >
                              Mark Completed
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-cream-200">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTableNumber(String(tbl.tableNumber));
                          setTab('order');
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-burgundy-700 text-cream text-[11px] font-bold"
                      >
                        + Order
                      </button>

                      {tbl.currentOrder && (
                        <button
                          type="button"
                          onClick={() => handleGenerateBill(tbl.currentOrder._id)}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-saffron-500 text-charcoal text-[11px] font-bold"
                        >
                          Bill
                        </button>
                      )}

                      {tbl.status === 'Available' ? (
                        <button
                          type="button"
                          onClick={() => handleTableStatus(tbl._id, 'Occupied')}
                          className="py-1.5 px-2.5 rounded-lg bg-cream-200 text-charcoal text-[11px] font-bold"
                        >
                          Seat
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTableStatus(tbl._id, 'Available')}
                          className="py-1.5 px-2.5 rounded-lg bg-fresh/15 text-fresh text-[11px] font-bold"
                        >
                          Free Table
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live KOT Feed */}
            <div className="lg:col-span-4 bg-charcoal text-cream rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-gold-400" />
                <h2 className="font-bold font-display text-lg">Live Kitchen KOTs</h2>
              </div>
              <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
                {kots.slice(0, 12).map((kot) => (
                  <div
                    key={kot._id}
                    className={`p-3.5 rounded-xl border ${
                      kot.status === 'Ready'
                        ? 'bg-fresh/20 border-fresh'
                        : 'bg-charcoal-800 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gold-300">
                        {kot.kotNumber} · Table {String(kot.tableNumber).padStart(2, '0')}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/35">
                        {kot.status}
                      </span>
                    </div>
                    <p className="text-xs text-cream/80 mt-1.5">
                      {kot.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 1B: INCOMING & ACTIVE ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold font-display">Incoming & Active Table Orders</h2>
              <button
                type="button"
                onClick={loadWorkspace}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-burgundy-700/15 text-xs font-bold"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-xs text-charcoal/60 border border-burgundy-700/10">
                No orders yet.
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord._id}
                    className="bg-white rounded-2xl p-5 border border-burgundy-700/10 shadow-card-soft space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-base text-burgundy-700">
                          {ord.orderNumber}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-charcoal text-cream text-xs font-bold">
                          Table {String(ord.tableNumber).padStart(2, '0')}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            ord.paymentStatus === 'Paid'
                              ? 'bg-fresh/15 text-fresh'
                              : 'bg-saffron-500/20 text-saffron-700'
                          }`}
                        >
                          {ord.paymentMethod === 'Dummy UPI'
                            ? 'Dummy UPI (Demo)'
                            : ord.paymentMethod || 'Pay at Counter'}{' '}
                          · {ord.paymentStatus || 'Pending'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-burgundy-700">
                          ₹{ord.totalAmount}
                        </span>
                        {ord.paymentStatus !== 'Paid' && (
                          <button
                            type="button"
                            onClick={() => handleConfirmOrderPayment(ord._id)}
                            className="px-3 py-1 rounded-lg bg-fresh text-white text-xs font-bold"
                          >
                            {ord.paymentStatus === 'CASH PENDING'
                              ? 'Confirm Cash Received'
                              : ['UPI', 'UPI QR Code', 'UPI ID'].includes(ord.paymentMethod)
                              ? 'Verify UPI Paid'
                              : 'Mark Paid'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleGenerateBill(ord._id)}
                          className="px-3 py-1 rounded-lg bg-saffron-500 text-charcoal text-xs font-bold"
                        >
                          Bill
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-charcoal/75">
                      {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-cream-200">
                      {ORDER_STAGES_META.map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => handleOrderStageUpdate(ord._id, st.key)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                            ord.status === st.key
                              ? 'bg-fresh text-white shadow-sm'
                              : 'bg-cream-100 hover:bg-cream-200 text-charcoal/80'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WAITER ORDER POS */}
        {tab === 'order' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-white rounded-2xl p-4 border border-burgundy-700/10 flex flex-col sm:flex-row gap-3">
                <select
                  value={selectedTableNumber}
                  onChange={(e) => setSelectedTableNumber(e.target.value)}
                  className="px-4 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm font-bold"
                >
                  {tables.map((t) => (
                    <option key={t._id} value={t.tableNumber}>
                      {t.label} ({t.status})
                    </option>
                  ))}
                </select>
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-charcoal/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Search dish to add to table order..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                {filteredMenu.map((dish) => (
                  <button
                    key={dish._id}
                    type="button"
                    onClick={() => addItemToOrder(dish)}
                    className="bg-white hover:border-burgundy-700 rounded-2xl p-4 border border-burgundy-700/10 text-left shadow-sm transition-all flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-saffron-700">
                        {dish.categoryName}
                      </span>
                      <p className="font-bold text-sm text-charcoal mt-0.5">{dish.name}</p>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-cream-200">
                      <span className="font-extrabold text-burgundy-700 text-sm">
                        ₹{dish.price}
                      </span>
                      <span className="text-xs font-bold text-fresh">+ Add</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={dispatchWaiterOrder}
              className="lg:col-span-4 bg-white rounded-2xl p-5 border border-burgundy-700/10 shadow-warm space-y-4 h-fit"
            >
              <h3 className="font-bold font-display text-lg">
                Order for Table {String(selectedTableNumber).padStart(2, '0')}
              </h3>

              {orderCart.length === 0 ? (
                <p className="text-xs text-charcoal/60">Tap dishes on the left to build order.</p>
              ) : (
                <div className="space-y-2.5">
                  {orderCart.map((it) => (
                    <div
                      key={it.menuItemId}
                      className="flex items-center justify-between text-xs bg-cream-100 p-2.5 rounded-xl"
                    >
                      <span className="font-semibold">
                        {it.quantity}× {it.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">₹{it.price * it.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setOrderCart((prev) =>
                              prev.filter((x) => x.menuItemId !== it.menuItemId)
                            )
                          }
                          className="text-burgundy-700 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <textarea
                rows={2}
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
                placeholder="Special kitchen instructions..."
                className="w-full px-3 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-xs"
              />

              <button
                type="submit"
                disabled={orderCart.length === 0}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-bold text-sm disabled:opacity-50"
              >
                Send Order & Generate KOT
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: WAITER ASSISTANCE CALLS */}
        {tab === 'requests' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold font-display">Customer Table Requests</h2>
            {waiterRequests.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-xs text-charcoal/60 border border-burgundy-700/10">
                No customer waiter requests yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {waiterRequests.map((reqDoc) => {
                  const active = ['Pending', 'Accepted', 'Waiter Assigned', 'In Progress'].includes(
                    reqDoc.status
                  );
                  return (
                    <div
                      key={reqDoc._id}
                      className={`bg-white rounded-2xl p-5 border shadow-card-soft space-y-3 ${
                        active ? 'border-saffron-500' : 'border-burgundy-700/10 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-xl bg-burgundy-700 text-cream text-xs font-bold">
                          Table {String(reqDoc.tableNumber).padStart(2, '0')}
                        </span>
                        <span className="text-xs font-bold text-saffron-700">{reqDoc.status}</span>
                      </div>
                      <p className="font-bold text-sm">{reqDoc.requestType}</p>
                      {reqDoc.message && (
                        <p className="text-xs text-charcoal/70">"{reqDoc.message}"</p>
                      )}
                      {active && (
                        <div className="flex gap-2 pt-2 border-t border-cream-200">
                          {reqDoc.status === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => handleWaiterRequestAction(reqDoc._id, 'Accepted')}
                              className="flex-1 py-1.5 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold"
                            >
                              Accept
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleWaiterRequestAction(reqDoc._id, 'Completed')}
                            className="flex-1 py-1.5 rounded-xl bg-fresh text-white text-xs font-bold"
                          >
                            Mark Completed
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: BILLING & PAYMENTS */}
        {tab === 'billing' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-burgundy-700/10 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold font-display text-lg">Recent & Active Bills</h2>
                <div className="flex items-center gap-2 text-xs">
                  <span>Discount ₹:</span>
                  <input
                    type="number"
                    min="0"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    className="w-20 px-2 py-1 rounded-lg bg-cream-100 border border-burgundy-700/15"
                  />
                </div>
              </div>

              <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
                {bills.map((b) => (
                  <button
                    key={b._id}
                    type="button"
                    onClick={() => setActiveBill(b)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                      activeBill?._id === b._id
                        ? 'border-burgundy-700 bg-burgundy-50'
                        : 'border-burgundy-700/10 bg-cream-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">
                        {b.billNumber} · Table {String(b.tableNumber).padStart(2, '0')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          b.paymentStatus === 'Paid'
                            ? 'bg-fresh/15 text-fresh'
                            : 'bg-saffron-500/20 text-saffron-700'
                        }`}
                      >
                        {b.paymentStatus}
                      </span>
                    </div>
                    <p className="text-xs text-charcoal/70 mt-1">Total Payable: ₹{b.totalAmount}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-burgundy-700/10 shadow-warm">
              {!activeBill ? (
                <p className="text-sm text-charcoal/60 text-center py-16">
                  Select a bill on the left or click <strong>Bill</strong> on an occupied table.
                </p>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-cream-200 pb-4">
                    <div>
                      <h3 className="text-xl font-bold font-display text-burgundy-700">
                        {activeBill.billNumber}
                      </h3>
                      <p className="text-xs text-charcoal/65">
                        Table {String(activeBill.tableNumber).padStart(2, '0')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePrintBill(activeBill)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-charcoal text-cream text-xs font-bold"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Bill</span>
                    </button>
                  </div>

                  <div className="space-y-2 text-sm">
                    {activeBill.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {it.quantity}× {it.name}
                        </span>
                        <span className="font-semibold">₹{it.lineTotal}</span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-cream-200 pt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>₹{activeBill.subtotal}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST ({activeBill.taxRate}%)</span>
                      <span>₹{activeBill.taxAmount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Service Charge ({activeBill.serviceChargeRate}%)</span>
                      <span>₹{activeBill.serviceCharge}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Discount</span>
                      <span>- ₹{activeBill.discount}</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-burgundy-700 pt-2 border-t border-cream-200">
                      <span>Final Amount</span>
                      <span>₹{activeBill.totalAmount}</span>
                    </div>
                  </div>

                  {activeBill.paymentStatus === 'Unpaid' ? (
                    <div className="pt-4 border-t border-cream-200 space-y-3">
                      <label className="block text-xs font-bold uppercase text-charcoal/65">
                        Select Payment Method
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {['Cash', 'Card', 'UPI', 'Dummy UPI'].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setPaymentMethod(m)}
                            className={`py-2.5 rounded-xl text-xs font-bold border ${
                              paymentMethod === m
                                ? 'bg-burgundy-700 text-cream border-burgundy-700'
                                : 'bg-cream-100 text-charcoal border-burgundy-700/15'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRecordPayment(activeBill._id)}
                        className="w-full py-3 rounded-xl bg-fresh hover:bg-fresh-600 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>Record ₹{activeBill.totalAmount} Payment & Free Table</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-fresh/15 text-fresh font-bold text-xs flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Bill Paid</span>
                      </span>
                      {activeBill.order && (
                        <Link
                          to={`/receipt/${activeBill.order}${
                            activeBill.uniqueTableId
                              ? `?table=${encodeURIComponent(activeBill.uniqueTableId)}`
                              : ''
                          }`}
                          className="px-3 py-1 rounded-lg bg-fresh text-white font-bold"
                        >
                          View Receipt →
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default WaiterDashboard;
