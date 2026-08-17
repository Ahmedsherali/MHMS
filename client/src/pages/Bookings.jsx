import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api from '../api/client';
import PageHeader from '../components/PageHeader';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import BookingCalendar from '../components/BookingCalendar';
import PhoneInput from '../components/PhoneInput';
import PricingBreakdown from '../components/PricingBreakdown';
import { SHIFTS, PACKAGE_TYPES } from '../utils/constants';
import { formatCurrency, formatDate, getMonthKey } from '../utils/formatters';
import { validatePhone, validateGuestCount, validateDiscount } from '../utils/validators';
import { calculateTotals } from '../utils/pricing';

const emptyForm = {
  hallId: '',
  customerName: '',
  phone: '',
  shift: 'EVENING',
  guestCount: '',
  packageType: 'HALL_ONLY',
  menuPackageId: '',
  isAC: false,
  discountPercent: '0',
  notes: '',
};

export default function Bookings() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(null);
  const [calendarSummary, setCalendarSummary] = useState({});
  const [bookings, setBookings] = useState([]);
  const [dayBookings, setDayBookings] = useState([]);
  const [halls, setHalls] = useState([]);
  const [menuPackages, setMenuPackages] = useState([]);
  const [pricingSettings, setPricingSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [phoneError, setPhoneError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [occupiedShifts, setOccupiedShifts] = useState([]);

  const monthKey = getMonthKey(year, month);

  const fetchCalendar = useCallback(async () => {
    try {
      const res = await api.get(`/bookings/calendar/summary?month=${monthKey}`);
      setCalendarSummary(res.data || {});
    } catch (err) {
      console.error('fetchCalendar error:', err);
    }
  }, [monthKey]);

  const fetchBookings = useCallback(async () => {
    try {
      const res = await api.get('/bookings');
      setBookings(res.data || []);
    } catch (err) {
      console.error('fetchBookings error:', err);
      setError(err.message);
    }
  }, []);

  const fetchInitial = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [hallsRes, menuRes, pricingRes] = await Promise.all([
        api.get('/halls'),
        api.get('/menu-packages?active=true'),
        api.get('/pricing-settings'),
      ]);
      setHalls(hallsRes.data || []);
      setMenuPackages(menuRes.data || []);
      setPricingSettings(pricingRes.data);
      if (hallsRes.data?.length && !form.hallId) {
        setForm((f) => ({ ...f, hallId: String(hallsRes.data[0].id) }));
      }
      await Promise.all([fetchCalendar(), fetchBookings()]);
    } catch (err) {
      console.error('fetchInitial error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchCalendar, fetchBookings]);

  useEffect(() => {
    fetchInitial();
  }, [fetchInitial]);

  useEffect(() => {
    fetchCalendar();
  }, [fetchCalendar]);

  useEffect(() => {
    if (!selectedDate) {
      setDayBookings([]);
      return;
    }
    try {
      const filtered = bookings.filter((b) => {
        const d = new Date(b.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return key === selectedDate;
      });
      setDayBookings(filtered);
    } catch (err) {
      console.error('filter day bookings error:', err);
    }
  }, [selectedDate, bookings]);

  useEffect(() => {
    if (!selectedDate || !form.hallId) {
      setOccupiedShifts([]);
      return;
    }
    try {
      const occupied = dayBookings
        .filter((b) => String(b.hallId) === String(form.hallId) && b.id !== editingId)
        .map((b) => b.shift);
      setOccupiedShifts(occupied);
    } catch (err) {
      console.error('occupiedShifts error:', err);
    }
  }, [selectedDate, form.hallId, dayBookings, editingId]);

  const selectedMenu = menuPackages.find((m) => String(m.id) === String(form.menuPackageId));
  const guestCheck = validateGuestCount(form.guestCount);
  const discountCheck = validateDiscount(form.discountPercent);
  const totals = calculateTotals({
    packageType: form.packageType,
    guestCount: guestCheck.valid ? guestCheck.value : 0,
    isAC: form.isAC,
    discountPercent: discountCheck.valid ? discountCheck.value : 0,
    hallOnlyBasePrice: pricingSettings?.hallOnlyBasePrice,
    acSurchargePerHead: pricingSettings?.acSurchargePerHead,
    menuPackagePrice: selectedMenu?.pricePerHead,
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      hallId: halls[0] ? String(halls[0].id) : '',
      date: selectedDate,
    });
    setPhoneError('');
    setModalOpen(true);
  };

  const openEdit = (booking) => {
    try {
      const d = new Date(booking.date);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      setEditingId(booking.id);
      setForm({
        hallId: String(booking.hallId),
        customerName: booking.customerName,
        phone: booking.phone,
        shift: booking.shift,
        guestCount: String(booking.guestCount),
        packageType: booking.packageType,
        menuPackageId: booking.menuPackageId ? String(booking.menuPackageId) : '',
        isAC: booking.isAC,
        discountPercent: String(booking.discountPercent),
        notes: booking.notes || '',
        date: dateKey,
      });
      setSelectedDate(dateKey);
      setPhoneError('');
      setModalOpen(true);
    } catch (err) {
      console.error('openEdit error:', err);
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setPhoneError('');

    try {
      const phoneVal = validatePhone(form.phone);
      if (!phoneVal.valid) {
        setPhoneError(phoneVal.message);
        return;
      }
      if (!guestCheck.valid) {
        setError(guestCheck.message);
        return;
      }
      if (!discountCheck.valid) {
        setError(discountCheck.message);
        return;
      }
      if (occupiedShifts.includes(form.shift)) {
        setError('This shift is already booked. Delete the existing booking first.');
        return;
      }
      if (form.packageType === 'HALL_WITH_CATERING' && !form.menuPackageId) {
        setError('Please select a menu package for Hall with Catering');
        return;
      }

      setSubmitting(true);
      const payload = {
        hallId: Number(form.hallId),
        date: selectedDate || form.date,
        shift: form.shift,
        customerName: form.customerName,
        phone: form.phone,
        guestCount: guestCheck.value,
        packageType: form.packageType,
        menuPackageId: form.packageType === 'HALL_WITH_CATERING' ? Number(form.menuPackageId) : null,
        isAC: form.isAC,
        discountPercent: discountCheck.value,
        notes: form.notes || null,
      };

      if (editingId) {
        await api.put(`/bookings/${editingId}`, payload);
      } else {
        await api.post('/bookings', payload);
      }

      setModalOpen(false);
      await Promise.all([fetchCalendar(), fetchBookings()]);
    } catch (err) {
      console.error('handleSubmit error:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this booking? The slot will become available again.')) return;
    try {
      setError('');
      await api.delete(`/bookings/${id}`);
      await Promise.all([fetchCalendar(), fetchBookings()]);
    } catch (err) {
      console.error('handleDelete error:', err);
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner message="Loading bookings..." />;

  return (
    <div>
      <PageHeader
        title="Hall Booking & Calendar"
        description="Manage hall reservations with shift-based scheduling"
        action={
          selectedDate && (
            <button
              type="button"
              onClick={openCreate}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Plus size={18} /> New Booking
            </button>
          )
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="grid gap-6 lg:grid-cols-2">
        <BookingCalendar
          year={year}
          month={month}
          summary={calendarSummary}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onMonthChange={(y, m) => { setYear(y); setMonth(m); }}
        />

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">
            {selectedDate ? `Bookings for ${formatDate(selectedDate)}` : 'Select a date'}
          </h3>

          {!selectedDate && (
            <p className="text-sm text-slate-500">Click a date on the calendar to view or create bookings.</p>
          )}

          {selectedDate && dayBookings.length === 0 && (
            <div className="text-center py-8">
              <p className="text-sm text-slate-500 mb-4">No bookings for this date.</p>
              <button
                type="button"
                onClick={openCreate}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Create Booking
              </button>
            </div>
          )}

          {dayBookings.length > 0 && (
            <div className="space-y-3">
              {dayBookings.map((b) => (
                <div key={b.id} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{b.customerName}</p>
                      <p className="text-sm text-slate-500">{SHIFTS[b.shift]?.label}</p>
                      <p className="text-sm text-slate-500">{b.phone} · {b.guestCount} guests</p>
                      <p className="text-sm text-slate-500">
                        {PACKAGE_TYPES[b.packageType]}
                        {b.isAC && ' · AC'}
                      </p>
                      <p className="mt-1 font-semibold text-emerald-700">{formatCurrency(b.finalTotal)}</p>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => openEdit(b)} className="rounded p-2 text-slate-400 hover:bg-slate-100 hover:text-emerald-600">
                        <Pencil size={16} />
                      </button>
                      <button type="button" onClick={() => handleDelete(b.id)} className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Booking' : 'New Booking'}
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Hall</label>
              <select
                value={form.hallId}
                onChange={(e) => setForm({ ...form, hallId: e.target.value })}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              >
                {halls.map((h) => (
                  <option key={h.id} value={h.id}>{h.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Date</label>
              <input
                type="date"
                value={selectedDate || form.date || ''}
                disabled
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Shift</label>
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.entries(SHIFTS).map(([key, { label }]) => {
                const occupied = occupiedShifts.includes(key);
                return (
                  <label
                    key={key}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${
                      occupied
                        ? 'cursor-not-allowed border-red-200 bg-red-50 opacity-60'
                        : form.shift === key
                          ? 'border-emerald-500 bg-emerald-50'
                          : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="shift"
                      value={key}
                      checked={form.shift === key}
                      disabled={occupied}
                      onChange={(e) => setForm({ ...form, shift: e.target.value })}
                      className="text-emerald-600"
                    />
                    <span>{label}{occupied && ' (Booked)'}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Customer Name</label>
            <input
              type="text"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <PhoneInput
            value={form.phone}
            onChange={(v) => setForm({ ...form, phone: v })}
            error={phoneError}
          />

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Number of Guests *</label>
            <input
              type="number"
              min="1"
              value={form.guestCount}
              onChange={(e) => setForm({ ...form, guestCount: e.target.value })}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Food Package</label>
            <select
              value={form.packageType}
              onChange={(e) => setForm({ ...form, packageType: e.target.value, menuPackageId: '' })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            >
              <option value="HALL_ONLY">
                Hall Only ({formatCurrency(pricingSettings?.hallOnlyBasePrice || 500)}/head)
              </option>
              <option value="HALL_WITH_CATERING">Hall with Catering</option>
            </select>
          </div>

          {form.packageType === 'HALL_WITH_CATERING' && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Menu Package</label>
              <select
                value={form.menuPackageId}
                onChange={(e) => setForm({ ...form, menuPackageId: e.target.value })}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              >
                <option value="">Select menu package</option>
                {menuPackages.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {formatCurrency(m.pricePerHead)}/head
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={form.isAC}
              onChange={(e) => setForm({ ...form, isAC: e.target.checked })}
              className="h-4 w-4 rounded text-emerald-600"
            />
            <span className="text-sm font-medium text-slate-700">
              AC (+{formatCurrency(pricingSettings?.acSurchargePerHead || 100)} per head)
            </span>
          </label>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Discount (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={form.discountPercent}
              onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <PricingBreakdown totals={totals} guestCount={guestCheck.valid ? guestCheck.value : 0} />

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !guestCheck.valid}
              className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingId ? 'Update Booking' : 'Create Booking'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
