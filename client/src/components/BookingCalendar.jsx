import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTH_NAMES } from '../utils/constants';
import { toDateKey } from '../utils/formatters';

export default function BookingCalendar({ year, month, summary, selectedDate, onSelectDate, onMonthChange }) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startPad = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  const days = [];
  for (let i = 0; i < startPad; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  const prevMonth = () => {
    try {
      const m = month === 0 ? 11 : month - 1;
      const y = month === 0 ? year - 1 : year;
      onMonthChange(y, m);
    } catch (error) {
      console.error('prevMonth error:', error);
    }
  };

  const nextMonth = () => {
    try {
      const m = month === 11 ? 0 : month + 1;
      const y = month === 11 ? year + 1 : year;
      onMonthChange(y, m);
    } catch (error) {
      console.error('nextMonth error:', error);
    }
  };

  const getDayColor = (day) => {
    if (!day) return '';
    const fullKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const count = summary[fullKey] || 0;
    if (count >= 2) return 'bg-emerald-700 text-white hover:bg-emerald-800';
    if (count === 1) return 'bg-emerald-200 text-emerald-900 hover:bg-emerald-300';
    return 'bg-white text-slate-700 hover:bg-slate-100';
  };

  const isSelected = (day) => {
    if (!day || !selectedDate) return false;
    const d = new Date(year, month, day);
    return toDateKey(d) === selectedDate;
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <button type="button" onClick={prevMonth} className="rounded-lg p-2 hover:bg-slate-100">
          <ChevronLeft size={20} />
        </button>
        <h3 className="text-lg font-semibold text-slate-900">
          {MONTH_NAMES[month]} {year}
        </h3>
        <button type="button" onClick={nextMonth} className="rounded-lg p-2 hover:bg-slate-100">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="mb-3 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded bg-emerald-200" /> 1 booking
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded bg-emerald-700" /> 2 bookings
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="py-2">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day, idx) => (
          <div key={idx} className="aspect-square p-0.5">
            {day ? (
              <button
                type="button"
                onClick={() => onSelectDate(`${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`)}
                className={`flex h-full w-full items-center justify-center rounded-lg text-sm font-medium transition ${getDayColor(day)} ${
                  isSelected(day) ? 'ring-2 ring-emerald-500 ring-offset-1' : ''
                }`}
              >
                {day}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
