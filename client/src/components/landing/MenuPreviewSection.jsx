import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Flame, Leaf, Clock, ArrowRight, Utensils } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../services/api';
import { resolveFoodImage } from '../../utils/imageUrl';
import { ScrollReveal } from '../MotionPrimitives';

const CATEGORIES = [
  'All Signatures',
  'Biryani',
  'Tandoori',
  'South Indian',
  'North Indian',
  'Starters',
  'Chinese',
  'Pizza and Burgers',
  'Desserts',
  'Beverages',
];

const MenuPreviewSection = () => {
  const [items, setItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All Signatures');
  const [searchTerm, setSearchTerm] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  useEffect(() => {
    api
      .get('/menu')
      .then((res) => {
        if (res.data?.data) setItems(res.data.data);
      })
      .catch(() => {});
  }, []);

  const visibleItems = useMemo(() => {
    const base =
      selectedCategory === 'All Signatures' && !searchTerm.trim()
        ? items.filter((item) => item.isSignature)
        : items;

    return base
      .filter((item) => {
        const matchesCat =
          selectedCategory === 'All Signatures' || item.categoryName === selectedCategory;
        const matchesVeg = !vegOnly || item.isVeg;
        const matchesSearch =
          !searchTerm.trim() ||
          item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.description.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesCat && matchesVeg && matchesSearch;
      })
      .slice(0, 9);
  }, [items, selectedCategory, searchTerm, vegOnly]);

  return (
    <section id="menu-preview" className="py-20 bg-cream relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-burgundy-700/10 text-burgundy-700 text-xs font-bold uppercase tracking-wider mb-3">
              <Utensils className="w-3.5 h-3.5" />
              Explore Our Kitchen
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-charcoal">
              Popular Indian Cuisines & Signature Plates
            </h2>
            <p className="text-charcoal/70 mt-2 max-w-2xl">
              Freshly prepared dishes across all 9 DineFlow categories—from Hyderabadi Dum
              Biryanis and Charcoal Tandoor to Andhra Meals, Dosas, and Desserts.
            </p>
          </div>

          <Link
            to="/menu"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-burgundy-700 hover:bg-burgundy-800 text-cream text-sm font-semibold shadow-warm transition-all self-start lg:self-auto"
          >
            <span>Explore Full Menu</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </ScrollReveal>

        <div className="bg-white rounded-2xl p-4 shadow-card-soft border border-burgundy-700/10 mb-8 space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-burgundy-700 text-cream shadow-warm'
                    : 'bg-cream-200/80 text-charcoal/80 hover:bg-cream-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1 border-t border-cream-200">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-charcoal/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search biryani, dosa, tikka, butter chicken..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm text-charcoal placeholder:text-charcoal/45 focus:outline-none focus:ring-2 focus:ring-burgundy-700"
              />
            </div>

            <button
              type="button"
              onClick={() => setVegOnly((prev) => !prev)}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                vegOnly
                  ? 'bg-fresh text-white border-fresh'
                  : 'bg-white text-charcoal/80 border-charcoal/15 hover:border-fresh/50'
              }`}
            >
              <Leaf className="w-3.5 h-3.5" />
              <span>Pure Veg Only</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleItems.map((item) => (
            <motion.article
              key={item._id}
              layout
              whileHover={{ y: -4 }}
              className="bg-white rounded-2xl overflow-hidden border border-burgundy-700/10 shadow-card-soft flex flex-col justify-between group"
            >
              <div>
                <div className="relative h-48 overflow-hidden bg-charcoal-900">
                  <img
                    src={resolveFoodImage(item.image)}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-charcoal/80 text-cream backdrop-blur-sm">
                      {item.categoryName}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        item.isVeg ? 'bg-fresh text-white' : 'bg-burgundy-700 text-cream'
                      }`}
                    >
                      {item.isVeg ? 'VEG' : 'NON-VEG'}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-cream">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-gold-400" /> {item.prepTime}
                    </span>
                    {item.isSignature && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-400 text-charcoal font-bold text-[10px]">
                        <Flame className="w-3 h-3" /> Signature
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-charcoal group-hover:text-burgundy-700 transition-colors">
                      {item.name}
                    </h3>
                    <span className="text-lg font-extrabold text-burgundy-700 shrink-0">
                      ₹{item.price}
                    </span>
                  </div>
                  <p className="text-sm text-charcoal/70 mt-2 leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-4 pt-3 flex items-center justify-between border-t border-cream-200 text-xs">
                <span className="text-charcoal/55 font-medium">
                  {item.isAvailable ? 'Available for Dine-In' : 'Currently Sold Out'}
                </span>
                <Link
                  to="/menu"
                  className="font-bold text-burgundy-700 hover:text-saffron-600 inline-flex items-center gap-1"
                >
                  <span>View in Menu</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default MenuPreviewSection;
