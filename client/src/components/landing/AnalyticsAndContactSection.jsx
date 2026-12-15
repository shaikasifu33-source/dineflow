import React from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Mail,
  MapPin,
  Phone,
  Quote,
  Star,
  UtensilsCrossed,
  CalendarCheck,
  QrCode,
} from 'lucide-react';
import { GUEST_REVIEWS, RESTAURANT_INFO } from './LandingData';
import { ScrollReveal, StaggerContainer, StaggerItem } from '../MotionPrimitives';

const AnalyticsAndContactSection = () => {
  return (
    <>
      {/* Customer Reviews */}
      <section id="reviews" className="py-20 bg-cream-200/50 border-t border-burgundy-700/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block px-3.5 py-1 rounded-full bg-burgundy-700/10 text-burgundy-700 text-xs font-bold uppercase tracking-wider mb-3">
              Guest Love
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-charcoal">
              What Our Guests Say About DineFlow
            </h2>
            <p className="text-charcoal/70 mt-2">
              Memorable flavors, comforting hospitality, and effortless QR table dining.
            </p>
          </ScrollReveal>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {GUEST_REVIEWS.map((review) => (
              <StaggerItem key={review.name}>
                <div className="h-full bg-white rounded-2xl p-6 border border-burgundy-700/10 shadow-card-soft flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <Quote className="w-7 h-7 text-saffron-500/75" />
                      <div className="flex items-center gap-0.5 text-gold-500">
                        {Array.from({ length: review.rating }).map((_, idx) => (
                          <Star key={idx} className="w-4 h-4 fill-gold-400 text-gold-400" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-charcoal/80 leading-relaxed italic">
                      "{review.quote}"
                    </p>
                  </div>
                  <div className="pt-5 mt-5 border-t border-cream-200">
                    <p className="font-bold text-charcoal text-sm">{review.name}</p>
                    <p className="text-xs text-burgundy-700/80 font-medium mt-0.5">
                      {review.visitInfo}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Contact Information, Opening Hours & Location */}
      <section id="contact" className="py-20 bg-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-charcoal text-cream p-8 sm:p-12 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-10 relative overflow-hidden">
            <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-burgundy-700/40 rounded-full blur-3xl pointer-events-none" />

            <div className="lg:col-span-6 space-y-6 relative z-10">
              <span className="inline-block px-3.5 py-1 rounded-full bg-gold-400/15 text-gold-300 text-xs font-bold uppercase tracking-wider">
                Visit DineFlow
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold font-display">
                Join Us for Lunch or Dinner Tonight
              </h2>
              <p className="text-cream/75 text-sm leading-relaxed">
                Whether you’re craving Hyderabadi Dum Biryani, sizzling tandoori platters, or
                weekend South Indian specials, our dining room is warm and ready to welcome you.
              </p>

              <div className="space-y-4 pt-2 text-sm text-cream/90">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-saffron-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-cream">Location</p>
                    <p className="text-cream/75">{RESTAURANT_INFO.address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-saffron-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-cream">Phone</p>
                    <p className="text-cream/75">{RESTAURANT_INFO.phone}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-saffron-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-cream">Reservations Desk</p>
                    <p className="text-cream/75">{RESTAURANT_INFO.email}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative z-10 flex flex-col justify-between gap-6">
              <div className="bg-charcoal-800/90 border border-white/10 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-5 h-5 text-gold-400" />
                  <h3 className="text-lg font-bold font-display text-cream">Opening Hours</h3>
                </div>
                <div className="space-y-3 pt-1">
                  {RESTAURANT_INFO.hours.map((row) => (
                    <div
                      key={row.days}
                      className="flex items-center justify-between text-sm pb-2 border-b border-white/10 last:border-0 last:pb-0"
                    >
                      <span className="text-cream/75">{row.days}</span>
                      <span className="font-semibold text-gold-300">{row.time}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Link
                  to="/reservations"
                  className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-gradient-to-r from-saffron-500 to-burgundy-700 text-cream font-semibold text-sm shadow-glow-amber hover:brightness-110 transition-all"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>Reserve a Table</span>
                </Link>
                <Link
                  to="/menu?table=1"
                  className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-cream font-semibold text-sm transition-all"
                >
                  <QrCode className="w-4 h-4 text-gold-400" />
                  <span>Scan Table QR Demo</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Restaurant Footer */}
      <footer className="bg-charcoal-950 text-cream/80 border-t border-white/10 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center">
              <UtensilsCrossed className="w-5 h-5 text-cream" />
            </div>
            <div>
              <p className="font-display font-bold text-lg text-cream">
                Dine<span className="text-gold-400">Flow</span>
              </p>
              <p className="text-xs text-cream/55">
                Authentic Indian Restaurant · Dine-In & Table QR Ordering
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <Link to="/menu" className="hover:text-gold-400 transition-colors">
              Full Menu
            </Link>
            <Link to="/menu?table=1" className="hover:text-gold-400 transition-colors">
              QR Table Menu
            </Link>
            <Link to="/reservations" className="hover:text-gold-400 transition-colors">
              Table Reservations
            </Link>
            <Link to="/login" className="hover:text-gold-400 transition-colors">
              Guest / Staff Login
            </Link>
          </div>

          <p className="text-xs text-cream/45">
            © {new Date().getFullYear()} DineFlow Restaurant. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  );
};

export default AnalyticsAndContactSection;
