import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Crown,
  ShieldCheck,
  UserCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../components/ProtectedRoute';

const Login = () => {
  // null = Role Selection Screen | 'owner' | 'staff' | 'customer'
  const [selectedPortal, setSelectedPortal] = useState(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSelectPortal = (portal) => {
    setSelectedPortal(portal);
    setIdentifier('');
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Please enter your credentials and password.');
      return;
    }

    setIsSubmitting(true);
    const result = await login(identifier.trim(), password, selectedPortal);
    setIsSubmitting(false);

    if (result.success) {
      // Redirect strictly based on the verified MongoDB role returned by the backend
      navigate(getRoleHomePath(result.user.role));
    } else {
      setError(result.message || 'Invalid credentials or unauthorized role.');
    }
  };

  return (
    <div className="min-h-screen hero-mesh text-cream flex flex-col justify-center p-4 sm:p-6">
      <div className="max-w-4xl w-full mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cream/75 hover:text-gold-400 transition-colors"
          >
            <ArrowLeft size={15} />
            <span>Back to DineFlow Home</span>
          </Link>

          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center">
              <UtensilsCrossed className="w-4 h-4 text-cream" />
            </div>
            <span className="font-display font-bold text-lg text-cream">
              DINE<span className="text-gold-400">FLOW</span>
            </span>
          </Link>
        </div>

        {/* Step 1: Role Selection Cards */}
        {!selectedPortal ? (
          <div className="space-y-8">
            <div className="text-center space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-gold-400/30 text-gold-300 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                Secure Restaurant Portal
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold font-display text-cream">
                Select Your DineFlow Login Role
              </h1>
              <p className="text-sm text-cream/70 max-w-lg mx-auto">
                Choose Owner Login for restaurant management or Staff Login for Waiter and
                Kitchen workspaces.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* OWNER LOGIN CARD */}
              <motion.div
                whileHover={{ y: -5 }}
                className="rounded-3xl bg-charcoal-950/85 border border-gold-400/30 p-7 sm:p-8 shadow-2xl flex flex-col justify-between relative overflow-hidden group"
              >
                <div className="absolute -top-12 -right-12 w-36 h-36 bg-burgundy-700/35 rounded-full blur-2xl pointer-events-none" />
                <div className="space-y-4 relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-burgundy-700 to-gold-500 flex items-center justify-center shadow-glow-amber">
                    <Crown className="w-7 h-7 text-cream" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
                      OWNER LOGIN
                    </p>
                    <h2 className="text-2xl font-bold font-display text-cream mt-1">
                      Restaurant Owner Access
                    </h2>
                  </div>
                  <ul className="space-y-2 text-sm text-cream/75">
                    <li>• Restaurant owner access & controls.</li>
                    <li>• Manage restaurant operations.</li>
                    <li>• Manage menu, staff, tables, QR codes, reservations, sales & reports.</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectPortal('owner')}
                  className="mt-7 w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-saffron-500 to-burgundy-700 text-cream font-bold text-sm shadow-glow-amber hover:brightness-110 transition-all inline-flex items-center justify-center gap-2 relative z-10"
                >
                  <span>Continue as Owner</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>

              {/* STAFF LOGIN CARD */}
              <motion.div
                whileHover={{ y: -5 }}
                className="rounded-3xl bg-charcoal-950/85 border border-white/15 p-7 sm:p-8 shadow-2xl flex flex-col justify-between relative overflow-hidden group"
              >
                <div className="absolute -top-12 -right-12 w-36 h-36 bg-saffron-500/20 rounded-full blur-2xl pointer-events-none" />
                <div className="space-y-4 relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-saffron-500 to-burgundy-700 flex items-center justify-center shadow-warm">
                    <Briefcase className="w-7 h-7 text-cream" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-400">
                      STAFF LOGIN
                    </p>
                    <h2 className="text-2xl font-bold font-display text-cream mt-1">
                      Restaurant Employee Access
                    </h2>
                  </div>
                  <ul className="space-y-2 text-sm text-cream/75">
                    <li>• Restaurant employee access with Employee ID or email.</li>
                    <li>• Access assigned restaurant workspace automatically.</li>
                    <li>• Waiters → Waiter Floor & Billing · Chefs → Kitchen Display.</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectPortal('staff')}
                  className="mt-7 w-full py-3.5 px-5 rounded-xl bg-white/10 hover:bg-white/15 border border-gold-400/35 text-cream font-bold text-sm transition-all inline-flex items-center justify-center gap-2 relative z-10"
                >
                  <span>Continue as Staff</span>
                  <ArrowRight className="w-4 h-4 text-gold-400" />
                </button>
              </motion.div>
            </div>

            <div className="text-center space-y-2 pt-2">
              <p className="text-xs text-cream/65">
                Dining guest?{' '}
                <button
                  type="button"
                  onClick={() => handleSelectPortal('customer')}
                  className="text-gold-400 font-semibold hover:underline"
                >
                  Sign in as Guest
                </button>{' '}
                or{' '}
                <Link to="/register" className="text-gold-400 font-semibold hover:underline">
                  Create a Guest Account
                </Link>
              </p>
            </div>
          </div>
        ) : (
          /* Step 2: Role-Specific Credential Form */
          <div className="max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setSelectedPortal(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300 hover:text-gold-400 mb-5"
            >
              <ArrowLeft size={14} />
              <span>Change Login Role</span>
            </button>

            <div className="bg-charcoal-950/90 border border-white/15 rounded-3xl p-7 sm:p-8 shadow-2xl space-y-6">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center mx-auto shadow-glow-amber">
                  {selectedPortal === 'owner' ? (
                    <Crown className="w-6 h-6 text-cream" />
                  ) : selectedPortal === 'staff' ? (
                    <Briefcase className="w-6 h-6 text-cream" />
                  ) : (
                    <UserCheck className="w-6 h-6 text-cream" />
                  )}
                </div>
                <h1 className="text-2xl font-bold font-display text-cream">
                  {selectedPortal === 'owner'
                    ? 'Owner Login'
                    : selectedPortal === 'staff'
                    ? 'Staff Login'
                    : 'Guest Login'}
                </h1>
                <p className="text-xs text-cream/65">
                  {selectedPortal === 'owner'
                    ? 'Sign in with your verified Restaurant Owner email & password.'
                    : selectedPortal === 'staff'
                    ? 'Sign in with your Employee ID (e.g. WAIT-01, KITCH-01) or work email.'
                    : 'Sign in to your DineFlow guest account.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3.5 rounded-xl bg-burgundy-700/40 border border-burgundy-400/40 text-burgundy-100 text-xs">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-cream/70 mb-1.5">
                    {selectedPortal === 'staff' ? 'Employee ID or Email' : 'Email Address'}
                  </label>
                  <input
                    type={selectedPortal === 'staff' ? 'text' : 'email'}
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={
                      selectedPortal === 'owner'
                        ? 'owner@dineflow.in'
                        : selectedPortal === 'staff'
                        ? 'WAIT-01 or waiter@dineflow.in'
                        : 'guest@dineflow.in'
                    }
                    className="w-full px-4 py-2.5 rounded-xl bg-charcoal-900 border border-white/15 text-sm text-cream placeholder:text-cream/35 focus:outline-none focus:ring-2 focus:ring-saffron-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-cream/70 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl bg-charcoal-900 border border-white/15 text-sm text-cream placeholder:text-cream/35 focus:outline-none focus:ring-2 focus:ring-saffron-500"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-saffron-500 to-burgundy-700 text-cream font-bold text-sm shadow-glow-amber hover:brightness-110 disabled:opacity-50 transition-all"
                >
                  {isSubmitting ? 'Verifying Role & Signing In...' : 'Sign In'}
                </button>
              </form>

              <p className="text-[11px] text-center text-cream/50 leading-relaxed">
                Your actual role is verified securely against MongoDB on every request.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
