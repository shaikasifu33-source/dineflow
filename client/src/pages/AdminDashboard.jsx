import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import {
  AlertTriangle,
  Bell,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  FileDown,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import api from '../services/api';
import socket, { connectStaffSocket } from '../utils/socket';
import { useAuth } from '../context/AuthContext';
import { resolveFoodImage } from '../utils/imageUrl';
import { getOrderStageLabel } from '../utils/orderStages';
import { getTableMenuUrl } from '../utils/env';

const NAV_TABS = [
  { id: 'overview', label: 'Overview & Sales', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders & Status', icon: FolderKanban },
  { id: 'payments', label: 'Payments & Receipts', icon: CreditCard },
  { id: 'waiterRequests', label: 'Waiter Requests', icon: Bell },
  { id: 'tables', label: 'Tables & QR Codes', icon: QrCode },
  { id: 'menu', label: 'Menu & Categories', icon: UtensilsCrossed },
  { id: 'staff', label: 'Staff Management', icon: Users },
  { id: 'reservations', label: 'Reservations', icon: CalendarCheck },
  { id: 'inventory', label: 'Inventory', icon: Package },
];

const ORDER_STATUS_LIST = [
  'All',
  'ORDER PLACED',
  'ORDER ACCEPTED',
  'FOOD PREPARING',
  'FOOD READY',
  'OUT FOR SERVING',
  'SERVED',
  'COMPLETED',
  'CANCELLED',
];

const ACTIVE_REQUEST_STATUSES = ['Pending', 'Accepted', 'Waiter Assigned', 'In Progress'];

const playChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore autoplay restriction errors
  }
};

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundRef = useRef(true);
  soundRef.current = soundEnabled;

  // Data states
  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [selectedReceiptModal, setSelectedReceiptModal] = useState(null);
  const [paymentFilter, setPaymentFilter] = useState('all'); // all | simulated | paid
  const [waiterRequests, setWaiterRequests] = useState([]);
  const [inventory, setInventory] = useState([]);

  // Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [requestFilter, setRequestFilter] = useState('active'); // active | all

  // Forms
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingDish, setEditingDish] = useState(null);
  const [dishForm, setDishForm] = useState({
    name: '',
    description: '',
    price: '',
    categoryId: '',
    isVeg: true,
    prepTime: '15 min',
    spiceLevel: 'Medium',
    isAvailable: true,
    isSignature: false,
    isRecommended: false,
    isTodaySpecial: false,
  });
  const [dishImageFile, setDishImageFile] = useState(null);

  const [newTableForm, setNewTableForm] = useState({ tableNumber: '', capacity: 4 });
  const [editingTable, setEditingTable] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    employeeId: '',
    password: '',
    role: 'waiter',
    phone: '',
  });

  const [invForm, setInvForm] = useState({
    itemName: '',
    category: 'Grains & Spices',
    quantity: '',
    unit: 'kg',
    reorderThreshold: 10,
    supplier: '',
  });

  const notify = (msg) => {
    setErrorMsg('');
    setNotice(msg);
  };

  const fail = (err, fallback) => {
    setNotice('');
    setErrorMsg(err?.response?.data?.message || fallback);
  };

  const loadAllAdminData = useCallback(async () => {
    try {
      const [ov, cat, menu, tbl, stf, resv, ord, reqs, inv, payRes, rcptRes] =
        await Promise.all([
          api.get('/admin/reports/overview'),
          api.get('/categories'),
          api.get('/menu'),
          api.get('/tables'),
          api.get('/admin/staff'),
          api.get('/reservations'),
          api.get('/orders'),
          api.get('/waiter-requests'),
          api.get('/admin/inventory'),
          api.get('/payments'),
          api.get('/receipts'),
        ]);

      setOverview(ov.data?.data || null);
      const cats = cat.data?.data || [];
      setCategories(cats);
      setDishForm((prev) =>
        !prev.categoryId && cats.length > 0 ? { ...prev, categoryId: cats[0]._id } : prev
      );
      setMenuItems(menu.data?.data || []);
      setTables(tbl.data?.data || []);
      setStaffList(stf.data?.data || []);
      setReservations(resv.data?.data || []);
      setOrders(ord.data?.data || []);
      setWaiterRequests(reqs.data?.data || []);
      setInventory(inv.data?.data || []);
      setPayments(payRes.data?.data || []);
      setReceipts(rcptRes.data?.data || []);
    } catch (err) {
      fail(err, 'Failed to load restaurant management data.');
    }
  }, []);

  useEffect(() => {
    loadAllAdminData();
    connectStaffSocket('admin');

    const refresh = () => loadAllAdminData();
    const onNewOrder = ({ order }) => {
      if (soundRef.current) playChime();
      if (order?.orderNumber) {
        setNotice(`New Order ${order.orderNumber} received for Table ${String(order.tableNumber).padStart(2, '0')}!`);
      }
      loadAllAdminData();
    };
    const onNewWaiterRequest = (reqDoc) => {
      if (soundRef.current) playChime();
      if (reqDoc?.tableNumber) {
        setNotice(
          `Call Waiter Alert · Table ${String(reqDoc.tableNumber).padStart(2, '0')}: ${reqDoc.requestType}`
        );
      }
      loadAllAdminData();
    };

    const onPendingPayment = ({ order, payment }) => {
      if (soundRef.current) playChime();
      if (order?.orderNumber) {
        setNotice(
          `Payment Verification Needed · ${order.orderNumber} (Table ${String(
            order.tableNumber
          ).padStart(2, '0')}) · ${payment?.method || 'UPI'}`
        );
      }
      loadAllAdminData();
    };

    socket.on('new-order', onNewOrder);
    socket.on('order:created', refresh);
    socket.on('order-status-updated', refresh);
    socket.on('kot:statusUpdated', refresh);
    socket.on('table-status-updated', refresh);
    socket.on('table:updated', refresh);
    socket.on('bill:paid', refresh);
    socket.on('payment:pending', onPendingPayment);
    socket.on('payment:verified', refresh);
    socket.on('reservation:created', refresh);
    socket.on('waiter-request-created', onNewWaiterRequest);
    socket.on('waiter-request-accepted', refresh);
    socket.on('waiter-request-completed', refresh);
    socket.on('menu:updated', refresh);

    return () => {
      socket.off('new-order', onNewOrder);
      socket.off('order:created', refresh);
      socket.off('order-status-updated', refresh);
      socket.off('kot:statusUpdated', refresh);
      socket.off('table-status-updated', refresh);
      socket.off('table:updated', refresh);
      socket.off('bill:paid', refresh);
      socket.off('payment:pending', onPendingPayment);
      socket.off('payment:verified', refresh);
      socket.off('reservation:created', refresh);
      socket.off('waiter-request-created', onNewWaiterRequest);
      socket.off('waiter-request-accepted', refresh);
      socket.off('waiter-request-completed', refresh);
      socket.off('menu:updated', refresh);
    };
  }, [loadAllAdminData]);

  // -------- MENU & CATEGORY HANDLERS --------
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      await api.post('/categories', { name: newCategoryName.trim() });
      setNewCategoryName('');
      notify('Category added.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not add category.');
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      notify('Category deleted.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not delete category.');
    }
  };

  const handleSaveDish = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('name', dishForm.name);
      formData.append('description', dishForm.description);
      formData.append('price', dishForm.price);
      formData.append('categoryId', dishForm.categoryId);
      formData.append('isVeg', String(dishForm.isVeg));
      formData.append('prepTime', dishForm.prepTime);
      formData.append('spiceLevel', dishForm.spiceLevel);
      formData.append('isAvailable', String(dishForm.isAvailable));
      formData.append('isSignature', String(dishForm.isSignature));
      formData.append('isRecommended', String(dishForm.isRecommended));
      formData.append('isTodaySpecial', String(dishForm.isTodaySpecial));
      if (dishImageFile) {
        formData.append('image', dishImageFile);
      }

      if (editingDish) {
        await api.put(`/menu/${editingDish._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        notify(`Updated "${dishForm.name}".`);
      } else {
        await api.post('/menu', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        notify(`Added "${dishForm.name}" to menu.`);
      }

      setEditingDish(null);
      setDishImageFile(null);
      setDishForm({
        name: '',
        description: '',
        price: '',
        categoryId: categories[0]?._id || '',
        isVeg: true,
        prepTime: '15 min',
        spiceLevel: 'Medium',
        isAvailable: true,
        isSignature: false,
        isRecommended: false,
        isTodaySpecial: false,
      });
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not save food item.');
    }
  };

  const startEditDish = (dish) => {
    setEditingDish(dish);
    setDishForm({
      name: dish.name,
      description: dish.description,
      price: dish.price,
      categoryId: dish.category?._id || dish.category || '',
      isVeg: dish.isVeg,
      prepTime: dish.prepTime,
      spiceLevel: dish.spiceLevel,
      isAvailable: dish.isAvailable,
      isSignature: Boolean(dish.isSignature),
      isRecommended: Boolean(dish.isRecommended),
      isTodaySpecial: Boolean(dish.isTodaySpecial),
    });
    setDishImageFile(null);
  };

  const handleToggleAvailability = async (id) => {
    try {
      await api.patch(`/menu/${id}/availability`);
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not update availability.');
    }
  };

  const handleDeleteDish = async (id) => {
    try {
      await api.delete(`/menu/${id}`);
      notify('Dish removed from menu.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not delete dish.');
    }
  };

  // -------- TABLE & QR CODE HANDLERS --------
  const handleCreateTable = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tables', newTableForm);
      setNewTableForm({ tableNumber: '', capacity: 4 });
      notify('Table & unique QR code created.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not create table.');
    }
  };

  const handleSaveEditedTable = async (e) => {
    e.preventDefault();
    if (!editingTable) return;
    try {
      await api.put(`/tables/${editingTable._id}`, {
        label: editingTable.label,
        capacity: Number(editingTable.capacity),
        status: editingTable.status,
      });
      setEditingTable(null);
      notify('Table details updated.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not update table.');
    }
  };

  const handleRegenerateQR = async (tableId) => {
    try {
      const res = await api.post(`/tables/${tableId}/qr`);
      notify(res.data?.message || 'Unique QR code regenerated.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Failed to regenerate QR code.');
    }
  };

  const handleDownloadQR = (table) => {
    if (!table.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = table.qrCodeDataUrl;
    link.download = `dineflow-table-${String(table.tableNumber).padStart(2, '0')}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAllQRPdf = async () => {
    setDownloadingPdf(true);
    try {
      const res = await api.get('/tables/qr/pdf', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'dineflow-table-qr-codes.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      notify('Printable PDF with all table QR codes downloaded.');
    } catch (err) {
      fail(err, 'Could not generate printable QR PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintQR = (table) => {
    const win = window.open('', '_blank', 'width=420,height=560');
    if (!win) return;
    win.document.write(`
      <html>
        <head><title>DineFlow QR - ${table.label}</title></head>
        <body style="font-family: Georgia, serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; background:#FFF7EC;">
          <div style="border: 3px solid #641E35; border-radius: 24px; padding: 32px; text-align:center; background:#FFF7EC; width:300px;">
            <h1 style="margin:0; color:#641E35; letter-spacing:3px; font-size:26px;">DINEFLOW</h1>
            <p style="margin:6px 0 18px; color:#FF8738; font-family:sans-serif; font-size:12px; font-weight:700; text-transform:uppercase;">
              Authentic Indian Dining
            </p>
            <img src="${table.qrCodeDataUrl}" style="width:220px; height:220px; border-radius:12px; border:2px solid #FFC857;" />
            <h2 style="margin:18px 0 6px; color:#202124; font-size:24px;">${table.label}</h2>
            <p style="margin:0 0 6px; font-family:monospace; font-size:11px; color:#666;">${table.uniqueTableId}</p>
            <p style="margin:0; font-family:sans-serif; font-size:12px; color:#641E35; font-weight:600;">
              Scan QR to View Digital Menu & Order
            </p>
          </div>
          <script>window.onload = function(){ window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handleDeleteTable = async (id) => {
    try {
      await api.delete(`/tables/${id}`);
      notify('Table deleted.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not delete table.');
    }
  };

  // -------- ORDER & PAYMENT HANDLERS --------
  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      const res = await api.patch(`/orders/${orderId}/status`, { status });
      notify(res.data?.message || `Order updated to ${status}.`);
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not update order status.');
    }
  };

  const handleUpdateOrderPayment = async (orderId, paymentStatus) => {
    try {
      await api.patch(`/orders/${orderId}/payment`, { paymentStatus });
      notify(`Order payment marked as ${paymentStatus}.`);
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not update payment status.');
    }
  };

  const handleVerifyPaymentRecord = async (paymentId) => {
    try {
      const res = await api.post(`/payments/${paymentId}/verify`);
      notify(res.data?.message || 'Payment verified and receipt generated.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not verify payment.');
    }
  };

  // -------- WAITER REQUEST HANDLERS --------
  const handleUpdateWaiterRequest = async (reqId, payload) => {
    try {
      const res = await api.patch(`/waiter-requests/${reqId}`, payload);
      notify(res.data?.message || 'Waiter request updated.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not update waiter request.');
    }
  };

  // -------- STAFF HANDLERS --------
  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/staff', staffForm);
      notify(res.data?.message || 'Staff account created.');
      setStaffForm({
        name: '',
        email: '',
        employeeId: '',
        password: '',
        role: 'waiter',
        phone: '',
      });
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not create staff account.');
    }
  };

  const handleToggleStaff = async (id) => {
    try {
      await api.patch(`/admin/staff/${id}/toggle`);
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not toggle staff status.');
    }
  };

  // -------- RESERVATION & INVENTORY HANDLERS --------
  const handleReservationStatus = async (id, status) => {
    try {
      await api.patch(`/reservations/${id}/status`, { status });
      notify(`Reservation marked ${status}.`);
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not update reservation.');
    }
  };

  const handleCreateInventory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/inventory', invForm);
      setInvForm({
        itemName: '',
        category: 'Grains & Spices',
        quantity: '',
        unit: 'kg',
        reorderThreshold: 10,
        supplier: '',
      });
      notify('Inventory item added.');
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not add inventory item.');
    }
  };

  const handleRestock = async (item, delta) => {
    try {
      await api.put(`/admin/inventory/${item._id}`, {
        quantity: Math.max(0, item.quantity + delta),
      });
      loadAllAdminData();
    } catch (err) {
      fail(err, 'Could not update stock.');
    }
  };

  const openReceiptDetails = async (orderOrReceiptId) => {
    try {
      const res = await api.get(`/receipts/${orderOrReceiptId}`);
      setSelectedReceiptModal(res.data?.data || null);
    } catch (err) {
      fail(err, 'No receipt found for this order yet.');
    }
  };

  const handleDownloadAdminReceiptPdf = async (receiptNumber) => {
    try {
      const res = await api.get(`/receipts/${receiptNumber}/pdf`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dineflow-receipt-${receiptNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      fail(err, 'Failed to download receipt PDF.');
    }
  };

  const metrics = overview?.metrics || {};
  const activeWaiterReqList = useMemo(
    () => waiterRequests.filter((r) => ACTIVE_REQUEST_STATUSES.includes(r.status)),
    [waiterRequests]
  );
  const requestingTableNumbers = useMemo(
    () => new Set(activeWaiterReqList.map((r) => r.tableNumber)),
    [activeWaiterReqList]
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      const statusOk = orderStatusFilter === 'All' || ord.status === orderStatusFilter;
      const q = orderSearch.trim().toLowerCase();
      const searchOk =
        !q ||
        ord.orderNumber?.toLowerCase().includes(q) ||
        String(ord.tableNumber).includes(q);
      return statusOk && searchOk;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const displayedWaiterRequests = useMemo(() => {
    return requestFilter === 'active' ? activeWaiterReqList : waiterRequests;
  }, [requestFilter, activeWaiterReqList, waiterRequests]);

  const waiterStaffOptions = useMemo(
    () => staffList.filter((s) => ['waiter', 'admin'].includes(s.role) && s.isActive),
    [staffList]
  );

  return (
    <div className="min-h-screen bg-cream text-charcoal flex flex-col">
      {/* Header */}
      <header className="bg-charcoal-950 text-cream px-4 sm:px-6 py-3.5 border-b border-white/10 flex items-center justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            className="lg:hidden p-2 rounded-xl bg-white/10 text-cream"
            aria-label="Toggle admin sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center">
            <UtensilsCrossed className="w-4 h-4 text-cream" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-none">
              DINE<span className="text-gold-400">FLOW</span> Owner Suite
            </h1>
            <p className="text-[11px] text-cream/60 mt-0.5">{user?.name}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className={`p-2 rounded-xl text-xs font-semibold ${
              soundEnabled ? 'bg-fresh/20 text-emerald-300' : 'bg-white/10 text-cream/60'
            }`}
            title={soundEnabled ? 'Notification chime ON' : 'Notification chime OFF'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {activeWaiterReqList.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('waiterRequests')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold animate-pulse"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{activeWaiterReqList.length} Call(s)</span>
            </button>
          )}

          <Link
            to="/waiter"
            className="hidden sm:inline-block px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
          >
            Waiter View
          </Link>
          <Link
            to="/kitchen"
            className="hidden sm:inline-block px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
          >
            Kitchen KDS
          </Link>
          <button
            type="button"
            onClick={loadAllAdminData}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/15"
            title="Refresh data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/15 text-xs font-semibold hover:bg-white/10"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-[65px] left-0 h-[calc(100vh-65px)] w-64 bg-charcoal text-cream border-r border-white/10 p-4 z-30 transition-transform lg:translate-x-0 overflow-y-auto ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="space-y-1.5">
            {NAV_TABS.map((item) => {
              const Icon = item.icon;
              const badgeCount =
                item.id === 'waiterRequests'
                  ? activeWaiterReqList.length
                  : item.id === 'orders'
                  ? metrics.pendingOrders || 0
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    activeTab === item.id
                      ? 'bg-gradient-to-r from-burgundy-700 to-saffron-600 text-cream shadow-warm'
                      : 'text-cream/75 hover:bg-white/10 hover:text-cream'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {badgeCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-saffron-500 text-charcoal text-[10px] font-extrabold">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Panel */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {notice && (
            <div className="p-3.5 rounded-2xl bg-fresh/15 border border-fresh/40 text-charcoal text-xs font-bold flex items-center justify-between">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice('')}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-burgundy-700/15 border border-burgundy-700/40 text-burgundy-900 text-xs font-bold flex items-center justify-between">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg('')}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW & ANALYTICS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Total Demo + Counter Revenue',
                    value: `₹${metrics.totalRevenue || 0} (Today ₹${metrics.todayRevenue || 0})`,
                    sub: `Simulated Demo UPI: ₹${metrics.simulatedDemoRevenue || 0} (${metrics.simulatedDemoCount || 0} txns) · Counter: ₹${metrics.counterRevenue || 0}`,
                    tone: 'text-burgundy-700',
                  },
                  {
                    label: 'Orders (Total / Pending / Completed)',
                    value: `${metrics.totalOrders || 0} / ${metrics.pendingOrders || 0} / ${metrics.completedOrders || 0}`,
                    sub: 'Live orders synced from QR & Waiter POS',
                    tone: 'text-charcoal',
                  },
                  {
                    label: 'Tables (Total / Active / Free)',
                    value: `${metrics.totalTables || 0} / ${metrics.activeTables || 0} / ${metrics.availableTables || 0}`,
                    sub: 'Unique QR tables monitored live',
                    tone: 'text-fresh',
                  },
                  {
                    label: 'Available Items / Active Calls',
                    value: `${metrics.availableMenuItems || 0} / ${metrics.activeWaiterRequests || 0}`,
                    sub: 'Menu availability & table service queue',
                    tone: 'text-saffron-600',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white rounded-2xl p-5 border border-burgundy-700/10 shadow-card-soft"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal/55">
                      {kpi.label}
                    </p>
                    <p className={`text-xl font-extrabold mt-2 ${kpi.tone}`}>{kpi.value}</p>
                    <p className="text-[11px] text-charcoal/60 mt-1">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {(metrics.simulatedDemoRevenue > 0 || metrics.simulatedDemoCount > 0) && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      <strong>Simulated Revenue Notice:</strong> ₹{metrics.simulatedDemoRevenue || 0}{' '}
                      ({metrics.simulatedDemoCount || 0} payment(s)) came from{' '}
                      <strong>Dummy UPI / Demo Payment</strong> simulations (no real money transferred).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('payments')}
                    className="px-3 py-1 rounded-lg bg-amber-600 text-white font-bold"
                  >
                    View Payment History
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-5 border border-burgundy-700/10 shadow-card-soft">
                  <h3 className="font-bold font-display text-lg mb-4">
                    Daily Revenue (MongoDB Live)
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={overview?.dailySales || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEDCC3" />
                        <XAxis dataKey="_id" fontSize={11} />
                        <YAxis fontSize={11} />
                        <Tooltip formatter={(val) => [`₹${val}`, 'Revenue']} />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#641E35"
                          fill="#FF8738"
                          fillOpacity={0.25}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-burgundy-700/10 shadow-card-soft">
                  <h3 className="font-bold font-display text-lg mb-4">Popular Dishes</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview?.popularDishes || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEDCC3" />
                        <XAxis dataKey="name" fontSize={10} />
                        <YAxis fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="orders" fill="#641E35" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Recent Orders Overview */}
              <div className="bg-white rounded-2xl p-5 border border-burgundy-700/10 shadow-card-soft space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold font-display text-lg">Recent Orders</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-burgundy-700 underline"
                  >
                    Manage All Orders →
                  </button>
                </div>
                {(overview?.recentOrders || []).length === 0 ? (
                  <p className="text-xs text-charcoal/60">No orders placed yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(overview?.recentOrders || []).map((ord) => (
                      <div
                        key={ord._id}
                        className="p-3.5 rounded-xl bg-cream-100 border border-burgundy-700/10 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-sm">
                            {ord.orderNumber} · Table {String(ord.tableNumber).padStart(2, '0')}
                          </p>
                          <p className="text-xs text-charcoal/65 truncate max-w-xs">
                            {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-extrabold text-burgundy-700 text-sm">
                            ₹{ord.totalAmount || ord.subtotal}
                          </p>
                          <span className="inline-block px-2 py-0.5 rounded-full bg-white text-[10px] font-bold">
                            {ord.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ORDER MANAGEMENT */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl p-5 border border-burgundy-700/10 shadow-card-soft flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold font-display text-xl">Live Order Management</h2>
                  <p className="text-xs text-charcoal/65">
                    Update order progress stages in real time — customers see updates instantly via Socket.IO.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-charcoal/45 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Order ID or Table #"
                      className="pl-9 pr-3 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-xs"
                    />
                  </div>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-xs font-semibold"
                  >
                    {ORDER_STATUS_LIST.map((s) => (
                      <option key={s} value={s}>
                        {s === 'All' ? 'All Statuses' : getOrderStageLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3.5">
                {filteredOrders.length === 0 ? (
                  <div className="bg-white rounded-2xl p-10 text-center text-xs text-charcoal/60 border border-burgundy-700/10">
                    No matching orders found.
                  </div>
                ) : (
                  filteredOrders.map((ord) => (
                    <div
                      key={ord._id}
                      className="bg-white rounded-2xl p-5 border border-burgundy-700/10 shadow-card-soft space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cream-200 pb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-base text-burgundy-700">
                              {ord.orderNumber}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-charcoal text-cream text-xs font-bold">
                              Table {String(ord.tableNumber).padStart(2, '0')}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-cream-200 text-charcoal text-[11px] font-bold">
                              {ord.source?.toUpperCase()}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                ord.paymentStatus === 'Paid'
                                  ? 'bg-fresh/15 text-fresh'
                                  : 'bg-saffron-500/20 text-saffron-700'
                              }`}
                            >
                              {ord.paymentMethod === 'Dummy UPI'
                                ? 'Dummy UPI (Simulated Demo)'
                                : ord.paymentMethod || 'Pay at Counter'}{' '}
                              · {ord.paymentStatus || 'Pending'}
                            </span>
                          </div>
                          <p className="text-xs text-charcoal/60 mt-1">
                            {ord.orderDate || new Date(ord.createdAt).toLocaleDateString()} ·{' '}
                            {ord.orderTime || new Date(ord.createdAt).toLocaleTimeString()}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-lg font-extrabold text-burgundy-700">
                            ₹{ord.totalAmount || ord.subtotal}
                          </p>
                          <p className="text-[11px] text-charcoal/60">
                            Subtotal ₹{ord.subtotal} + Tax/Svc ₹{(ord.taxAmount || 0) + (ord.serviceCharge || 0)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="space-y-1">
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between">
                              <span className="font-semibold">
                                {it.quantity}× {it.name}
                                {it.customization ? ` (${it.customization})` : ''}
                              </span>
                              <span>₹{it.price * it.quantity}</span>
                            </div>
                          ))}
                        </div>

                        {ord.specialInstructions && (
                          <div className="p-2.5 rounded-xl bg-gold-50 border border-gold-400/35 text-xs">
                            <strong>Special Instructions:</strong> {ord.specialInstructions}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-cream-200">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ORDER_STATUS_LIST.filter((s) => s !== 'All').map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleUpdateOrderStatus(ord._id, st)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                                ord.status === st
                                  ? st === 'CANCELLED'
                                    ? 'bg-burgundy-700 text-cream'
                                    : 'bg-fresh text-white shadow-sm'
                                  : 'bg-cream-100 hover:bg-cream-200 text-charcoal/80'
                              }`}
                            >
                              {getOrderStageLabel(st)}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {ord.paymentStatus === 'Paid' ? (
                            <button
                              type="button"
                              onClick={() => openReceiptDetails(ord._id)}
                              className="px-3 py-1 rounded-lg bg-fresh/15 text-fresh text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <Receipt className="w-3 h-3" /> View Receipt
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderPayment(ord._id, 'Paid')}
                              className="px-3 py-1 rounded-lg bg-burgundy-700 text-cream text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3 h-3" />{' '}
                              {ord.paymentStatus === 'CASH PENDING'
                                ? 'Confirm Cash Collected'
                                : ['UPI', 'UPI QR Code', 'UPI ID'].includes(ord.paymentMethod)
                                ? 'Verify UPI Paid'
                                : 'Mark Paid'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2B: PAYMENTS & RECEIPTS HISTORY */}
          {activeTab === 'payments' && (
            <div className="space-y-5">
              <div className="bg-charcoal text-cream rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="font-bold font-display text-xl text-gold-400">
                    Payment History & Digital Receipts
                  </h2>
                  <p className="text-xs text-cream/75 mt-1">
                    Simulated Demo UPI payments are explicitly tagged so they are never mistaken for real banking revenue.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {[
                    { id: 'all', label: `All (${payments.length})` },
                    {
                      id: 'paid',
                      label: `Paid (${payments.filter((p) => ['Paid', 'Completed'].includes(p.status)).length})`,
                    },
                    {
                      id: 'simulated',
                      label: `Simulated Demo (${payments.filter((p) => p.isSimulated || ['Dummy UPI', 'Demo Payment'].includes(p.method)).length})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPaymentFilter(f.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold ${
                        paymentFilter === f.id
                          ? 'bg-saffron-500 text-charcoal'
                          : 'bg-white/10 text-cream'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl p-4 border border-burgundy-700/10">
                  <p className="text-[11px] font-bold uppercase text-charcoal/55">
                    Simulated Demo Revenue (Dummy UPI)
                  </p>
                  <p className="text-2xl font-extrabold text-amber-700 mt-1">
                    ₹{metrics.simulatedDemoRevenue || 0}
                  </p>
                  <p className="text-[11px] text-charcoal/60 mt-0.5">
                    {metrics.simulatedDemoCount || 0} simulated transaction(s) · No real money
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-burgundy-700/10">
                  <p className="text-[11px] font-bold uppercase text-charcoal/55">
                    Counter / Staff Recorded Revenue
                  </p>
                  <p className="text-2xl font-extrabold text-fresh mt-1">
                    ₹{metrics.counterRevenue || 0}
                  </p>
                  <p className="text-[11px] text-charcoal/60 mt-0.5">Cash, Card & Counter entries</p>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-burgundy-700/10">
                  <p className="text-[11px] font-bold uppercase text-charcoal/55">
                    Stored Digital Receipts
                  </p>
                  <p className="text-2xl font-extrabold text-burgundy-700 mt-1">
                    {receipts.length}
                  </p>
                  <p className="text-[11px] text-charcoal/60 mt-0.5">PDF & Print ready in MongoDB</p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-burgundy-700/10 shadow-card-soft overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-cream-100 text-charcoal/70 uppercase text-[11px]">
                      <tr>
                        <th className="text-left px-4 py-3">Transaction / Receipt</th>
                        <th className="text-left px-4 py-3">Order & Table</th>
                        <th className="text-left px-4 py-3">Method & Classification</th>
                        <th className="text-left px-4 py-3">Status</th>
                        <th className="text-right px-4 py-3">Amount</th>
                        <th className="text-right px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-200">
                      {payments
                        .filter((p) => {
                          if (paymentFilter === 'paid') {
                            return ['Paid', 'Completed'].includes(p.status);
                          }
                          if (paymentFilter === 'simulated') {
                            return p.isSimulated || ['Dummy UPI', 'Demo Payment'].includes(p.method);
                          }
                          return true;
                        })
                        .map((p) => {
                          const isSim =
                            p.isSimulated || ['Dummy UPI', 'Demo Payment'].includes(p.method);
                          const orderNum = p.orderNumber || p.order?.orderNumber || '—';
                          return (
                            <tr key={p._id} className="hover:bg-cream-50">
                              <td className="px-4 py-3">
                                <p className="font-bold font-mono text-charcoal">
                                  {p.transactionRef || '—'}
                                </p>
                                <p className="text-[11px] text-charcoal/55">
                                  {p.receiptNumber ? `${p.receiptNumber} · ` : ''}
                                  {new Date(p.createdAt).toLocaleString('en-IN')}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-bold text-burgundy-700">{orderNum}</p>
                                <p className="text-[11px] text-charcoal/65">
                                  Table {String(p.tableNumber).padStart(2, '0')} ·{' '}
                                  {p.bill?.billNumber || ''}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                    isSim
                                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                      : 'bg-cream-200 text-charcoal'
                                  }`}
                                >
                                  {isSim
                                    ? `DEMO / SIMULATED · ${p.method}`
                                    : p.method}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                    p.status === 'Paid' || p.status === 'Completed'
                                      ? 'bg-fresh/15 text-fresh'
                                      : p.status === 'Cancelled' || p.status === 'Failed'
                                      ? 'bg-burgundy-700/15 text-burgundy-700'
                                      : 'bg-saffron-500/20 text-saffron-700'
                                  }`}
                                >
                                  {p.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-extrabold text-sm text-charcoal">
                                ₹{p.amount}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {['Paid', 'Completed'].includes(p.status) &&
                                (p.receiptNumber || p.order?._id || p.order) ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openReceiptDetails(
                                          p.receiptNumber || p.order?._id || p.order
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-burgundy-700 text-cream font-bold inline-flex items-center gap-1"
                                    >
                                      <FileText className="w-3 h-3" /> Details
                                    </button>
                                    {p.receiptNumber && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDownloadAdminReceiptPdf(p.receiptNumber)
                                        }
                                        className="px-2.5 py-1 rounded-lg bg-charcoal text-cream font-bold inline-flex items-center gap-1"
                                      >
                                        <Download className="w-3 h-3" /> PDF
                                      </button>
                                    )}
                                  </div>
                                ) : ['Pending', 'CASH PENDING'].includes(p.status) ? (
                                  <button
                                    type="button"
                                    onClick={() => handleVerifyPaymentRecord(p._id)}
                                    className="px-2.5 py-1 rounded-lg bg-fresh text-white font-bold inline-flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    {p.status === 'CASH PENDING' ? 'Confirm Cash' : 'Verify Paid'}
                                  </button>
                                ) : (
                                  <span className="text-charcoal/40">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                {payments.length === 0 && (
                  <p className="p-8 text-center text-xs text-charcoal/60">
                    No payment records found yet.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: WAITER REQUESTS MANAGEMENT */}
          {activeTab === 'waiterRequests' && (
            <div className="space-y-5">
              <div className="bg-charcoal text-cream rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-bold font-display text-xl text-gold-400">
                    WAITER REQUESTS
                  </h2>
                  <p className="text-xs text-cream/75 mt-1">
                    Real-time table assistance calls submitted by customers via QR menu.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRequestFilter('active')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                      requestFilter === 'active'
                        ? 'bg-saffron-500 text-charcoal'
                        : 'bg-white/10 text-cream'
                    }`}
                  >
                    Active ({activeWaiterReqList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRequestFilter('all')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                      requestFilter === 'all'
                        ? 'bg-saffron-500 text-charcoal'
                        : 'bg-white/10 text-cream'
                    }`}
                  >
                    All History ({waiterRequests.length})
                  </button>
                </div>
              </div>

              {displayedWaiterRequests.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center text-xs text-charcoal/60 border border-burgundy-700/10">
                  No {requestFilter === 'active' ? 'active ' : ''}waiter requests right now.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayedWaiterRequests.map((reqDoc) => {
                    const isActive = ACTIVE_REQUEST_STATUSES.includes(reqDoc.status);
                    return (
                      <div
                        key={reqDoc._id}
                        className={`bg-white rounded-2xl p-5 border shadow-card-soft space-y-3 ${
                          isActive
                            ? 'border-saffron-500 ring-2 ring-saffron-500/20'
                            : 'border-burgundy-700/10 opacity-85'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 rounded-xl bg-burgundy-700 text-cream text-xs font-extrabold">
                              Table {String(reqDoc.tableNumber).padStart(2, '0')}
                            </span>
                            <span className="text-xs font-bold text-charcoal/60">
                              {reqDoc.requestId}
                            </span>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              reqDoc.status === 'Completed'
                                ? 'bg-fresh/15 text-fresh'
                                : reqDoc.status === 'Pending'
                                ? 'bg-saffron-500 text-charcoal animate-pulse'
                                : 'bg-gold-400/25 text-charcoal'
                            }`}
                          >
                            {reqDoc.status}
                          </span>
                        </div>

                        <div>
                          <p className="text-base font-bold text-charcoal">{reqDoc.requestType}</p>
                          {reqDoc.message && (
                            <p className="text-xs text-charcoal/75 mt-1">"{reqDoc.message}"</p>
                          )}
                          <p className="text-[11px] text-charcoal/55 mt-1.5">
                            Requested: {new Date(reqDoc.createdAt).toLocaleString('en-IN')}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-cream-200 flex flex-wrap items-center justify-between gap-2">
                          <select
                            value={reqDoc.assignedStaff?._id || reqDoc.assignedStaff || ''}
                            onChange={(e) =>
                              handleUpdateWaiterRequest(reqDoc._id, {
                                assignedStaffId: e.target.value,
                              })
                            }
                            className="px-3 py-1.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-xs font-semibold"
                          >
                            <option value="">Assign Staff...</option>
                            {waiterStaffOptions.map((st) => (
                              <option key={st._id} value={st._id}>
                                {st.name} ({st.employeeId || st.role})
                              </option>
                            ))}
                          </select>

                          <div className="flex flex-wrap gap-1.5">
                            {reqDoc.status === 'Pending' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateWaiterRequest(reqDoc._id, { status: 'Accepted' })
                                }
                                className="px-3 py-1.5 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold"
                              >
                                Accept
                              </button>
                            )}
                            {isActive && reqDoc.status !== 'In Progress' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateWaiterRequest(reqDoc._id, { status: 'In Progress' })
                                }
                                className="px-3 py-1.5 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
                              >
                                In Progress
                              </button>
                            )}
                            {isActive && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateWaiterRequest(reqDoc._id, { status: 'Completed' })
                                }
                                className="px-3 py-1.5 rounded-xl bg-fresh text-white text-xs font-bold"
                              >
                                Complete
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TABLES & QR CODE MANAGEMENT */}
          {activeTab === 'tables' && (
            <div className="space-y-6">
              <div className="bg-charcoal text-cream rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div>
                  <h2 className="font-bold font-display text-xl text-gold-400">
                    Table & Dynamic QR Code Management
                  </h2>
                  <p className="text-xs text-cream/75 mt-1">
                    Every table has a cryptographically unique QR identifier validated by MongoDB.
                    Download individual PNGs or export a printable PDF of all tables.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={handleDownloadAllQRPdf}
                    className="px-4 py-2 rounded-xl bg-gold-400 hover:bg-gold-300 text-charcoal text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>{downloadingPdf ? 'Generating PDF...' : 'Download All QRs (PDF)'}</span>
                  </button>

                  <form onSubmit={handleCreateTable} className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      placeholder="Table #"
                      value={newTableForm.tableNumber}
                      onChange={(e) =>
                        setNewTableForm({ ...newTableForm, tableNumber: e.target.value })
                      }
                      className="w-24 px-3 py-2 rounded-xl bg-charcoal-950 border border-white/15 text-xs text-cream"
                      required
                    />
                    <input
                      type="number"
                      min="1"
                      placeholder="Seats"
                      value={newTableForm.capacity}
                      onChange={(e) =>
                        setNewTableForm({ ...newTableForm, capacity: e.target.value })
                      }
                      className="w-20 px-3 py-2 rounded-xl bg-charcoal-950 border border-white/15 text-xs text-cream"
                      required
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Table
                    </button>
                  </form>
                </div>
              </div>

              {editingTable && (
                <form
                  onSubmit={handleSaveEditedTable}
                  className="bg-white rounded-2xl p-5 border-2 border-burgundy-700/30 shadow-warm flex flex-wrap items-end gap-4"
                >
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-charcoal/60 mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      value={editingTable.label}
                      onChange={(e) =>
                        setEditingTable({ ...editingTable, label: e.target.value })
                      }
                      className="px-3 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-xs font-semibold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-charcoal/60 mb-1">
                      Capacity
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={editingTable.capacity}
                      onChange={(e) =>
                        setEditingTable({ ...editingTable, capacity: e.target.value })
                      }
                      className="w-24 px-3 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-xs font-semibold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-charcoal/60 mb-1">
                      Occupancy Status
                    </label>
                    <select
                      value={editingTable.status}
                      onChange={(e) =>
                        setEditingTable({ ...editingTable, status: e.target.value })
                      }
                      className="px-3 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-xs font-semibold"
                    >
                      {['Available', 'Occupied', 'Reserved', 'Billing', 'Cleaning'].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
                    >
                      Save Table
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingTable(null)}
                      className="px-4 py-2 rounded-xl bg-cream-200 text-charcoal text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {tables.map((tbl) => {
                  const hasAlert = requestingTableNumbers.has(tbl.tableNumber);
                  return (
                    <div
                      key={tbl._id}
                      className={`bg-white rounded-2xl p-5 border shadow-card-soft flex flex-col items-center text-center space-y-3 ${
                        hasAlert
                          ? 'border-saffron-500 ring-2 ring-saffron-500/30'
                          : 'border-burgundy-700/10'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className="font-bold font-display text-lg text-burgundy-700">
                          {tbl.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            tbl.status === 'Available'
                              ? 'bg-fresh/15 text-fresh'
                              : tbl.status === 'Occupied'
                              ? 'bg-burgundy-700/15 text-burgundy-700'
                              : 'bg-saffron-500/20 text-saffron-700'
                          }`}
                        >
                          {tbl.status} · {tbl.capacity} Seats
                        </span>
                      </div>

                      {hasAlert && (
                        <span className="w-full py-1 rounded-lg bg-saffron-500 text-charcoal text-[10px] font-extrabold animate-pulse">
                          🔔 WAITER REQUEST ACTIVE
                        </span>
                      )}

                      {tbl.qrCodeDataUrl ? (
                        <img
                          src={tbl.qrCodeDataUrl}
                          alt={`QR Code for ${tbl.label}`}
                          className="w-40 h-40 rounded-xl border-2 border-gold-400"
                        />
                      ) : (
                        <div className="w-40 h-40 rounded-xl bg-cream-200 flex items-center justify-center text-xs">
                          QR Not Generated
                        </div>
                      )}

                      <div className="w-full text-[10px] text-charcoal/65 space-y-0.5">
                        <p className="font-mono font-bold text-burgundy-700">
                          ID: {tbl.uniqueTableId} (v{tbl.qrVersion || 1})
                        </p>
                        {tbl.activeSessionId && (
                          <p className="font-mono text-fresh">
                            Session: {tbl.activeSessionId.slice(0, 14)}...
                          </p>
                        )}
                      </div>

                      <div className="w-full grid grid-cols-2 gap-2 pt-1">
                        <a
                          href={getTableMenuUrl(tbl.uniqueTableId)}
                          target="_blank"
                          rel="noreferrer"
                          className="col-span-2 py-2 px-2.5 rounded-xl bg-fresh/15 text-fresh hover:bg-fresh hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open Table Menu
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDownloadQR(tbl)}
                          className="py-2 px-2.5 rounded-xl bg-burgundy-700 text-cream text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" /> PNG
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintQR(tbl)}
                          className="py-2 px-2.5 rounded-xl bg-charcoal text-cream text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" /> Print
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRegenerateQR(tbl._id)}
                          className="py-2 px-2.5 rounded-xl bg-saffron-500/20 text-saffron-700 text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Rotate QR
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTable(tbl)}
                          className="py-2 px-2.5 rounded-xl bg-cream-200 text-charcoal text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTable(tbl._id)}
                          className="col-span-2 py-1.5 px-2.5 rounded-xl bg-burgundy-700/10 text-burgundy-700 text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete Table
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: MENU & CATEGORIES MANAGEMENT */}
          {activeTab === 'menu' && (
            <div className="space-y-6">
              {/* Categories Bar */}
              <div className="bg-white rounded-2xl p-5 border border-burgundy-700/10 space-y-4">
                <h2 className="font-bold font-display text-lg">Food Categories</h2>
                <form onSubmit={handleCreateCategory} className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name..."
                    className="flex-1 px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
                  >
                    Add Category
                  </button>
                </form>

                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <span
                      key={cat._id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-xs font-semibold"
                    >
                      <span>{cat.name}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat._id)}
                        className="text-burgundy-700 hover:text-burgundy-900"
                        title="Delete category"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Add / Edit Menu Item with Image Upload */}
              <form
                onSubmit={handleSaveDish}
                className="bg-white rounded-2xl p-6 border border-burgundy-700/10 shadow-card-soft space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-bold font-display text-lg">
                    {editingDish ? `Edit Dish: ${editingDish.name}` : 'Add New Menu Dish'}
                  </h2>
                  {editingDish && (
                    <button
                      type="button"
                      onClick={() => setEditingDish(null)}
                      className="text-xs font-bold text-burgundy-700 underline"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <input
                    type="text"
                    placeholder="Dish Name *"
                    value={dishForm.name}
                    onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
                    className="px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                    required
                  />
                  <input
                    type="number"
                    placeholder="Price in ₹ *"
                    value={dishForm.price}
                    onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })}
                    className="px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                    required
                  />
                  <select
                    value={dishForm.categoryId}
                    onChange={(e) => setDishForm({ ...dishForm, categoryId: e.target.value })}
                    className="px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Prep Time (e.g. 15 min)"
                    value={dishForm.prepTime}
                    onChange={(e) => setDishForm({ ...dishForm, prepTime: e.target.value })}
                    className="px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="Dish description *"
                  value={dishForm.description}
                  onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  required
                />

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dishForm.isVeg}
                        onChange={(e) => setDishForm({ ...dishForm, isVeg: e.target.checked })}
                      />
                      <span>Vegetarian</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dishForm.isAvailable}
                        onChange={(e) =>
                          setDishForm({ ...dishForm, isAvailable: e.target.checked })
                        }
                      />
                      <span>Available</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dishForm.isTodaySpecial}
                        onChange={(e) =>
                          setDishForm({ ...dishForm, isTodaySpecial: e.target.checked })
                        }
                      />
                      <span>Today's Special</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dishForm.isSignature}
                        onChange={(e) =>
                          setDishForm({ ...dishForm, isSignature: e.target.checked })
                        }
                      />
                      <span>Popular</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dishForm.isRecommended}
                        onChange={(e) =>
                          setDishForm({ ...dishForm, isRecommended: e.target.checked })
                        }
                      />
                      <span>Recommended</span>
                    </label>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cream-200 cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-burgundy-700" />
                      <span>
                        {dishImageFile ? dishImageFile.name : 'Upload Food Photo (JPG/PNG)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setDishImageFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream text-xs font-bold"
                  >
                    {editingDish ? 'Save Changes' : 'Add Dish to Menu'}
                  </button>
                </div>
              </form>

              {/* Dish List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {menuItems.map((dish) => (
                  <div
                    key={dish._id}
                    className="bg-white rounded-2xl overflow-hidden border border-burgundy-700/10 shadow-sm flex flex-col justify-between"
                  >
                    <div className="flex gap-3 p-4">
                      <img
                        src={resolveFoodImage(dish.image)}
                        alt={dish.name}
                        className="w-20 h-20 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[10px] font-bold uppercase text-saffron-700">
                            {dish.categoryName}
                          </span>
                          {dish.isTodaySpecial && (
                            <span className="px-1.5 py-0.5 rounded bg-saffron-500/20 text-saffron-700 text-[9px] font-bold">
                              Special
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-sm truncate">{dish.name}</h3>
                        <p className="text-sm font-extrabold text-burgundy-700 mt-0.5">
                          ₹{dish.price}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 pb-3 pt-2 border-t border-cream-200 flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(dish._id)}
                        className={`px-2.5 py-1 rounded-lg font-bold ${
                          dish.isAvailable
                            ? 'bg-fresh/15 text-fresh'
                            : 'bg-charcoal/10 text-charcoal/60'
                        }`}
                      >
                        {dish.isAvailable ? 'Available' : 'Sold Out'}
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditDish(dish)}
                          className="p-1.5 rounded-lg bg-cream-200 text-charcoal"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDish(dish._id)}
                          className="p-1.5 rounded-lg bg-burgundy-700/10 text-burgundy-700"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: STAFF MANAGEMENT */}
          {activeTab === 'staff' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleCreateStaff}
                className="lg:col-span-5 bg-white rounded-2xl p-6 border border-burgundy-700/10 shadow-card-soft space-y-4 h-fit"
              >
                <h2 className="font-bold font-display text-lg">Create Staff Account</h2>
                <p className="text-xs text-charcoal/65">
                  Staff members log in via the Staff Login portal using their Employee ID or
                  email.
                </p>

                <input
                  type="text"
                  placeholder="Full Name *"
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  required
                />
                <input
                  type="email"
                  placeholder="Work Email *"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Employee ID (e.g. WAIT-02)"
                    value={staffForm.employeeId}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, employeeId: e.target.value })
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm uppercase"
                  />
                  <select
                    value={staffForm.role}
                    onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm font-semibold"
                  >
                    <option value="waiter">Waiter</option>
                    <option value="kitchen">Kitchen Staff</option>
                  </select>
                </div>
                <input
                  type="password"
                  placeholder="Temporary Password (min 6 chars) *"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  required
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-burgundy-700 text-cream font-bold text-sm"
                >
                  Create Staff Account
                </button>
              </form>

              <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-burgundy-700/10 space-y-3">
                <h2 className="font-bold font-display text-lg">Restaurant Staff Directory</h2>
                {staffList.map((member) => (
                  <div
                    key={member._id}
                    className="p-4 rounded-xl bg-cream-100 border border-burgundy-700/10 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-bold text-sm">
                        {member.name}{' '}
                        <span className="text-xs text-burgundy-700">
                          ({member.employeeId || 'NO-ID'})
                        </span>
                      </p>
                      <p className="text-xs text-charcoal/65">
                        {member.email} · Role: <strong className="uppercase">{member.role}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleStaff(member._id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        member.isActive
                          ? 'bg-fresh/15 text-fresh'
                          : 'bg-burgundy-700/15 text-burgundy-700'
                      }`}
                    >
                      {member.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: RESERVATIONS */}
          {activeTab === 'reservations' && (
            <div className="bg-white rounded-2xl p-6 border border-burgundy-700/10 space-y-4">
              <h2 className="font-bold font-display text-lg">Table Reservations</h2>
              <div className="space-y-3">
                {reservations.length === 0 ? (
                  <p className="text-xs text-charcoal/60">No reservations found yet.</p>
                ) : (
                  reservations.map((r) => (
                    <div
                      key={r._id}
                      className="p-4 rounded-xl bg-cream-100 border border-burgundy-700/10 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-sm">
                          {r.confirmationCode} · {r.customerName} ({r.phone})
                        </p>
                        <p className="text-xs text-charcoal/70">
                          Table {String(r.tableNumber).padStart(2, '0')} · {r.guests} Guests ·{' '}
                          {r.date} at {r.timeSlot}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-white text-xs font-bold">
                          {r.status}
                        </span>
                        {r.status === 'Confirmed' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleReservationStatus(r._id, 'Seated')}
                              className="px-3 py-1 rounded-lg bg-fresh text-white text-xs font-bold"
                            >
                              Seat
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReservationStatus(r._id, 'Cancelled')}
                              className="px-3 py-1 rounded-lg bg-burgundy-700 text-cream text-xs font-bold"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 8: INVENTORY */}
          {activeTab === 'inventory' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleCreateInventory}
                className="lg:col-span-4 bg-white rounded-2xl p-5 border border-burgundy-700/10 space-y-3 h-fit"
              >
                <h2 className="font-bold font-display text-lg">Add Ingredient</h2>
                <input
                  type="text"
                  placeholder="Ingredient Name *"
                  value={invForm.itemName}
                  onChange={(e) => setInvForm({ ...invForm, itemName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Qty *"
                    value={invForm.quantity}
                    onChange={(e) => setInvForm({ ...invForm, quantity: e.target.value })}
                    className="px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Unit (kg/L)"
                    value={invForm.unit}
                    onChange={(e) => setInvForm({ ...invForm, unit: e.target.value })}
                    className="px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                  />
                </div>
                <input
                  type="number"
                  placeholder="Reorder Alert Threshold"
                  value={invForm.reorderThreshold}
                  onChange={(e) =>
                    setInvForm({ ...invForm, reorderThreshold: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
                >
                  Save Ingredient
                </button>
              </form>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {inventory.map((item) => {
                  const isLow = item.quantity <= item.reorderThreshold;
                  return (
                    <div
                      key={item._id}
                      className={`bg-white rounded-2xl p-4 border ${
                        isLow ? 'border-saffron-500 bg-saffron-50/40' : 'border-burgundy-700/10'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-bold text-sm">{item.itemName}</h3>
                          <p className="text-xs text-charcoal/60">{item.supplier}</p>
                        </div>
                        {isLow && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-saffron-500 text-charcoal text-[10px] font-bold">
                            <AlertTriangle className="w-3 h-3" /> Low Stock
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-cream-200">
                        <span className="text-base font-extrabold text-burgundy-700">
                          {item.quantity} {item.unit}
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRestock(item, -1)}
                            className="px-2.5 py-1 rounded-lg bg-cream-200 text-xs font-bold"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRestock(item, 5)}
                            className="px-2.5 py-1 rounded-lg bg-fresh text-white text-xs font-bold"
                          >
                            +5 Restock
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Receipt & Payment Details Modal */}
      {selectedReceiptModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-cream rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-burgundy-700/20">
            <div className="bg-charcoal text-cream px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gold-300">
                  {selectedReceiptModal.restaurantName || 'DineFlow Restaurant'}
                </p>
                <h3 className="font-display font-bold text-lg">
                  Receipt {selectedReceiptModal.receiptNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceiptModal(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {selectedReceiptModal.isSimulated && (
                <div className="p-3 rounded-xl bg-amber-100 border border-amber-400 text-amber-950 font-bold">
                  DEMO PAYMENT – NO REAL MONEY TRANSFER (Simulated UPI: {selectedReceiptModal.upiId || 'dineflow@upi'})
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 bg-white p-4 rounded-2xl border border-burgundy-700/10">
                <div>
                  <span className="text-charcoal/55 font-bold uppercase">Order ID</span>
                  <p className="font-bold text-burgundy-700">{selectedReceiptModal.orderNumber}</p>
                </div>
                <div>
                  <span className="text-charcoal/55 font-bold uppercase">Table</span>
                  <p className="font-bold">Table {String(selectedReceiptModal.tableNumber).padStart(2, '0')}</p>
                </div>
                <div>
                  <span className="text-charcoal/55 font-bold uppercase">Transaction Ref</span>
                  <p className="font-mono font-bold">{selectedReceiptModal.transactionRef}</p>
                </div>
                <div>
                  <span className="text-charcoal/55 font-bold uppercase">Status</span>
                  <p className="font-bold text-fresh">{selectedReceiptModal.paymentStatus}</p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-burgundy-700/10 space-y-2">
                {selectedReceiptModal.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{it.quantity}× {it.name} (₹{it.price})</span>
                    <span className="font-bold">₹{it.lineTotal}</span>
                  </div>
                ))}
                <div className="border-t border-cream-200 pt-2 space-y-1 text-charcoal/75">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹{selectedReceiptModal.subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST + Service Charge</span>
                    <span>₹{(selectedReceiptModal.taxAmount || 0) + (selectedReceiptModal.serviceCharge || 0)}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-sm text-burgundy-700 pt-1 border-t border-cream-200">
                    <span>Grand Total</span>
                    <span>₹{selectedReceiptModal.grandTotal}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadAdminReceiptPdf(selectedReceiptModal.receiptNumber)
                  }
                  className="flex-1 py-2.5 rounded-xl bg-burgundy-700 text-cream font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReceiptModal(null)}
                  className="px-4 py-2.5 rounded-xl bg-cream-200 text-charcoal font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
