import { useId } from 'react';
import { FOOD_UNITS, LISTING_LIMITS } from '../../utils/constants';
import { validateQuantity } from '../../utils/validators';
import Input from './Input';

export default function QuantityFields({ quantity, unit, onChange, errors = {} }) {
  const id = useId();
  const count = unit === 'boxes' || unit === 'packets';
  const error = quantity === '' ? errors.quantity : validateQuantity(quantity, unit);
  const hint = count ? 'Enter a whole number, such as 12.' : unit === 'kg'
    ? 'Decimals are allowed, such as 1.5 kg.' : 'Choose a unit to see quantity guidance.';
  return (
    <div className="grid grid-cols-2 items-start gap-3">
      <Input id={id + '-quantity'} label="Quantity" name="quantity" type="number"
        value={quantity} onChange={onChange} required placeholder={count ? '12' : '1.5'}
        min={count ? 1 : LISTING_LIMITS.QUANTITY_MIN} max={LISTING_LIMITS.QUANTITY_MAX}
        step={count ? 1 : 'any'} inputMode={count ? 'numeric' : 'decimal'}
        error={error} hint={hint} />
      <div className="flex min-w-0 flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Unit <span className="text-red-500">*</span>
        </label>
        <select id={id} name="unit" required value={unit} onChange={onChange}
          aria-invalid={Boolean(errors.unit)} aria-describedby={errors.unit ? id + '-error' : undefined}
          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2.5 text-sm text-slate-900 aria-invalid:border-red-500 dark:bg-slate-800 dark:text-white">
          {!unit && <option value="">Select unit</option>}
          {FOOD_UNITS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        {errors.unit && <p id={id + '-error'} role="alert" className="text-xs text-red-600">{errors.unit}</p>}
      </div>
    </div>
  );
}
