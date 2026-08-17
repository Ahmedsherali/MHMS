import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Receipt, Users, UtensilsCrossed, ChefHat } from 'lucide-react';
import api from '../api/client';
import { formatCurrency, getMonthKey } from '../utils/formatters';

const quickLinks = [
  { to: '/bookings', label: 'Hall Booking', icon: CalendarDays, color: 'bg-emerald-100 text-emerald-700' },
  { to: '/menu', label: 'Menu Pricing', icon: ChefHat, color: 'bg-orange-100 text-orange-700' },
  { to: '/catering', label: 'Catering Orders', icon: UtensilsCrossed, color: 'bg-blue-100 text-blue-700' },
  { to: '/expenses', label: 'Expenses', icon: Receipt, color: 'bg-purple-100 text-purple-700' },
  { to: '/team', label: 'Team Management', icon: Users, color: 'bg-rose-100 text-rose-700' },
];

export default function Dashboard() {
  const [stats, setStats] = useState({ bookings: 0, expenses: 0, employees: 0, catering: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const now = new Date();
        const month = getMonthKey(now.getFullYear(), now.getMonth());
        const today = now.toISOString().slice(0, 10);

        const [bookingsRes, expensesRes, employeesRes, cateringRes] = await Promise.all([
          api.get('/bookings'),
          api.get(`/expenses/summary?period=month&month=${month}`),
          api.get('/employees?active=true'),
          api.get('/catering-orders'),
        ]);

        const todayBookings = (bookingsRes.data || []).filter((b) => {
          const d = new Date(b.date);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          return key === today;
        });

        setStats({
          bookings: todayBookings.length,
          expenses: expensesRes.data?.total || 0,
          employees: (employeesRes.data || []).length,
          catering: (cateringRes.data || []).length,
        });
      } catch (error) {
        console.error('Dashboard fetchStats error:', error);
      }
    };

    fetchStats();
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-slate-500">Welcome to Marriage Hall Management System</p>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Today's Bookings</p>
          <p className="text-3xl font-bold text-emerald-700">{stats.bookings}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Monthly Expenses</p>
          <p className="text-3xl font-bold text-red-600">{formatCurrency(stats.expenses)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active Workers</p>
          <p className="text-3xl font-bold text-slate-900">{stats.employees}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Catering Orders</p>
          <p className="text-3xl font-bold text-blue-700">{stats.catering}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {quickLinks.map(({ to, label, icon: Icon, color }) => (
          <Link
            key={to}
            to={to}
            className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${color}`}>
              <Icon size={22} />
            </div>
            <div>
              <p className="font-semibold text-slate-900">{label}</p>
              <p className="text-sm text-slate-500">Manage {label.toLowerCase()}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
