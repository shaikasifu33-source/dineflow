import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Flame,
  Info,
  Leaf,
  Lock,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import api from '../services/api';
import socket, { connectTableSocket } from '../utils/socket';
import { resolveFoodImage } from '../utils/imageUrl';
import CallWaiterModal from '../components/CallWaiterModal';
import { getOrderStageLabel } from '../utils/orderStages';

const Menu = () => {
  const { tableId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawTableParam = searchParams.get('table') || tableId || null;

  const [categories, setCategories] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState('');

  const [validatedTable, setValidatedTable] = useState(null);
  const [customerSessionId, setCustomerSessionId] = useState('');
  const [tableError, setTableError] = useState('');
  const [checkingTable, setCheckingTable] = useState(Boolean(rawTableParam));

  const initialCategory = searchParams.get('category') || 'All';
  const initialSearch = searchParams.get('search') || '';
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [spotlightFilter, setSpotlightFilter] = useState('all'); // all | special | popular | recommended
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [dietFilter, setDietFilter] = useState('all'); // all | veg | nonveg
  const [sortBy, setSortBy] = useState('featured');

  const [detailDish, setDetailDish] = useState(null);
  const [selectedCustomization, setSelectedCustomization] = useState('');
  const [dishNote, setDishNote] = useState('');

  const cartStorageKey = rawTableParam
    ? `dineflow_cart_${rawTableParam}`
    : 'dineflow_cart_preview';

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(cartStorageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const notesStorageKey = rawTableParam
    ? `dineflow_notes_${rawTableParam}`
    : 'dineflow_notes_preview';

  const [orderNotes, setOrderNotes] = useState(() => {
    try {
      return localStorage.getItem(notesStorageKey) || '';
    } catch {
      return '';
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [orderNotice, setOrderNotice] = useState('');
  const [orderError, setOrderError] = useState('');

  const [sessionOrders, setSessionOrders] = useState([]);
  const [waiterModalOpen, setWaiterModalOpen] = useState(false);
  const [activeWaiterRequest, setActiveWaiterRequest] = useState(null);

  // Sync cart and notes to table-scoped localStorage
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

  const loadMenu = useCallback(async () => {
    setMenuError('');
    try {
      const [catRes, menuRes] = await Promise.all([
        api.get('/categories'),
        api.get('/menu'),
      ]);
      setCategories(catRes.data?.data || []);
      setDishes(menuRes.data?.data || []);
    } catch (err) {
      console.error('Failed to load menu from MongoDB', err);
      setMenuError(
        err.response?.data?.message ||
          'Unable to load menu items from the server. Please check your connection and try again.'
      );
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
    if (!socket.connected) socket.connect();
    socket.on('menu:updated', loadMenu);
    return () => {
      socket.off('menu:updated', loadMenu);
    };
  }, [loadMenu]);

  const fetchTableSessionOrders = useCallback(async (uniqueTableId) => {
    try {
      const res = await api.get(`/orders/session/${encodeURIComponent(uniqueTableId)}`);
      setSessionOrders(res.data?.data?.orders || []);
    } catch {
      // Ignore if no orders yet
    }
  }, []);

  // Validate scanned QR uniqueTableId against MongoDB & join Socket.IO table room
  useEffect(() => {
    if (!rawTableParam) {
      setValidatedTable(null);
      setCustomerSessionId('');
      setTableError('');
      setCheckingTable(false);
      return;
    }

    const validateTable = async () => {
      setCheckingTable(true);
      setTableError('');
      try {
        const res = await api.get(`/tables/verify/${encodeURIComponent(rawTableParam)}`);
        const tbl = res.data?.data;
        setValidatedTable(tbl);
        if (tbl?.customerSessionId) {
          setCustomerSessionId(tbl.customerSessionId);
          sessionStorage.setItem(
            `dineflow_session_${tbl.uniqueTableId}`,
            tbl.customerSessionId
          );
        }
        fetchTableSessionOrders(tbl.uniqueTableId);
        connectTableSocket(tbl.uniqueTableId);
      } catch (err) {
        setValidatedTable(null);
        setCustomerSessionId('');
        setTableError(
          err.response?.data?.message ||
            'Invalid or unrecognized table QR code. Please scan the official QR code placed on your dining table.'
        );
      } finally {
        setCheckingTable(false);
      }
    };

    validateTable();

    const handleTableOrderUpdate = () => {
      if (rawTableParam) fetchTableSessionOrders(rawTableParam);
    };

    const pollTimer = setInterval(() => {
      if (rawTableParam) fetchTableSessionOrders(rawTableParam);
    }, 15000);

    socket.on('table:orderUpdated', handleTableOrderUpdate);
    socket.on('order-status-updated', handleTableOrderUpdate);
    return () => {
      clearInterval(pollTimer);
      socket.off('table:orderUpdated', handleTableOrderUpdate);
      socket.off('order-status-updated', handleTableOrderUpdate);
    };
  }, [rawTableParam, fetchTableSessionOrders]);

  const categoryNames = useMemo(
    () => ['All', ...categories.map((c) => c.name)],
    [categories]
  );

  const filteredDishes = useMemo(() => {
    const list = dishes.filter((item) => {
      const catOk = selectedCategory === 'All' || item.categoryName === selectedCategory;
      const spotlightOk =
        spotlightFilter === 'all' ||
        (spotlightFilter === 'special' && item.isTodaySpecial) ||
        (spotlightFilter === 'popular' && item.isSignature) ||
        (spotlightFilter === 'recommended' && item.isRecommended);
      const dietOk =
        dietFilter === 'all' ||
        (dietFilter === 'veg' && item.isVeg) ||
        (dietFilter === 'nonveg' && !item.isVeg);
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q);
      return catOk && spotlightOk && dietOk && searchOk;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'popular') {
      return [...list].sort((a, b) => (b.orderCount || 0) - (a.orderCount || 0));
    }
    return list;
  }, [dishes, selectedCategory, spotlightFilter, dietFilter, searchQuery, sortBy]);

  const addToCart = (dish, customization = '', note = '') => {
    if (!dish.isAvailable) return;
    setCart((prev) => {
      const key = `${dish._id}::${customization}::${note}`;
      const existing = prev.find((entry) => entry.key === key);
      if (existing) {
        return prev.map((entry) =>
          entry.key === key ? { ...entry, qty: entry.qty + 1 } : entry
        );
      }
      return [
        ...prev,
        {
          key,
          menuItemId: dish._id,
          name: dish.name,
          price: dish.price,
          isVeg: dish.isVeg,
          image: dish.image,
          customization,
          note,
          qty: 1,
        },
      ];
    });
  };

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

  const cartTotals = useMemo(() => {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const taxAmount = Math.round((subtotal * 5) / 100);
    const serviceCharge = Math.round((subtotal * 5) / 100);
    const finalTotal = subtotal + taxAmount + serviceCharge;
    return { count, subtotal, taxAmount, serviceCharge, finalTotal };
  }, [cart]);

  const handleProceedToCheckout = () => {
    setOrderError('');
    if (cart.length === 0) {
      setOrderError('Your cart is empty. Please add at least one dish to proceed to checkout.');
      return;
    }
    const targetTable = validatedTable?.uniqueTableId || rawTableParam;
    setDrawerOpen(false);
    navigate(
      targetTable
        ? `/checkout?table=${encodeURIComponent(targetTable)}`
        : '/checkout'
    );
  };

  const openDishDetail = (dish) => {
    setDetailDish(dish);
    setSelectedCustomization('');
    setDishNote('');
  };

  const latestSessionOrder = sessionOrders[0] || null;

  return (
    <div className="min-h-screen bg-cream text-charcoal pb-28 overflow-x-hidden">
      {/* Sticky Restaurant Header */}
      <header className="sticky top-0 z-40 bg-charcoal-950 text-cream border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to="/"
              className="p-1.5 sm:p-2 rounded-xl bg-white/10 hover:bg-white/15 text-cream transition-colors shrink-0"
              aria-label="Back to DineFlow home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex w-9 h-9 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 items-center justify-center shrink-0">
                <UtensilsCrossed className="w-4 h-4 text-cream" />
              </div>
              <div>
                <h1 className="font-display font-bold text-sm sm:text-lg leading-none whitespace-nowrap">
                  DINE<span className="text-gold-400">FLOW</span>
                </h1>
                <p className="hidden sm:block text-[11px] text-cream/65 mt-0.5 truncate">
                  QR Digital Dine-In Menu
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {validatedTable ? (
              <>
                <div
                  className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl bg-burgundy-700 border border-gold-400/40 text-[11px] sm:text-xs font-bold text-gold-300"
                  title="Table locked via unique QR code scan"
                >
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>{validatedTable.label}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setWaiterModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-gold-400/40 text-gold-300 text-[11px] sm:text-xs font-bold transition-colors"
                >
                  <Bell className="w-3.5 h-3.5 text-saffron-400 shrink-0" />
                  <span className="hidden sm:inline">
                    {activeWaiterRequest ? `Waiter: ${activeWaiterRequest.status}` : 'Call Waiter'}
                  </span>
                  <span className="sm:hidden">Waiter</span>
                </button>
              </>
            ) : (
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold text-cream/75">
                <QrCode className="w-3.5 h-3.5 text-gold-400" />
                <span>Menu Preview</span>
              </div>
            )}

            {validatedTable && (
              <Link
                to={
                  latestSessionOrder
                    ? `/track/${latestSessionOrder._id}?table=${encodeURIComponent(
                        validatedTable.uniqueTableId
                      )}`
                    : `/my-orders?table=${encodeURIComponent(validatedTable.uniqueTableId)}`
                }
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-fresh/20 border border-fresh/40 text-emerald-300 text-xs font-bold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {latestSessionOrder
                    ? `Track ${latestSessionOrder.orderNumber}`
                    : 'My Orders'}
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-charcoal text-[11px] sm:text-xs font-bold transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Cart ({cartTotals.count})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Table Verification Banner */}
        {checkingTable ? (
          <div className="rounded-2xl bg-charcoal text-cream p-5 text-sm">
            Verifying your table QR code with DineFlow...
          </div>
        ) : tableError ? (
          <div className="rounded-2xl bg-burgundy-700 text-cream p-5 flex items-center gap-3 shadow-warm">
            <AlertTriangle className="w-6 h-6 text-gold-300 shrink-0" />
            <div>
              <p className="font-bold text-sm">Invalid Table QR Code</p>
              <p className="text-xs text-cream/85 mt-0.5">{tableError}</p>
            </div>
          </div>
        ) : validatedTable ? (
          <div className="rounded-2xl bg-gradient-to-r from-burgundy-700 to-charcoal text-cream p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-warm">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gold-300 inline-flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5" />
                Verified Table QR · {validatedTable.label} ({validatedTable.capacity} Seats)
              </p>
              <h2 className="text-xl sm:text-2xl font-bold font-display mt-1">
                Dining at {validatedTable.label}
              </h2>
              <p className="text-xs text-cream/80 mt-1">
                Your table is verified and locked automatically. Order dishes anytime or tap{' '}
                <strong>Call Waiter</strong> for instant table assistance.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setWaiterModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-charcoal text-xs font-bold inline-flex items-center gap-1.5 shadow-glow-amber"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>
                  {activeWaiterRequest
                    ? `Waiter: ${activeWaiterRequest.status}`
                    : '🔔 Call Waiter'}
                </span>
              </button>

              {latestSessionOrder && (
                <>
                  <Link
                    to={`/track/${latestSessionOrder._id}?table=${encodeURIComponent(
                      validatedTable.uniqueTableId
                    )}`}
                    className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/20 border border-white/20 text-xs font-bold text-cream text-center"
                  >
                    Track {latestSessionOrder.orderNumber} ({getOrderStageLabel(latestSessionOrder.status)})
                  </Link>
                  {latestSessionOrder.paymentStatus === 'Paid' ? (
                    <Link
                      to={`/receipt/${latestSessionOrder._id}?table=${encodeURIComponent(
                        validatedTable.uniqueTableId
                      )}`}
                      className="px-4 py-2.5 rounded-xl bg-fresh hover:bg-fresh-600 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Receipt</span>
                    </Link>
                  ) : latestSessionOrder.status !== 'CANCELLED' ? (
                    <Link
                      to={`/bill/${latestSessionOrder._id}?table=${encodeURIComponent(
                        validatedTable.uniqueTableId
                      )}`}
                      className="px-4 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-charcoal text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Bill & Pay Now</span>
                    </Link>
                  ) : null}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-charcoal text-cream p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card-soft">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gold-300">
                DineFlow Digital Menu
              </p>
              <h2 className="text-lg sm:text-xl font-bold font-display mt-0.5">
                Explore Our Authentic Indian Dishes
              </h2>
              <p className="text-xs text-cream/75 mt-1">
                Visiting DineFlow? Scan the unique QR code placed on your dining table to unlock
                tableside ordering, live tracking, and Call Waiter service.
              </p>
            </div>
            <Link
              to="/reservations"
              className="px-4 py-2.5 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold whitespace-nowrap self-start sm:self-auto"
            >
              Reserve a Table
            </Link>
          </div>
        )}

        {orderNotice && (
          <div className="rounded-2xl bg-fresh/15 border border-fresh/40 text-charcoal px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 text-fresh shrink-0" />
              <span>{orderNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setOrderNotice('')}
              className="text-xs font-bold text-charcoal/60 hover:text-charcoal"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Search, Highlight Pills, Diet & Category Controls */}
        <div className="bg-white rounded-2xl p-4 border border-burgundy-700/10 shadow-card-soft space-y-3.5 min-w-0 max-w-full overflow-hidden">
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-charcoal/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Chicken Biryani, Butter Naan, Paneer Tikka, Combos..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm text-charcoal placeholder:text-charcoal/45 focus:outline-none focus:ring-2 focus:ring-burgundy-700"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'all', label: 'All' },
                { key: 'veg', label: 'Veg Only' },
                { key: 'nonveg', label: 'Non-Veg' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDietFilter(opt.key)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                    dietFilter === opt.key
                      ? opt.key === 'veg'
                        ? 'bg-fresh text-white border-fresh'
                        : 'bg-burgundy-700 text-cream border-burgundy-700'
                      : 'bg-white text-charcoal/75 border-charcoal/15'
                  }`}
                >
                  {opt.key === 'veg' && <Leaf className="w-3.5 h-3.5" />}
                  <span>{opt.label}</span>
                </button>
              ))}

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort dishes"
                className="px-3 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-xs font-semibold text-charcoal focus:outline-none"
              >
                <option value="featured">Sort: Recommended</option>
                <option value="popular">Sort: Most Popular</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Spotlight Filters: Today's Specials, Popular, Recommended */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[
              { key: 'all', label: 'All Dishes', icon: UtensilsCrossed },
              { key: 'special', label: "Today's Specials", icon: Sparkles },
              { key: 'popular', label: 'Popular Dishes', icon: Flame },
              { key: 'recommended', label: 'Chef Recommended', icon: Award },
            ].map((pill) => {
              const Icon = pill.icon;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setSpotlightFilter(pill.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    spotlightFilter === pill.key
                      ? 'bg-saffron-500 text-charcoal shadow-sm'
                      : 'bg-cream-100 text-charcoal/75 hover:bg-cream-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>

          {/* Category Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-2 border-t border-cream-200">
            {categoryNames.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-burgundy-700 text-cream shadow-warm'
                    : 'bg-cream-200/75 text-charcoal/80 hover:bg-cream-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Food Cards Grid */}
        {loadingMenu ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 rounded-2xl bg-white/70 animate-pulse border border-burgundy-700/10"
              />
            ))}
          </div>
        ) : menuError ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-burgundy-700/20 space-y-3">
            <p className="text-base font-bold text-burgundy-700">Failed to Load Menu</p>
            <p className="text-xs text-charcoal/70 max-w-md mx-auto">{menuError}</p>
            <button
              type="button"
              onClick={loadMenu}
              className="px-4 py-2 rounded-xl bg-burgundy-700 text-cream text-xs font-bold hover:bg-burgundy-800 transition-colors"
            >
              Retry Loading Menu
            </button>
          </div>
        ) : filteredDishes.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-burgundy-700/10">
            <p className="text-base font-bold text-charcoal">No matching dishes found</p>
            <p className="text-xs text-charcoal/65 mt-1">
              Try clearing your search filter or switching categories.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDishes.map((dish) => {
              const inCartQty = cart
                .filter((c) => c.menuItemId === dish._id)
                .reduce((sum, c) => sum + c.qty, 0);

              return (
                <article
                  key={dish._id}
                  className="bg-white rounded-2xl overflow-hidden border border-burgundy-700/10 shadow-card-soft flex flex-col justify-between hover:shadow-warm transition-all group"
                >
                  <div>
                    <div
                      onClick={() => openDishDetail(dish)}
                      className="relative h-48 overflow-hidden bg-charcoal-900 cursor-pointer"
                    >
                      <img
                        src={resolveFoodImage(dish.image)}
                        alt={dish.name}
                        loading="lazy"
                        className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 ${
                          !dish.isAvailable ? 'grayscale opacity-65' : ''
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/55 text-cream backdrop-blur-sm">
                          {dish.categoryName}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {dish.isTodaySpecial && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-saffron-500 text-charcoal">
                              <Star className="w-3 h-3" /> Special
                            </span>
                          )}
                          {dish.isSignature && !dish.isTodaySpecial && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-400 text-charcoal">
                              <Flame className="w-3 h-3" /> Popular
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              dish.isVeg ? 'bg-fresh text-white' : 'bg-burgundy-700 text-cream'
                            }`}
                          >
                            {dish.isVeg ? 'VEG' : 'NON-VEG'}
                          </span>
                        </div>
                      </div>

                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-cream">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-gold-400" /> {dish.prepTime}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            dish.isAvailable
                              ? 'bg-fresh/90 text-white'
                              : 'bg-charcoal/90 text-saffron-300'
                          }`}
                        >
                          {dish.isAvailable ? 'Available' : 'Sold Out'}
                        </span>
                      </div>
                    </div>

                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-bold text-charcoal">{dish.name}</h3>
                        <span className="text-lg font-extrabold text-burgundy-700 shrink-0">
                          ₹{dish.price}
                        </span>
                      </div>
                      <p className="text-xs text-charcoal/70 mt-1.5 leading-relaxed line-clamp-2">
                        {dish.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2 border-t border-cream-200">
                    <button
                      type="button"
                      onClick={() => openDishDetail(dish)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-charcoal/70 hover:text-burgundy-700"
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>View Details</span>
                    </button>

                    <button
                      type="button"
                      disabled={!dish.isAvailable}
                      onClick={() => addToCart(dish)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-burgundy-700 hover:bg-burgundy-800 disabled:bg-charcoal/25 disabled:text-charcoal/50 text-cream text-xs font-bold transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {!dish.isAvailable
                          ? 'Unavailable'
                          : inCartQty > 0
                          ? `Add (${inCartQty})`
                          : 'Add to Cart'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Sticky Bottom Cart Bar (only appears when items are in cart so menu cards stay unobstructed) */}
      {cartTotals.count > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30 max-w-2xl mx-auto flex items-center gap-2.5">
          {validatedTable && (
            <button
              type="button"
              onClick={() => setWaiterModalOpen(true)}
              className="rounded-2xl bg-burgundy-700 hover:bg-burgundy-800 text-cream px-4 py-3.5 shadow-2xl border border-gold-400/35 flex items-center gap-2 text-xs font-bold shrink-0"
            >
              <Bell className="w-4 h-4 text-gold-300" />
              <span className="hidden sm:inline">Call Waiter</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex-1 rounded-2xl bg-charcoal text-cream px-5 py-3.5 shadow-2xl border border-gold-400/35 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-saffron-500 text-charcoal flex items-center justify-center font-extrabold text-sm">
                {cartTotals.count}
              </div>
              <div className="text-left">
                <p className="text-xs text-gold-300 font-semibold">
                  {validatedTable ? validatedTable.label : 'Menu Cart'}
                </p>
                <p className="text-sm font-bold">Total ₹{cartTotals.finalTotal}</p>
              </div>
            </div>
            <span className="px-4 py-2 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold inline-flex items-center gap-1.5">
              <span>View Cart & Checkout</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      )}

      {/* Dish View Details Modal */}
      {detailDish && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="relative h-56 bg-charcoal-900">
              <img
                src={resolveFoodImage(detailDish.image)}
                alt={detailDish.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <button
                type="button"
                onClick={() => setDetailDish(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-black/50 hover:bg-black/70 text-cream"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 text-cream">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-burgundy-700 text-gold-300">
                  {detailDish.categoryName}
                </span>
                <h3 className="text-2xl font-bold font-display mt-1.5">{detailDish.name}</h3>
                <p className="text-xs text-cream/85 mt-0.5">
                  {detailDish.isVeg ? 'Vegetarian' : 'Non-Vegetarian'} · {detailDish.prepTime} ·{' '}
                  {detailDish.spiceLevel}
                </p>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm text-charcoal/80 leading-relaxed">{detailDish.description}</p>
                <span className="text-2xl font-extrabold text-burgundy-700 shrink-0">
                  ₹{detailDish.price}
                </span>
              </div>

              {detailDish.customizations?.length > 0 && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-2">
                    Optional Customization
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {detailDish.customizations.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setSelectedCustomization((prev) => (prev === opt ? '' : opt))
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          selectedCustomization === opt
                            ? 'bg-burgundy-700 text-cream border-burgundy-700'
                            : 'bg-cream-100 text-charcoal border-burgundy-700/15'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-1.5">
                  Special Kitchen Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={dishNote}
                  onChange={(e) => setDishNote(e.target.value)}
                  placeholder="e.g., Less spicy, extra raita, no onions"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                />
              </div>

              <button
                type="button"
                disabled={!detailDish.isAvailable}
                onClick={() => {
                  addToCart(detailDish, selectedCustomization, dishNote.trim());
                  setDetailDish(null);
                  setDrawerOpen(true);
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-burgundy-700 to-saffron-500 disabled:opacity-50 text-cream font-bold text-sm shadow-warm hover:brightness-110 transition-all"
              >
                {detailDish.isAvailable
                  ? `Add to Cart · ₹${detailDish.price}`
                  : 'Currently Sold Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table Order & Cart Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
          <div className="bg-cream w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="bg-charcoal text-cream px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-gold-300 font-bold uppercase tracking-wider">
                  {validatedTable ? `DineFlow · ${validatedTable.label}` : 'DineFlow Menu Cart'}
                </p>
                <h3 className="text-lg font-bold font-display">Your Order Summary</h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal/65">
                  Selected Items ({cartTotals.count})
                </h4>

                {orderError && (
                  <div className="p-3 rounded-xl bg-burgundy-700/15 border border-burgundy-700/35 text-burgundy-800 text-xs font-medium">
                    {orderError}
                  </div>
                )}

                {cart.length === 0 ? (
                  <div className="bg-white rounded-2xl p-5 text-center border border-burgundy-700/10 text-xs text-charcoal/65">
                    Your cart is empty. Tap <strong>Add to Cart</strong> on any dish to begin.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cart.map((entry) => (
                      <div
                        key={entry.key}
                        className="bg-white rounded-2xl p-3 border border-burgundy-700/10 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={resolveFoodImage(entry.image)}
                            alt={entry.name}
                            className="w-12 h-12 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-charcoal truncate">{entry.name}</p>
                            <p className="text-xs text-burgundy-700 font-semibold">
                              ₹{entry.price} × {entry.qty} = ₹{entry.price * entry.qty}
                            </p>
                            {(entry.customization || entry.note) && (
                              <p className="text-[11px] text-charcoal/65 truncate">
                                {[entry.customization, entry.note].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry.key, -1)}
                            aria-label={`Decrease quantity of ${entry.name}`}
                            className="w-7 h-7 rounded-lg bg-cream-200 flex items-center justify-center hover:bg-burgundy-700 hover:text-cream"
                          >
                            {entry.qty === 1 ? (
                              <Trash2 className="w-3.5 h-3.5" />
                            ) : (
                              <Minus className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <span className="w-5 text-center text-xs font-bold">{entry.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry.key, 1)}
                            aria-label={`Increase quantity of ${entry.name}`}
                            className="w-7 h-7 rounded-lg bg-burgundy-700 text-cream flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(entry.key)}
                            aria-label={`Remove ${entry.name}`}
                            className="w-7 h-7 rounded-lg bg-burgundy-700/10 text-burgundy-700 flex items-center justify-center ml-0.5"
                            title="Remove item"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-1">
                        Special Cooking Instructions
                      </label>
                      <textarea
                        rows={2}
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="e.g., Serve starters first, less spicy..."
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-burgundy-700/15 text-xs text-charcoal resize-none focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                      />
                    </div>

                    {/* Full Bill Breakdown */}
                    <div className="bg-white rounded-2xl p-4 border border-burgundy-700/10 space-y-1.5 text-xs">
                      <div className="flex justify-between text-charcoal/75">
                        <span>Subtotal</span>
                        <span>₹{cartTotals.subtotal}</span>
                      </div>
                      <div className="flex justify-between text-charcoal/75">
                        <span>GST (5%)</span>
                        <span>₹{cartTotals.taxAmount}</span>
                      </div>
                      <div className="flex justify-between text-charcoal/75">
                        <span>Service Charge (5%)</span>
                        <span>₹{cartTotals.serviceCharge}</span>
                      </div>
                      <div className="flex justify-between text-base font-extrabold text-burgundy-700 pt-2 border-t border-cream-200">
                        <span>Final Total</span>
                        <span>₹{cartTotals.finalTotal}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleProceedToCheckout}
                      className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-bold text-sm shadow-warm hover:brightness-110 transition-all flex items-center justify-center gap-2"
                    >
                      <span>Proceed to Checkout · ₹{cartTotals.finalTotal}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Session Orders Quick List */}
              {sessionOrders.length > 0 && validatedTable && (
                <div className="space-y-3 pt-4 border-t border-burgundy-700/15">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal/65">
                    Orders Placed in This Session
                  </h4>
                  {sessionOrders.map((ord) => {
                    const tableParam = encodeURIComponent(validatedTable.uniqueTableId);
                    const isPaid = ord.paymentStatus === 'Paid';
                    return (
                      <div
                        key={ord._id}
                        className="bg-white rounded-2xl p-3.5 border border-burgundy-700/10 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-burgundy-700">
                            {ord.orderNumber}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isPaid
                                  ? 'bg-fresh/15 text-fresh'
                                  : 'bg-charcoal/10 text-charcoal/70'
                              }`}
                            >
                              {isPaid ? 'Paid' : 'Unpaid'}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-saffron-500/20 text-saffron-700">
                              {getOrderStageLabel(ord.status)}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-charcoal/75">
                          {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                        </p>
                        <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-cream-200">
                          <span className="text-charcoal">₹{ord.totalAmount}</span>
                          <div className="flex items-center gap-2.5">
                            <Link
                              to={`/track/${ord._id}?table=${tableParam}`}
                              onClick={() => setDrawerOpen(false)}
                              className="text-burgundy-700 underline"
                            >
                              Track Live
                            </Link>
                            {isPaid ? (
                              <Link
                                to={`/receipt/${ord._id}?table=${tableParam}`}
                                onClick={() => setDrawerOpen(false)}
                                className="px-2.5 py-1 rounded-lg bg-fresh/15 text-fresh"
                              >
                                Receipt
                              </Link>
                            ) : ord.status !== 'CANCELLED' ? (
                              <Link
                                to={`/bill/${ord._id}?table=${tableParam}`}
                                onClick={() => setDrawerOpen(false)}
                                className="px-2.5 py-1 rounded-lg bg-saffron-500 text-charcoal"
                              >
                                Bill & Pay
                              </Link>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {validatedTable && (
        <CallWaiterModal
          isOpen={waiterModalOpen}
          onClose={() => setWaiterModalOpen(false)}
          validatedTable={validatedTable}
          customerSessionId={customerSessionId}
          onActiveRequestChange={setActiveWaiterRequest}
        />
      )}
    </div>
  );
};

export default Menu;
