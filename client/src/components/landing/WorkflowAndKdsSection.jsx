import React from 'react';
import { Link } from 'react-router-dom';
import { QrCode, Camera, ArrowRight } from 'lucide-react';
import { DINE_IN_STEPS, RESTAURANT_GALLERY } from './LandingData';
import { ScrollReveal, StaggerContainer, StaggerItem } from '../MotionPrimitives';

const DEMO_TABLES = [1, 2, 3, 4];

const WorkflowAndKdsSection = () => {
  return (
    <>
      {/* How Dining & Table QR Works at DineFlow */}
      <section className="py-20 bg-cream-200/60 border-y border-burgundy-700/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-saffron-500/15 text-saffron-700 text-xs font-bold uppercase tracking-wider mb-3">
                <QrCode className="w-3.5 h-3.5" />
                Tableside QR Dining
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold font-display text-charcoal">
                Dine In with Zero Wait
              </h2>
              <p className="text-charcoal/70 mt-2">
                Visit DineFlow, take your seat, and scan the QR stand right on your table to
                explore dishes and send orders straight to our kitchen.
              </p>
            </div>

            {/* Quick Table QR Preview Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-charcoal/60 uppercase tracking-wider mr-1">
                Try Table QR:
              </span>
              {DEMO_TABLES.map((num) => (
                <Link
                  key={num}
                  to={`/menu?table=${num}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-burgundy-700 hover:text-cream text-burgundy-700 border border-burgundy-700/20 text-xs font-bold shadow-sm transition-all"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Table {String(num).padStart(2, '0')}</span>
                </Link>
              ))}
            </div>
          </ScrollReveal>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {DINE_IN_STEPS.map((item) => (
              <StaggerItem key={item.step}>
                <div className="h-full bg-white rounded-2xl p-6 border border-burgundy-700/10 shadow-card-soft hover:-translate-y-1 transition-transform">
                  <div className="text-4xl font-extrabold font-display text-burgundy-700/20 mb-3">
                    {item.step}
                  </div>
                  <h3 className="text-lg font-bold text-charcoal mb-2">{item.title}</h3>
                  <p className="text-sm text-charcoal/70 leading-relaxed">{item.description}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Restaurant Gallery */}
      <section id="gallery" className="py-20 bg-charcoal text-cream relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-burgundy-700/25 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gold-400/15 text-gold-300 text-xs font-bold uppercase tracking-wider mb-3">
                <Camera className="w-3.5 h-3.5" />
                Inside DineFlow
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold font-display text-cream">
                Restaurant Atmosphere & Culinary Craft
              </h2>
              <p className="text-cream/70 mt-2 max-w-2xl">
                Warm hospitality, live charcoal flames, and aromatic clay pots crafted fresh for
                lunch, family dinners, and weekend celebrations.
              </p>
            </div>

            <Link
              to="/reservations"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-saffron-500 to-burgundy-700 text-cream text-sm font-semibold shadow-glow-amber hover:brightness-110 transition-all self-start md:self-auto"
            >
              <span>Book Your Table</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </ScrollReveal>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {RESTAURANT_GALLERY.map((card) => (
              <StaggerItem key={card.title}>
                <div
                  className={`h-72 rounded-2xl bg-gradient-to-br ${card.tint} p-6 border border-white/10 shadow-2xl flex flex-col justify-between relative overflow-hidden group hover:-translate-y-1 transition-transform`}
                >
                  <span className="inline-block self-start px-3 py-1 rounded-full text-[11px] font-bold bg-black/35 text-gold-300 border border-gold-400/25">
                    {card.tag}
                  </span>

                  <div>
                    <h3 className="text-xl font-bold font-display text-cream group-hover:text-gold-300 transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-xs text-cream/75 mt-2 leading-relaxed">{card.subtitle}</p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>
    </>
  );
};

export default WorkflowAndKdsSection;
