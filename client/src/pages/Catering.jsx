import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api from '../api/client';
import PageHeader from '../components/PageHeader';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import PhoneInput from '../components/PhoneInput';
import PricingBreakdown from '../components/PricingBreakdown';
import { formatCurrency, formatDate } from '../utils/formatters';
import { validatePhone, validateGuestCount, validateDiscount } from '../utils/validators';
import { calculateTotals } from '../utils/pricing';

const emptyForm = {
  customerName: '',
  phone: '',
  eventDate: '',
  guestCount: '',
  menuPackageId: '',
  isAC: false,
  discountPercent: '0',
  notes: '',
};

export default function Catering() {
  const [orders, setOrders] = useState([]);
  const [menuPackages, setMenuPackages] = useState([]);
  const [pricingSettings, setPricingSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [phoneError, setPhoneError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [ordersRes, menuRes, pricingRes] = await Promise.all([
        api.get('/catering-orders'),
        api.get('/menu-packages?active=true'),
        api.get('/pricing-settings'),
      ]);
      setOrders(ordersRes.data || []);
      setMenuPackages(menuRes.data || []);
      setPricingSettings(pricingRes.data);
    } catch (err) {
      console.error('fetchData error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const selectedMenu = menuPackages.find((m) => String(m.id) === String(form.menuPackageId));
  const guestCheck = validateGuestCount(form.guestCount);
  const discountCheck = validateDiscount(form.discountPercent);
  const totals = calculateTotals({
    packageType: 'HALL_WITH_CATERING',
    guestCount: guestCheck.valid ? guestCheck.value : 0,
    isAC: form.isAC,
    discountPercent: discountCheck.valid ? discountCheck.value : 0,
    hallOnlyBasePrice: 0,
    acSurchargePerHead: pricingSettings?.acSurchargePerHead,
    menuPackagePrice: selectedMenu?.pricePerHead,
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, eventDate: new Date().toISOString().slice(0, 10) });
    setPhoneError('');
    setModalOpen(true);
  };

  const openEdit = (order) => {
    try {
      const d = new Date(order.eventDate);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      setEditingId(order.id);
      setForm({
        customerName: order.customerName,
        phone: order.phone,
        eventDate: dateKey,
        guestCount: String(order.guestCount),
        menuPackageId: String(order.menuPackageId),
        isAC: order.isAC,
        discountPercent: String(order.discountPercent),
        notes: order.notes || '',
      });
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
      if (!phoneVal.valid) { setPhoneError(phoneVal.message); return; }
      if (!guestCheck.valid) { setError(guestCheck.message); return; }
      if (!discountCheck.valid) { setError(discountCheck.message); return; }
      if (!form.menuPackageId) { setError('Please select a menu package'); return; }

      setSubmitting(true);
      const payload = {
        customerName: form.customerName,
        phone: form.phone,
        eventDate: form.eventDate,
        guestCount: guestCheck.value,
        menuPackageId: Number(form.menuPackageId),
        isAC: form.isAC,
        discountPercent: discountCheck.value,
        notes: form.notes || null,
      };

      if (editingId) {
        await api.put(`/catering-orders/${editingId}`, payload);
      } else {
        await api.post('/catering-orders', payload);
      }
      setModalOpen(false);
      await fetchData();
    } catch (err) {
      console.error('handleSubmit error:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this catering order?')) return;
    try {
      setError('');
      await api.delete(`/catering-orders/${id}`);
      await fetchData();
    } catch (err) {
      console.error('handleDelete error:', err);
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner message="Loading catering orders..." />;

  return (
    <div>
      <PageHeader
        title="Catering Management"
        description="Standalone catering orders independent of hall bookings"
        action={
          <button type="button" onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
            <Plus size={18} /> New Order
          </button>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Customer</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Event Date</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Menu</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Guests</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Total</th>
              <th className="px-4 py-3 text-right font-semibold text-slate-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No catering orders yet.</td></tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{o.customerName}</p>
                  <p className="text-xs text-slate-500">{o.phone}</p>
                </td>
                <td className="px-4 py-3">{formatDate(o.eventDate)}</td>
                <td className="px-4 py-3">{o.menuPackage?.name || '—'}{o.isAC && ' (AC)'}</td>
                <td className="px-4 py-3">{o.guestCount}</td>
                <td className="px-4 py-3 font-semibold text-emerald-700">{formatCurrency(o.finalTotal)}</td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => openEdit(o)} className="mr-1 rounded p-2 text-slate-400 hover:bg-slate-100 hover:text-emerald-600"><Pencil size={16} /></button>
                  <button type="button" onClick={() => handleDelete(o.id)} className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Catering Order' : 'New Catering Order'} wide>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Customer Name</label>
            <input type="text" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} error={phoneError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Event Date</label>
              <input type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Guest Count *</label>
              <input type="number" min="1" value={form.guestCount} onChange={(e) => setForm({ ...form, guestCount: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Menu Package</label>
            <select value={form.menuPackageId} onChange={(e) => setForm({ ...form, menuPackageId: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm">
              <option value="">Select menu package</option>
              {menuPackages.map((m) => (
                <option key={m.id} value={m.id}>{m.name} — {formatCurrency(m.pricePerHead)}/head</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 cursor-pointer hover:bg-slate-50">
            <input type="checkbox" checked={form.isAC} onChange={(e) => setForm({ ...form, isAC: e.target.checked })} className="h-4 w-4 rounded text-emerald-600" />
            <span className="text-sm font-medium text-slate-700">AC (+{formatCurrency(pricingSettings?.acSurchargePerHead || 100)} per head)</span>
          </label>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Discount (%)</label>
            <input type="number" min="0" max="100" step="0.01" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <PricingBreakdown totals={totals} guestCount={guestCheck.valid ? guestCheck.value : 0} />
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Notes</label>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting || !guestCheck.valid} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              {submitting ? 'Saving...' : editingId ? 'Update Order' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
