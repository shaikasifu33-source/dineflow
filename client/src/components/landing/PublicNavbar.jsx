import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, Menu, X, QrCode, CalendarCheck, LogIn, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../ProtectedRoute';

const navLinks = [
  { label: 'About', href: '/#about' },
  { label: 'Specials', href: '/#specials' },
  { label: 'Menu', href: '/menu' },
  { label: 'Gallery', href: '/#gallery' },
  { label: 'Reviews', href: '/#reviews' },
  { label: 'Visit Us', href: '/#contact' },
];

const PublicNavbar = () => {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-charcoal-950/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center shadow-glow-amber group-hover:scale-105 transition-transform">
            <UtensilsCrossed className="w-5 h-5 text-cream" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-cream font-display">
              DINE<span className="text-gold-400">FLOW</span>
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-[0.18em] text-gold-300/80 -mt-1">
              Authentic Indian Dining
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          {navLinks.map((item) =>
            item.href.startsWith('/#') ? (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-cream/85 hover:text-gold-400 transition-colors"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                to={item.href}
                className="text-sm font-medium text-cream/85 hover:text-gold-400 transition-colors"
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
                  <Link
                    to="/menu"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-gold-300 border border-gold-400/35 hover:bg-gold-400/10 transition-all"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Digital Menu</span>
                  </Link>

          <Link
            to="/reservations"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-saffron-500 to-burgundy-700 text-cream text-xs sm:text-sm font-semibold shadow-glow-amber hover:brightness-110 transition-all"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Reserve a Table</span>
          </Link>

          {user ? (
            <Link
              to={getRoleHomePath(user.role)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-cream text-xs font-semibold transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-gold-400" />
              <span>{user.name.split(' ')[0]}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-cream/90 hover:text-gold-400 border border-white/15 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg text-cream/80 hover:text-gold-400 hover:bg-white/10 transition-colors"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-charcoal-950 px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-1.5">
            {navLinks.map((item) =>
              item.href.startsWith('/#') ? (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-cream/85 hover:bg-white/5 hover:text-gold-400"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-cream/85 hover:bg-white/5 hover:text-gold-400"
                >
                  {item.label}
                </Link>
              )
            )}
          </div>
          <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2.5">
            <Link
              to="/menu"
              onClick={() => setMobileOpen(false)}
              className="text-center px-3 py-2.5 rounded-xl border border-gold-400/40 text-gold-300 text-xs font-semibold"
            >
              Digital Menu
            </Link>
            <Link
              to="/reservations"
              onClick={() => setMobileOpen(false)}
              className="text-center px-3 py-2.5 rounded-xl bg-saffron-500 text-charcoal text-xs font-bold"
            >
              Reserve Table
            </Link>
            <Link
              to={user ? getRoleHomePath(user.role) : '/login'}
              onClick={() => setMobileOpen(false)}
              className="col-span-2 text-center px-3 py-2 rounded-xl bg-white/10 text-cream text-xs font-semibold"
            >
              {user ? `Workspace (${user.name})` : 'Owner / Staff Login'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default PublicNavbar;
