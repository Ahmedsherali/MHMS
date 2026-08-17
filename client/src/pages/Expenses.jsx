import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../api/client';
import PageHeader from '../components/PageHeader';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import { EXPENSE_CATEGORIES } from '../utils/constants';
import { formatCurrency, formatDate, getMonthKey } from '../utils/formatters';

const emptyForm = { date: '', category: 'ELECTRICITY', amount: '', description: '' };

export default function Expenses() {
  const now = new Date();
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ total: 0, count: 0, byCategory: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [view, setView] = useState('month');
  const [filterDate, setFilterDate] = useState(now.toISOString().slice(0, 10));
  const [filterMonth, setFilterMonth] = useState(getMonthKey(now.getFullYear(), now.getMonth()));

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      let query = '';
      let summaryQuery = '';

      if (view === 'day') {
        query = `?date=${filterDate}`;
        summaryQuery = `?period=day&date=${filterDate}`;
      } else if (view === 'month') {
        query = `?month=${filterMonth}`;
        summaryQuery = `?period=month&month=${filterMonth}`;
      } else {
        summaryQuery = '?period=total';
      }

      const [expRes, sumRes] = await Promise.all([
        view === 'total' ? api.get('/expenses') : api.get(`/expenses${query}`),
        api.get(`/expenses/summary${summaryQuery}`),
      ]);
      setExpenses(expRes.data || []);
      setSummary(sumRes.data || { total: 0, count: 0, byCategory: {} });
    } catch (err) {
      console.error('fetchExpenses error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [view, filterDate, filterMonth]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const openCreate = () => {
    setForm({ ...emptyForm, date: filterDate || new Date().toISOString().slice(0, 10) });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      await api.post('/expenses', {
        date: form.date,
        category: form.category,
        amount: Number(form.amount),
        description: form.description || null,
      });
      setModalOpen(false);
      await fetchExpenses();
    } catch (err) {
      console.error('handleSubmit error:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense entry?')) return;
    try {
      setError('');
      await api.delete(`/expenses/${id}`);
      await fetchExpenses();
    } catch (err) {
      console.error('handleDelete error:', err);
      setError(err.message);
    }
  };

  const tabs = [
    { key: 'day', label: 'Daily' },
    { key: 'month', label: 'Monthly' },
    { key: 'total', label: 'Total Cumulative' },
  ];

  return (
    <div>
      <PageHeader
        title="Expenses Tracking"
        description="Track electricity, gas, water, wear & tear, and wages"
        action={
          <button type="button" onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
            <Plus size={18} /> Add Expense
          </button>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setView(key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              view === key ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {view === 'day' && (
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium text-slate-700">Select Date</label>
          <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
      )}

      {view === 'month' && (
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium text-slate-700">Select Month</label>
          <input type="month" value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Total Expenses</p>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(summary.total)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Entries</p>
          <p className="text-2xl font-bold text-slate-900">{summary.count}</p>
        </div>
        {Object.entries(summary.byCategory || {}).slice(0, 2).map(([cat, amt]) => (
          <div key={cat} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{EXPENSE_CATEGORIES[cat] || cat}</p>
            <p className="text-xl font-bold text-slate-900">{formatCurrency(amt)}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner message="Loading expenses..." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Date</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Category</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Description</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Amount</th>
                <th className="px-4 py-3 text-right font-semibold text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No expenses found.</td></tr>
              )}
              {expenses.map((exp) => (
                <tr key={exp.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">{formatDate(exp.date)}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {EXPENSE_CATEGORIES[exp.category] || exp.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{exp.description || '—'}</td>
                  <td className="px-4 py-3 font-semibold text-red-600">{formatCurrency(exp.amount)}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleDelete(exp.id)} className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Expense">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm">
              {Object.entries(EXPENSE_CATEGORIES).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Amount (Rs)</label>
            <input type="number" min="1" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              {submitting ? 'Saving...' : 'Add Expense'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
