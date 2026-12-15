import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Phone,
  Search,
  Users,
  XCircle,
  QrCode,
} from 'lucide-react';
import PublicNavbar from '../components/landing/PublicNavbar';
import api from '../services/api';

const TIME_SLOTS = ['12:00 PM', '1:30 PM', '3:00 PM', '7:00 PM', '8:30 PM', '9:45 PM'];

const Reservations = () => {
  const todayStr = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    date: todayStr,
    timeSlot: '7:00 PM',
    guests: 4,
    customerName: '',
    phone: '',
  });
  const [availableTables, setAvailableTables] = useState([]);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedReservation, setConfirmedReservation] = useState(null);

  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    const checkAvail = async () => {
      setCheckingAvail(true);
      try {
        const res = await api.get('/reservations/availability', {
          params: {
            date: form.date,
            timeSlot: form.timeSlot,
            guests: form.guests,
          },
        });
        setAvailableTables(res.data?.data || []);
      } catch {
        setAvailableTables([]);
      } finally {
        setCheckingAvail(false);
      }
    };
    checkAvail();
  }, [form.date, form.timeSlot, form.guests]);

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.customerName.trim() || !form.phone.trim()) {
      setError('Please enter your name and phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/reservations', form);
      setConfirmedReservation(res.data?.data);
      setForm((prev) => ({ ...prev, customerName: '', phone: '' }));
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to confirm reservation. Please try another slot.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    if (!lookupCode.trim()) return;

    try {
      const res = await api.get(`/reservations/code/${lookupCode.trim()}`);
      setLookupResult(res.data?.data);
    } catch (err) {
      setLookupError(err.response?.data?.message || 'Reservation not found.');
    }
  };

  const handleCancelReservation = async (code) => {
    try {
      const res = await api.patch(`/reservations/code/${code}/cancel`);
      setLookupResult(res.data?.data);
      if (confirmedReservation?.confirmationCode === code) {
        setConfirmedReservation(res.data?.data);
      }
    } catch (err) {
      setLookupError(err.response?.data?.message || 'Could not cancel reservation.');
    }
  };

  return (
    <div className="min-h-screen bg-cream text-charcoal flex flex-col">
      <PublicNavbar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-burgundy-700/10 text-burgundy-700 text-xs font-bold uppercase tracking-wider">
            <CalendarCheck className="w-3.5 h-3.5" />
            DineFlow Table Booking
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-charcoal">
            Reserve Your Table at DineFlow
          </h1>
          <p className="text-sm text-charcoal/70">
            Book your preferred date and dining slot online. Double-booking is prevented
            automatically against our restaurant floor schedule.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-burgundy-700/10 shadow-warm space-y-6">
            <h2 className="text-xl font-bold font-display text-charcoal">Book a Dining Table</h2>

            {confirmedReservation ? (
              <div className="rounded-2xl bg-fresh/10 border border-fresh/35 p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-7 h-7 text-fresh shrink-0" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-fresh">
                      Reservation {confirmedReservation.status}
                    </p>
                    <h3 className="text-xl font-bold font-display text-charcoal">
                      Code: {confirmedReservation.confirmationCode}
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm bg-white rounded-xl p-4 border border-burgundy-700/10">
                  <div>
                    <p className="text-xs text-charcoal/55">Guest Name</p>
                    <p className="font-bold">{confirmedReservation.customerName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal/55">Assigned Table</p>
                    <p className="font-bold text-burgundy-700">
                      Table {String(confirmedReservation.tableNumber).padStart(2, '0')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal/55">Date & Time</p>
                    <p className="font-bold">
                      {confirmedReservation.date} · {confirmedReservation.timeSlot}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal/55">Party Size</p>
                    <p className="font-bold">{confirmedReservation.guests} Guests</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    to={`/menu?table=${confirmedReservation.tableNumber}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-burgundy-700 text-cream text-xs font-bold"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Preview Menu</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirmedReservation(null)}
                    className="px-4 py-2.5 rounded-xl border border-charcoal/20 text-xs font-bold text-charcoal hover:bg-cream-200"
                  >
                    Book Another Table
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirm} className="space-y-5">
                {error && (
                  <div className="p-3.5 rounded-xl bg-burgundy-700/10 border border-burgundy-700/30 text-burgundy-800 text-xs font-medium">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-1.5">
                      Date
                    </label>
                    <input
                      type="date"
                      min={todayStr}
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-1.5">
                      Number of Guests
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-charcoal/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <select
                        value={form.guests}
                        onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'Guest' : 'Guests'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-2">
                    Select Time Slot
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setForm({ ...form, timeSlot: slot })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                          form.timeSlot === slot
                            ? 'bg-burgundy-700 text-cream border-burgundy-700 shadow-warm'
                            : 'bg-cream-100 text-charcoal border-burgundy-700/15 hover:bg-cream-200'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{slot}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="px-4 py-3 rounded-xl bg-cream-100 border border-burgundy-700/10 flex items-center justify-between text-xs">
                  <span className="font-semibold text-charcoal/75">
                    Availability for {form.date} at {form.timeSlot}:
                  </span>
                  <span
                    className={`font-bold ${
                      availableTables.length > 0 ? 'text-fresh' : 'text-burgundy-700'
                    }`}
                  >
                    {checkingAvail
                      ? 'Checking...'
                      : availableTables.length > 0
                      ? `${availableTables.length} Table(s) Available`
                      : 'Fully Booked'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-1.5">
                      Guest Name *
                    </label>
                    <input
                      type="text"
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      placeholder="Raghavendra Rao"
                      className="w-full px-4 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/65 mb-1.5">
                      Phone Number *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-charcoal/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+91 98490 12345"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream-100 border border-burgundy-700/15 text-sm focus:outline-none focus:ring-2 focus:ring-burgundy-700"
                        required
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || availableTables.length === 0}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-saffron-500 to-burgundy-700 text-cream font-bold text-sm shadow-glow-amber hover:brightness-110 disabled:opacity-50 transition-all"
                >
                  {submitting ? 'Confirming Reservation...' : 'Confirm Table Reservation'}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 bg-charcoal text-cream rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
            <h2 className="text-xl font-bold font-display">Manage Your Reservation</h2>
            <p className="text-xs text-cream/70 leading-relaxed">
              Enter your DineFlow confirmation code (e.g., <code className="text-gold-300">DFR-XXXXXX</code>)
              to view or cancel your booking.
            </p>

            <form onSubmit={handleLookup} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-cream/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="Enter code (DFR-XXXXXX)"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-charcoal-950 border border-white/15 text-sm text-cream placeholder:text-cream/35 focus:outline-none focus:ring-2 focus:ring-saffron-500 uppercase"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-charcoal text-xs font-bold"
              >
                Find
              </button>
            </form>

            {lookupError && (
              <p className="text-xs text-saffron-300 bg-burgundy-700/35 px-3.5 py-2.5 rounded-xl border border-burgundy-500/40">
                {lookupError}
              </p>
            )}

            {lookupResult && (
              <div className="bg-charcoal-800 rounded-2xl p-4 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gold-400">
                    {lookupResult.confirmationCode}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      lookupResult.status === 'Confirmed'
                        ? 'bg-fresh/20 text-emerald-300'
                        : 'bg-burgundy-700/40 text-burgundy-200'
                    }`}
                  >
                    {lookupResult.status}
                  </span>
                </div>
                <div className="text-xs text-cream/80 space-y-1">
                  <p>
                    <strong>Guest:</strong> {lookupResult.customerName} ({lookupResult.phone})
                  </p>
                  <p>
                    <strong>Table:</strong> Table{' '}
                    {String(lookupResult.tableNumber).padStart(2, '0')} · {lookupResult.guests}{' '}
                    Guests
                  </p>
                  <p>
                    <strong>Slot:</strong> {lookupResult.date} at {lookupResult.timeSlot}
                  </p>
                </div>

                {lookupResult.status === 'Confirmed' && (
                  <button
                    type="button"
                    onClick={() => handleCancelReservation(lookupResult.confirmationCode)}
                    className="w-full py-2 rounded-xl bg-burgundy-700 hover:bg-burgundy-600 text-cream text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Cancel Reservation</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Reservations;
