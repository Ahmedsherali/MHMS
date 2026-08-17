import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, UserX, Trash2 } from 'lucide-react';
import api from '../api/client';
import PageHeader from '../components/PageHeader';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import PhoneInput from '../components/PhoneInput';
import { EMPLOYEE_TYPES } from '../utils/constants';
import { formatCurrency } from '../utils/formatters';
import { validatePhone } from '../utils/validators';

const emptyForm = { name: '', phone: '', type: 'PERMANENT', monthlyWage: '', dailyRate: '' };

export default function Team() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [phoneError, setPhoneError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState('all');

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      let query = '';
      if (filter === 'permanent') query = '?type=PERMANENT&active=true';
      else if (filter === 'daily') query = '?type=DAILY_WAGER&active=true';
      else if (filter === 'inactive') query = '?active=false';
      else query = '?active=true';

      const res = await api.get(`/employees${query}`);
      setEmployees(res.data || []);
    } catch (err) {
      console.error('fetchEmployees error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setPhoneError('');
    setModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditingId(emp.id);
    setForm({
      name: emp.name,
      phone: emp.phone || '',
      type: emp.type,
      monthlyWage: emp.monthlyWage ? String(emp.monthlyWage) : '',
      dailyRate: emp.dailyRate ? String(emp.dailyRate) : '',
    });
    setPhoneError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setPhoneError('');

    try {
      if (form.phone) {
        const phoneVal = validatePhone(form.phone);
        if (!phoneVal.valid) { setPhoneError(phoneVal.message); return; }
      }

      setSubmitting(true);
      const payload = {
        name: form.name,
        phone: form.phone || null,
        type: form.type,
        monthlyWage: form.type === 'PERMANENT' ? Number(form.monthlyWage) : null,
        dailyRate: form.type === 'DAILY_WAGER' ? Number(form.dailyRate) : null,
      };

      if (editingId) {
        await api.put(`/employees/${editingId}`, payload);
      } else {
        await api.post('/employees', payload);
      }
      setModalOpen(false);
      await fetchEmployees();
    } catch (err) {
      console.error('handleSubmit error:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTerminate = async (id) => {
    if (!window.confirm('Terminate this worker? They will be marked as inactive.')) return;
    try {
      setError('');
      await api.patch(`/employees/${id}/terminate`, {});
      await fetchEmployees();
    } catch (err) {
      console.error('handleTerminate error:', err);
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this employee record?')) return;
    try {
      setError('');
      await api.delete(`/employees/${id}`);
      await fetchEmployees();
    } catch (err) {
      console.error('handleDelete error:', err);
      setError(err.message);
    }
  };

  const filters = [
    { key: 'all', label: 'All Active' },
    { key: 'permanent', label: 'Permanent Workers' },
    { key: 'daily', label: 'Daily Wagers (PPD)' },
    { key: 'inactive', label: 'Terminated' },
  ];

  return (
    <div>
      <PageHeader
        title="Team Management"
        description="Manage permanent workers and daily wagers"
        action={
          <button type="button" onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
            <Plus size={18} /> Add Worker
          </button>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="mb-6 flex flex-wrap gap-2">
        {filters.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              filter === key ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner message="Loading team..." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {employees.length === 0 && (
            <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
              No workers found.
            </div>
          )}
          {employees.map((emp) => (
            <div key={emp.id} className={`rounded-xl border bg-white p-5 shadow-sm ${emp.isActive ? 'border-slate-200' : 'border-red-200 opacity-75'}`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{emp.name}</p>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                    emp.type === 'PERMANENT' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                  }`}>
                    {EMPLOYEE_TYPES[emp.type]}
                  </span>
                  {!emp.isActive && (
                    <span className="ml-1 inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Terminated</span>
                  )}
                </div>
                <div className="flex gap-1">
                  {emp.isActive && (
                    <>
                      <button type="button" onClick={() => openEdit(emp)} className="rounded p-2 text-slate-400 hover:bg-slate-100 hover:text-emerald-600"><Pencil size={16} /></button>
                      <button type="button" onClick={() => handleTerminate(emp.id)} className="rounded p-2 text-slate-400 hover:bg-orange-50 hover:text-orange-600"><UserX size={16} /></button>
                    </>
                  )}
                  <button type="button" onClick={() => handleDelete(emp.id)} className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                </div>
              </div>
              {emp.phone && <p className="mt-2 text-sm text-slate-500">{emp.phone}</p>}
              <p className="mt-2 text-lg font-bold text-emerald-700">
                {emp.type === 'PERMANENT'
                  ? `${formatCurrency(emp.monthlyWage)}/month`
                  : `${formatCurrency(emp.dailyRate)}/day`}
              </p>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Worker' : 'Add Worker'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} error={phoneError} />
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Worker Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm">
              {Object.entries(EMPLOYEE_TYPES).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          {form.type === 'PERMANENT' ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Monthly Wage (Rs)</label>
              <input type="number" min="1" value={form.monthlyWage} onChange={(e) => setForm({ ...form, monthlyWage: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Daily Rate (Rs)</label>
              <input type="number" min="1" value={form.dailyRate} onChange={(e) => setForm({ ...form, dailyRate: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
            </div>
          )}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
