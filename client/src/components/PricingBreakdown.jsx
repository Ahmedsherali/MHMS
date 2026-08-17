import { formatCurrency } from '../utils/formatters';

export default function PricingBreakdown({ totals, guestCount }) {
  if (!guestCount || guestCount <= 0) {
    return (
      <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
        Enter guest count to see pricing breakdown
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
      <h4 className="text-sm font-semibold text-slate-700">Billing Breakdown</h4>
      <div className="flex justify-between text-sm">
        <span className="text-slate-600">Rate per head (incl. AC)</span>
        <span className="font-medium">{formatCurrency(totals.ratePerHead)}</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-slate-600">Guests × Rate</span>
        <span className="font-medium">{guestCount} × {formatCurrency(totals.ratePerHead)}</span>
      </div>
      <div className="border-t border-slate-200 pt-2 flex justify-between text-sm">
        <span className="font-medium text-slate-700">Estimated Total</span>
        <span className="font-semibold">{formatCurrency(totals.estimatedTotal)}</span>
      </div>
      {totals.discountAmount > 0 && (
        <div className="flex justify-between text-sm text-red-600">
          <span>Discount Given</span>
          <span>- {formatCurrency(totals.discountAmount)}</span>
        </div>
      )}
      <div className="border-t border-slate-200 pt-2 flex justify-between">
        <span className="font-semibold text-emerald-700">Discounted Total Amount</span>
        <span className="text-lg font-bold text-emerald-700">{formatCurrency(totals.finalTotal)}</span>
      </div>
    </div>
  );
}
