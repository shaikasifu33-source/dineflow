import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck,
  Flame,
  QrCode,
  Sparkles,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import PublicNavbar from '../components/landing/PublicNavbar';
import MenuPreviewSection from '../components/landing/MenuPreviewSection';
import WorkflowAndKdsSection from '../components/landing/WorkflowAndKdsSection';
import AnalyticsAndContactSection from '../components/landing/AnalyticsAndContactSection';
import { CUISINE_SHOWCASE, DINING_HIGHLIGHTS } from '../components/landing/LandingData';
import { ScrollReveal, StaggerContainer, StaggerItem } from '../components/MotionPrimitives';
import api from '../services/api';
import { resolveFoodImage } from '../utils/imageUrl';

const HeroScene3D = lazy(() => import('../components/HeroScene3D'));

const Landing = () => {
  const [biryaniSpotlight, setBiryaniSpotlight] = useState([]);
  const [tandooriSpotlight, setTandooriSpotlight] = useState([]);

  useEffect(() => {
    api
      .get('/menu')
      .then((res) => {
        const list = res.data?.data || [];
        setBiryaniSpotlight(list.filter((d) => d.categoryName === 'Biryani').slice(0, 4));
        setTandooriSpotlight(list.filter((d) => d.categoryName === 'Tandoori').slice(0, 4));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-cream text-charcoal flex flex-col">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section – 3D Animated Hyderabadi Chicken Dum Biryani */}
        <section className="hero-mesh text-cream relative overflow-hidden pt-10 pb-20 lg:pt-14 lg:pb-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-gold-400/40 text-gold-300 text-xs font-bold tracking-[0.22em] uppercase"
                >
                  <Sparkles className="w-3.5 h-3.5 text-gold-400" />
                  <span>DINEFLOW</span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.08 }}
                  className="text-4xl sm:text-5xl lg:text-6xl font-bold font-display leading-[1.1] tracking-tight"
                >
                  <span className="bg-gradient-to-r from-cream via-gold-300 to-saffron-400 bg-clip-text text-transparent">
                    "Authentic Flavours. Extraordinary Experiences."
                  </span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.16 }}
                  className="text-lg sm:text-xl text-cream/90 font-medium max-w-xl leading-relaxed"
                >
                  "Experience the royal taste of authentic Indian cuisine."
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.22 }}
                  className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-burgundy-700/60 border border-gold-400/35 text-sm text-cream"
                >
                  <Flame className="w-4 h-4 text-gold-400 shrink-0" />
                  <span>
                    <strong className="text-gold-300">Signature Dish:</strong> Hyderabadi Chicken
                    Dum Biryani
                  </span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.28 }}
                  className="flex flex-wrap items-center gap-4 pt-2"
                >
                  <Link
                    to="/menu"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-saffron-500 to-burgundy-700 text-cream font-semibold text-sm shadow-glow-amber hover:brightness-110 transition-all"
                  >
                    <Utensils className="w-4 h-4" />
                    <span>Explore Menu</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    to="/reservations"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-gold-400/40 text-cream font-semibold text-sm transition-all"
                  >
                    <CalendarCheck className="w-4 h-4 text-gold-400" />
                    <span>Reserve a Table</span>
                  </Link>
                </motion.div>
              </div>

              {/* Interactive 3D Hyderabadi Chicken Dum Biryani Stage */}
              <div className="lg:col-span-6 relative">
                <Suspense
                  fallback={
                    <div className="h-[380px] sm:h-[450px] flex items-center justify-center">
                      <div className="w-24 h-24 rounded-full border-4 border-gold-400/30 border-t-gold-400 animate-spin" />
                    </div>
                  }
                >
                  <HeroScene3D />
                </Suspense>

                <motion.div
                  animate={{ y: [0, -7, 0] }}
                  transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}
                  className="hidden sm:flex items-center gap-3 glass-dark rounded-2xl px-4 py-3 shadow-2xl absolute top-6 left-0 lg:-left-2"
                >
                  <img
                    src="/images/menu/hyderabadi-chicken-biryani.jpg"
                    alt="Hyderabadi Chicken Dum Biryani"
                    className="w-11 h-11 rounded-xl object-cover border border-gold-400/40"
                  />
                  <div>
                    <p className="text-xs font-bold text-cream">Hyderabadi Chicken Dum Biryani</p>
                    <p className="text-[11px] text-gold-400">Copper Handi · ₹340</p>
                  </div>
                </motion.div>

                <motion.div
                  animate={{ y: [0, 7, 0] }}
                  transition={{ repeat: Infinity, duration: 5.5, ease: 'easeInOut' }}
                  className="hidden sm:flex items-center gap-3 glass-dark rounded-2xl px-4 py-3 shadow-2xl absolute bottom-6 right-0"
                >
                  <div className="w-10 h-10 rounded-xl bg-fresh/20 text-fresh flex items-center justify-center">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-cream">Table QR Ordering</p>
                    <p className="text-[11px] text-cream/70">Scan at your table & order</p>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* About DineFlow */}
        <section id="about" className="py-20 bg-cream border-b border-burgundy-700/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-4">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-burgundy-700/10 text-burgundy-700 text-xs font-bold uppercase tracking-wider">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                About DineFlow
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold font-display text-charcoal leading-tight">
                A Celebration of Indian Spices, Warmth & Hospitality
              </h2>
              <p className="text-charcoal/75 leading-relaxed">
                At DineFlow, every meal begins with whole roasted spices, saffron-kissed aged
                basmati, and glowing charcoal embers. Enjoy classic regional recipes from
                Hyderabad, Andhra Pradesh, and North India alongside effortless tableside QR
                ordering inside our dining room.
              </p>
            </ScrollReveal>

            <StaggerContainer className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DINING_HIGHLIGHTS.map((item) => (
                <StaggerItem key={item.id}>
                  <div className="h-full bg-white rounded-2xl p-5 border border-burgundy-700/10 shadow-card-soft">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-saffron-500/15 text-saffron-700 text-[11px] font-bold uppercase tracking-wider">
                      {item.badge}
                    </span>
                    <h3 className="text-base font-bold text-charcoal mt-2">{item.title}</h3>
                    <p className="text-xs text-charcoal/70 mt-1.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* Special Biryanis & Tandoori Specials */}
        <section id="specials" className="py-20 bg-cream">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
            <div>
              <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <span className="inline-block px-3.5 py-1 rounded-full bg-saffron-500/15 text-saffron-700 text-xs font-bold uppercase tracking-wider mb-2">
                    House Specialties
                  </span>
                  <h2 className="text-3xl font-bold font-display text-charcoal">
                    Royal Biryani Specials
                  </h2>
                </div>
                <Link
                  to="/menu?category=Biryani"
                  className="text-sm font-bold text-burgundy-700 hover:text-saffron-600 inline-flex items-center gap-1"
                >
                  <span>Explore All Biryanis</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </ScrollReveal>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {biryaniSpotlight.map((dish) => (
                  <div
                    key={dish._id}
                    className="bg-white rounded-2xl overflow-hidden border border-burgundy-700/10 shadow-card-soft hover:shadow-warm transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="relative h-40 overflow-hidden bg-charcoal-900">
                        <img
                          src={resolveFoodImage(dish.image)}
                          alt={dish.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <span
                          className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            dish.isVeg ? 'bg-fresh text-white' : 'bg-burgundy-700 text-cream'
                          }`}
                        >
                          {dish.isVeg ? 'VEG' : 'NON-VEG'}
                        </span>
                      </div>
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-charcoal text-sm">{dish.name}</h3>
                          <span className="text-sm font-extrabold text-burgundy-700 shrink-0">
                            ₹{dish.price}
                          </span>
                        </div>
                        <p className="text-xs text-charcoal/70 mt-1.5 leading-relaxed line-clamp-2">
                          {dish.description}
                        </p>
                      </div>
                    </div>
                    <p className="px-4 pb-3 text-[11px] text-saffron-700 font-semibold">
                      {dish.prepTime} · {dish.spiceLevel}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <span className="inline-block px-3.5 py-1 rounded-full bg-burgundy-700/10 text-burgundy-700 text-xs font-bold uppercase tracking-wider mb-2">
                    Charcoal Clay Oven
                  </span>
                  <h2 className="text-3xl font-bold font-display text-charcoal">
                    Tandoori Specials
                  </h2>
                </div>
                <Link
                  to="/menu?category=Tandoori"
                  className="text-sm font-bold text-burgundy-700 hover:text-saffron-600 inline-flex items-center gap-1"
                >
                  <span>Explore Tandoori</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </ScrollReveal>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {tandooriSpotlight.map((dish) => (
                  <div
                    key={dish._id}
                    className="bg-white rounded-2xl overflow-hidden border border-burgundy-700/10 shadow-card-soft hover:shadow-warm transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="relative h-40 overflow-hidden bg-charcoal-900">
                        <img
                          src={resolveFoodImage(dish.image)}
                          alt={dish.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <span
                          className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            dish.isVeg ? 'bg-fresh text-white' : 'bg-burgundy-700 text-cream'
                          }`}
                        >
                          {dish.isVeg ? 'VEG' : 'NON-VEG'}
                        </span>
                      </div>
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-charcoal text-sm">{dish.name}</h3>
                          <span className="text-sm font-extrabold text-burgundy-700 shrink-0">
                            ₹{dish.price}
                          </span>
                        </div>
                        <p className="text-xs text-charcoal/70 mt-1.5 leading-relaxed line-clamp-2">
                          {dish.description}
                        </p>
                      </div>
                    </div>
                    <p className="px-4 pb-3 text-[11px] text-saffron-700 font-semibold">
                      {dish.prepTime} · {dish.spiceLevel}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <ScrollReveal className="text-center max-w-2xl mx-auto mb-10">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gold-400/20 text-charcoal text-xs font-bold uppercase tracking-wider mb-2">
                  <Utensils className="w-3.5 h-3.5 text-burgundy-700" />
                  9 Authentic Categories
                </span>
                <h2 className="text-3xl font-bold font-display text-charcoal">
                  Our Popular Cuisines
                </h2>
              </ScrollReveal>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {CUISINE_SHOWCASE.map((cuisine) => (
                  <Link
                    key={cuisine.name}
                    to="/menu"
                    className={`rounded-2xl bg-gradient-to-br ${cuisine.tint} p-6 text-cream shadow-warm hover:-translate-y-1 transition-transform flex flex-col justify-between min-h-[150px]`}
                  >
                    <span className="self-start px-2.5 py-1 rounded-full bg-black/30 text-gold-300 text-[11px] font-bold">
                      {cuisine.count}
                    </span>
                    <div className="mt-4">
                      <h3 className="text-xl font-bold font-display">{cuisine.name}</h3>
                      <p className="text-xs text-cream/80 mt-1">{cuisine.highlight}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        <WorkflowAndKdsSection />
        <MenuPreviewSection />
        <AnalyticsAndContactSection />
      </main>
    </div>
  );
};

export default Landing;
