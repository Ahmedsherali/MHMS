import { formatPhoneInput } from '../utils/validators';

export default function PhoneInput({ value, onChange, error, id = 'phone' }) {
  const handleChange = (e) => {
    try {
      onChange(formatPhoneInput(e.target.value));
    } catch (err) {
      console.error('PhoneInput change error:', err);
    }
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        Phone Number
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={handleChange}
        placeholder="1234-45678"
        maxLength={10}
        className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:ring-2 ${
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
            : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-200'
        }`}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      <p className="mt-1 text-xs text-slate-400">Format: XXXX-XXXXX</p>
    </div>
  );
}
