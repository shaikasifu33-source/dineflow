import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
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
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import api from '../services/api';
import socket from '../utils/socket';
import { resolveFoodImage } from '../utils/imageUrl';

const Menu = () => {
  const { tableId } = useParams();
  const [searchParams] = useSearchParams();

  const rawTableParam = searchParams.get('table') || tableId || null;

  const [categories, setCategories] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);

  const [validatedTable, setValidatedTable] = useState(null);
  const [tableError, setTableError] = useState('');
  const [checkingTable, setCheckingTable] = useState(Boolean(rawTableParam));

  const initialCategory = searchParams.get('category') || 'All';
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState('all'); // all | veg | nonveg
  const [sortBy, setSortBy] = useState('featured');

  const [detailDish, setDetailDish] = useState(null);
  const [selectedCustomization, setSelectedCustomization] = useState('');
  const [dishNote, setDishNote] = useState('');

  const [cart, setCart] = useState([]);
  const [orderNotes, setOrderNotes] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderNotice, setOrderNotice] = useState('');
  const [orderError, setOrderError] = useState('');

  const [activeOrderData, setActiveOrderData] = useState({ order: null, kots: [] });

  // Fetch Categories & Dishes from MongoDB
  useEffect(() => {
    const loadMenu = async () => {
      setLoadingMenu(true);
      try {
        const [catRes, menuRes] = await Promise.all([
          api.get('/categories'),
          api.get('/menu'),
        ]);
        setCategories(catRes.data?.data || []);
        setDishes(menuRes.data?.data || []);
      } catch (err) {
        console.error('Failed to load menu from MongoDB', err);
      } finally {
        setLoadingMenu(false);
      }
    };
    loadMenu();
  }, []);

  const fetchActiveTableOrder = useCallback(async (tableNum) => {
    try {
      const res = await api.get(`/orders/table/${tableNum}`);
      if (res.data?.data) {
        setActiveOrderData(res.data.data);
      }
    } catch {
      // Ignore if no active order
    }
  }, []);

  // Validate scanned QR table number against MongoDB & join Socket.IO table room
  useEffect(() => {
    if (!rawTableParam) {
      setValidatedTable(null);
      setTableError('');
      setCheckingTable(false);
      return;
    }

    const validateTable = async () => {
      setCheckingTable(true);
      setTableError('');
      try {
        const res = await api.get(`/tables/verify/${Number(rawTableParam)}`);
        const tbl = res.data?.data;
        setValidatedTable(tbl);
        fetchActiveTableOrder(tbl.tableNumber);

        socket.connect();
        socket.emit('join:table', tbl.tableNumber);
      } catch (err) {
        setValidatedTable(null);
        setTableError(
          err.response?.data?.message ||
            `Table ${rawTableParam} could not be verified. Please scan a valid DineFlow table QR code.`
        );
      } finally {
        setCheckingTable(false);
      }
    };

    validateTable();

    const handleTableOrderUpdate = () => {
      if (rawTableParam) fetchActiveTableOrder(Number(rawTableParam));
    };

    socket.on('table:orderUpdated', handleTableOrderUpdate);
    return () => {
      socket.off('table:orderUpdated', handleTableOrderUpdate);
    };
  }, [rawTableParam, fetchActiveTableOrder]);

  const categoryNames = useMemo(
    () => ['All', ...categories.map((c) => c.name)],
    [categories]
  );

  const filteredDishes = useMemo(() => {
    const list = dishes.filter((item) => {
      const catOk = selectedCategory === 'All' || item.categoryName === selectedCategory;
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
      return catOk && dietOk && searchOk;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [dishes, selectedCategory, dietFilter, searchQuery, sortBy]);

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

  const cartTotals = useMemo(() => {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    return { count, subtotal };
  }, [cart]);

  const submitTableOrder = async (e) => {
    e.preventDefault();
    setOrderError('');

    if (!validatedTable) {
      setOrderError('Please scan a valid DineFlow table QR code at your seat to submit an order.');
      return;
    }
    if (cart.length === 0) return;

    setSubmittingOrder(true);
    try {
      const res = await api.post('/orders/qr', {
        tableNumber: validatedTable.tableNumber,
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          quantity: c.qty,
          customization: c.customization,
          specialInstructions: c.note,
        })),
        specialInstructions: orderNotes.trim(),
      });

      setCart([]);
      setOrderNotes('');
      setOrderNotice(res.data?.message || 'Order sent to DineFlow Kitchen!');
      await fetchActiveTableOrder(validatedTable.tableNumber);
    } catch (err) {
      setOrderError(err.response?.data?.message || 'Could not submit order. Please try again.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const openDishDetail = (dish) => {
    setDetailDish(dish);
    setSelectedCustomization('');
    setDishNote('');
  };

  return (
    <div className="min-h-screen bg-cream text-charcoal pb-24">
      {/* Sticky Restaurant Header */}
      <header className="sticky top-0 z-40 bg-charcoal-950 text-cream border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-cream transition-colors"
              aria-label="Back to DineFlow home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center">
                <UtensilsCrossed className="w-4 h-4 text-cream" />
              </div>
              <div>
                <h1 className="font-display font-bold text-lg leading-none">
                  DINE<span className="text-gold-400">FLOW</span>
                </h1>
                <p className="text-[11px] text-cream/65 mt-0.5">QR Digital Dine-In Menu</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {validatedTable ? (
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-burgundy-700 border border-gold-400/40 text-xs font-bold text-gold-300"
                title="Table locked via QR code scan"
              >
                <Lock className="w-3 h-3" />
                <span>{validatedTable.label}</span>
              </div>
            ) : (
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold text-cream/75">
                <QrCode className="w-3.5 h-3.5 text-gold-400" />
                <span>Menu Preview</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-charcoal text-xs font-bold transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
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
                Verified via Table QR · {validatedTable.label} ({validatedTable.capacity} Seats)
              </p>
              <h2 className="text-xl sm:text-2xl font-bold font-display mt-1">
                Order Directly to {validatedTable.label}
              </h2>
              <p className="text-xs text-cream/80 mt-1">
                Your table number is locked automatically from the QR code. Add dishes anytime
                during your visit—your order goes live to DineFlow Kitchen.
              </p>
            </div>

            {activeOrderData.order && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/20 border border-white/20 text-xs font-bold text-cream whitespace-nowrap self-start sm:self-auto"
              >
                Active Order {activeOrderData.order.orderNumber} · ₹
                {activeOrderData.order.subtotal} ({activeOrderData.order.status})
              </button>
            )}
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
                Visiting DineFlow? Scan the QR code placed on your dining table to unlock
                tableside ordering for your seat.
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

        {/* Search, Diet & Category Controls */}
        <div className="bg-white rounded-2xl p-4 border border-burgundy-700/10 shadow-card-soft space-y-3.5">
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-charcoal/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Hyderabadi Biryani, Tandoori, Masala Dosa, Butter Chicken..."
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
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 border-t border-cream-200">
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
                          {dish.isSignature && (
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

      {/* Sticky Bottom Cart Bar */}
      {cartTotals.count > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30 max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="w-full rounded-2xl bg-charcoal text-cream px-5 py-3.5 shadow-2xl border border-gold-400/35 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-saffron-500 text-charcoal flex items-center justify-center font-extrabold text-sm">
                {cartTotals.count}
              </div>
              <div className="text-left">
                <p className="text-xs text-gold-300 font-semibold">
                  {validatedTable ? validatedTable.label : 'Menu Cart'}
                </p>
                <p className="text-sm font-bold">Subtotal ₹{cartTotals.subtotal}</p>
              </div>
            </div>
            <span className="px-4 py-2 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold">
              {validatedTable ? 'Review & Send Order' : 'View Cart'}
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

      {/* Table Order & Live Kitchen Tracker Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
          <div className="bg-cream w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="bg-charcoal text-cream px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-gold-300 font-bold uppercase tracking-wider">
                  {validatedTable ? `DineFlow · ${validatedTable.label}` : 'DineFlow Menu Cart'}
                </p>
                <h3 className="text-lg font-bold font-display">Your Table Order</h3>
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
              <form onSubmit={submitTableOrder} className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal/65">
                  Items in Cart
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
                            className="w-7 h-7 rounded-lg bg-burgundy-700 text-cream flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-1">
                        Special Instructions for Kitchen
                      </label>
                      <textarea
                        rows={2}
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="e.g., Serve starters first, less spicy..."
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-burgundy-700/15 text-xs text-charcoal resize-none focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                      />
                    </div>

                    <div className="bg-white rounded-2xl p-4 border border-burgundy-700/10 flex items-center justify-between text-sm font-bold">
                      <span>Subtotal</span>
                      <span className="text-burgundy-700 text-lg">₹{cartTotals.subtotal}</span>
                    </div>

                    {validatedTable ? (
                      <button
                        type="submit"
                        disabled={submittingOrder}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-burgundy-700 to-saffron-500 text-cream font-bold text-sm shadow-warm hover:brightness-110 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                      >
                        <ChefHat className="w-4 h-4" />
                        <span>
                          {submittingOrder
                            ? 'Sending to Kitchen...'
                            : `Submit Order for ${validatedTable.label}`}
                        </span>
                      </button>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-saffron-500/15 border border-saffron-500/35 text-xs text-charcoal font-medium text-center">
                        Please scan your dining table’s QR code (e.g., <code className="font-bold">/menu?table=5</code>) to submit an order to the kitchen.
                      </div>
                    )}
                  </div>
                )}
              </form>

              {/* Active MongoDB Order & Live KOT Progress for This Table */}
              {activeOrderData.order && (
                <div className="space-y-3 pt-4 border-t border-burgundy-700/15">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal/65">
                      Live Table Order ({activeOrderData.order.orderNumber})
                    </h4>
                    <span className="text-xs font-extrabold text-burgundy-700">
                      Total: ₹{activeOrderData.order.subtotal}
                    </span>
                  </div>

                  {activeOrderData.kots.map((kot) => (
                    <div
                      key={kot._id}
                      className="bg-white rounded-2xl p-4 border border-burgundy-700/10 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-burgundy-700">
                          {kot.kotNumber}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gold-400/25 text-charcoal">
                          <Sparkles className="w-3 h-3 text-saffron-600" />
                          {kot.status}
                        </span>
                      </div>
                      <ul className="space-y-1 text-xs text-charcoal/80">
                        {kot.items.map((it, idx) => (
                          <li key={idx} className="flex justify-between">
                            <span>
                              {it.quantity}× {it.name}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Menu;
