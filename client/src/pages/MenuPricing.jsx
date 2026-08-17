import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api from '../api/client';
import PageHeader from '../components/PageHeader';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import { formatCurrency } from '../utils/formatters';

const emptyForm = { name: '', description: '', pricePerHead: '', isActive: true };

export default function MenuPricing() {
  const [packages, setPackages] = useState([]);
  const [pricingSettings, setPricingSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [settingsForm, setSettingsForm] = useState({ hallOnlyBasePrice: '', acSurchargePerHead: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [menuRes, pricingRes] = await Promise.all([
        api.get('/menu-packages'),
        api.get('/pricing-settings'),
      ]);
      setPackages(menuRes.data || []);
      setPricingSettings(pricingRes.data);
      setSettingsForm({
        hallOnlyBasePrice: String(pricingRes.data?.hallOnlyBasePrice || 500),
        acSurchargePerHead: String(pricingRes.data?.acSurchargePerHead || 100),
      });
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

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (pkg) => {
    setEditingId(pkg.id);
    setForm({
      name: pkg.name,
      description: pkg.description || '',
      pricePerHead: String(pkg.pricePerHead),
      isActive: pkg.isActive,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      const payload = {
        name: form.name,
        description: form.description || null,
        pricePerHead: Number(form.pricePerHead),
        isActive: form.isActive,
      };
      if (editingId) {
        await api.put(`/menu-packages/${editingId}`, payload);
      } else {
        await api.post('/menu-packages', payload);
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
    if (!window.confirm('Deactivate this menu package? It will no longer appear in booking options.')) return;
    try {
      setError('');
      await api.delete(`/menu-packages/${id}`);
      await fetchData();
    } catch (err) {
      console.error('handleDelete error:', err);
      setError(err.message);
    }
  };

  const handleSettingsSave = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      await api.put('/pricing-settings', {
        hallOnlyBasePrice: Number(settingsForm.hallOnlyBasePrice),
        acSurchargePerHead: Number(settingsForm.acSurchargePerHead),
      });
      setSettingsOpen(false);
      await fetchData();
    } catch (err) {
      console.error('handleSettingsSave error:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading menu pricing..." />;

  return (
    <div>
      <PageHeader
        title="Menu Pricing"
        description="Manage catering packages — changes propagate to hall booking options"
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Global Pricing
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Plus size={18} /> Add Package
            </button>
          </div>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Hall Only Base Price</p>
          <p className="text-xl font-bold text-slate-900">{formatCurrency(pricingSettings?.hallOnlyBasePrice)}/head</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">AC Surcharge</p>
          <p className="text-xl font-bold text-slate-900">+{formatCurrency(pricingSettings?.acSurchargePerHead)}/head</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Package Name</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Price/Head</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Status</th>
              <th className="px-4 py-3 text-right font-semibold text-slate-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {packages.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">No menu packages yet.</td>
              </tr>
            )}
            {packages.map((pkg) => (
              <tr key={pkg.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{pkg.name}</p>
                  {pkg.description && <p className="text-xs text-slate-500">{pkg.description}</p>}
                </td>
                <td className="px-4 py-3 font-semibold text-emerald-700">{formatCurrency(pkg.pricePerHead)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${pkg.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {pkg.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => openEdit(pkg)} className="mr-1 rounded p-2 text-slate-400 hover:bg-slate-100 hover:text-emerald-600">
                    <Pencil size={16} />
                  </button>
                  {pkg.isActive && (
                    <button type="button" onClick={() => handleDelete(pkg.id)} className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600">
                      <Trash2 size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Menu Package' : 'Add Menu Package'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Package Name</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Price per Head (Rs)</label>
            <input type="number" min="1" step="0.01" value={form.pricePerHead} onChange={(e) => setForm({ ...form, pricePerHead: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="rounded text-emerald-600" />
            <span className="text-sm text-slate-700">Active (visible in booking options)</span>
          </label>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Global Pricing Settings">
        <form onSubmit={handleSettingsSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Hall Only Base Price (Rs/head)</label>
            <input type="number" min="1" value={settingsForm.hallOnlyBasePrice} onChange={(e) => setSettingsForm({ ...settingsForm, hallOnlyBasePrice: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">AC Surcharge (Rs/head)</label>
            <input type="number" min="0" value={settingsForm.acSurchargePerHead} onChange={(e) => setSettingsForm({ ...settingsForm, acSurchargePerHead: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setSettingsOpen(false)} className="rounded-lg px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              {submitting ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
