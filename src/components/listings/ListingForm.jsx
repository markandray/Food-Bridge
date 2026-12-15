import { requestError } from '../../utils/requestError';
import { useState } from 'react';
import { Upload, MapPin } from 'lucide-react';
import { validateListingForm, isFormValid } from '../../utils/validators';
import { CITIES, FOOD_UNITS, FOOD_TAGS, LISTING_LIMITS } from '../../utils/constants';
import { geocodeAddress } from '../../services/geocoding.service';
import { toDatetimeLocalString } from '../../utils/dateHelpers';
import Button from '../common/Button';
import Input from '../common/Input';

// pickupAddress added — empty string is the correct default (not null)
// so the controlled input never goes uncontrolled
const EMPTY_FORM = {
  foodName: '', quantity: '', unit: '', description: '',
  expiryTime: '', pickupWindowStart: '', pickupWindowEnd: '',
  city: '', pickupAddress: '',
  tags: [],
};

const ListingForm = ({
  initialValues = null,
  onSubmit,
  onCancel,
  submitLabel = 'Post Listing',
  defaultCity = '',
}) => {
  const [formData, setFormData] = useState(
    initialValues
      ? {
          ...EMPTY_FORM, ...initialValues,
          expiryTime:        toDatetimeLocalString(initialValues?.expiryTime),
          pickupWindowStart: toDatetimeLocalString(initialValues?.pickupWindowStart),
          pickupWindowEnd:   toDatetimeLocalString(initialValues?.pickupWindowEnd),
          // pickupAddress spreads in from initialValues via ...initialValues above.
          // No special conversion needed — it's already a plain string.
        }
      : { ...EMPTY_FORM, city: defaultCity }
  );

  const [errors, setErrors]                 = useState({});
  const [submitting, setSubmitting]         = useState(false);
  const [submitError, setSubmitError]       = useState('');
  // Feature N: geocoding state
  // geocodeWarning is shown when geocoding fails but form submission proceeds.
  // This is non-blocking — listing creation succeeds without coordinates.
  const [geocodeWarning, setGeocodeWarning] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (submitError)  setSubmitError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateListingForm(formData);
    if (!isFormValid(validationErrors)) {
      setErrors(validationErrors);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    setGeocodeWarning('');

    // Feature N: geocode the pickup address before submitting.
    // This runs every time the form is submitted so edits to the address
    // always refresh the stored coordinates.
    // geocodeAddress never throws — it returns null on failure.
    // Listing creation proceeds regardless of geocoding outcome.
    let location = null;
    if (formData.pickupAddress?.trim() || formData.city?.trim()) {
      location = await geocodeAddress(formData.pickupAddress, formData.city);
      if (!location) {
        // Non-blocking warning — the restaurant sees it but the form still submits
        setGeocodeWarning(
          'Could not determine exact coordinates for this address. ' +
          'Distance sorting will not be available for this listing, but it will still be posted.'
        );
      }
    }

    try {
      await onSubmit({ ...formData, location });
      setFormData({ ...EMPTY_FORM, city: defaultCity });
      setGeocodeWarning('');
    } catch (error) {
      setSubmitError(requestError(error, 'Could not save the listing. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const selectBase = `w-full px-3 py-2.5 rounded-lg border text-sm transition-colors
    focus:outline-none focus:ring-2 focus:ring-offset-0 appearance-none cursor-pointer
    bg-white dark:bg-slate-700
    text-slate-900 dark:text-slate-100`;

  const selectBorder = (hasError) => hasError
    ? 'border-red-400 focus:ring-red-500'
    : 'border-slate-300 dark:border-slate-600 focus:border-emerald-500 focus:ring-emerald-500';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">

      {submitError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-700 dark:text-red-300">
          {submitError}
        </div>
      )}

      {/* Feature N: non-blocking geocoding warning.
          Shown when coordinates could not be resolved for the address.
          The listing still posts — distance sorting simply won't work for it. */}
      {geocodeWarning && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-700 dark:text-amber-300">
          ⚠ {geocodeWarning}
        </div>
      )}

      {/* Food Details — unchanged */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-5">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">Food Details</h3>

        <Input
          label="Food Name" name="foodName" value={formData.foodName} onChange={handleChange}
          placeholder="e.g. Dal Makhani, Vegetable Biryani" error={errors.foodName} required
          hint={`${formData.foodName.length}/${LISTING_LIMITS.FOOD_NAME_MAX} characters`}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Quantity" name="quantity" type="number" value={formData.quantity} onChange={handleChange}
            placeholder="e.g. 10" error={errors.quantity} required
            min={LISTING_LIMITS.QUANTITY_MIN} max={LISTING_LIMITS.QUANTITY_MAX} step="0.1"
          />
          <div className="flex flex-col gap-1">
            <label htmlFor="unit" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Unit <span className="text-red-500">*</span>
            </label>
            <select id="unit" name="unit" value={formData.unit} onChange={handleChange}
              className={`${selectBase} ${selectBorder(errors.unit)}`}>
              <option value="">Select unit</option>
              {FOOD_UNITS.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            {errors.unit && <p className="text-xs text-red-600 dark:text-red-400">⚠ {errors.unit}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="description" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Description <span className="text-slate-400 dark:text-slate-500 font-normal">(optional)</span>
          </label>
          <textarea
            id="description" name="description" value={formData.description} onChange={handleChange}
            rows={3} maxLength={LISTING_LIMITS.DESCRIPTION_MAX}
            placeholder="Any details about the food — allergens, cuisine type, packaging..."
            className={`w-full px-3 py-2.5 rounded-lg border text-sm resize-none
              focus:outline-none focus:ring-2 focus:ring-offset-0
              bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100
              placeholder:text-slate-400 dark:placeholder:text-slate-500
              ${errors.description
                ? 'border-red-400 focus:ring-red-500'
                : 'border-slate-300 dark:border-slate-600 focus:border-emerald-500 focus:ring-emerald-500'
              }`}
          />
          <div className="flex justify-between">
            {errors.description && <p className="text-xs text-red-600 dark:text-red-400">⚠ {errors.description}</p>}
            <p className="text-xs text-slate-400 dark:text-slate-500 ml-auto">
              {formData.description.length}/{LISTING_LIMITS.DESCRIPTION_MAX}
            </p>
          </div>
        </div>
      </div>

      {/* Feature L: Food Category Tags */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
        <div>
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">Category Tags</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Optional — select all that apply
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FOOD_TAGS.map(({ value, label }) => {
            const isSelected = formData.tags.includes(value);
            return (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setFormData((prev) => ({
                    ...prev,
                    tags: isSelected
                      ? prev.tags.filter((t) => t !== value)
                      : [...prev.tags, value],
                  }));
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  isSelected
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white border-emerald-600 dark:border-emerald-500'
                    : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:border-emerald-400 dark:hover:border-emerald-500'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        {formData.tags.length > 0 && (
          <p className="text-xs text-slate-400 dark:text-slate-500">
            {formData.tags.length} tag{formData.tags.length > 1 ? 's' : ''} selected
          </p>
        )}
      </div>

      {/* Time & Location — pickupAddress added at the bottom of this section */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-5">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">Time & Location</h3>

        <Input
          label="Expiry Time" name="expiryTime" type="datetime-local"
          value={formData.expiryTime} onChange={handleChange} error={errors.expiryTime} required
          hint="When will this food expire? NGOs must collect before this time."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Pickup Window Start" name="pickupWindowStart" type="datetime-local"
            value={formData.pickupWindowStart} onChange={handleChange} error={errors.pickupWindowStart} required
          />
          <Input
            label="Pickup Window End" name="pickupWindowEnd" type="datetime-local"
            value={formData.pickupWindowEnd} onChange={handleChange} error={errors.pickupWindowEnd} required
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="city" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            City <span className="text-red-500">*</span>
          </label>
          <select id="city" name="city" value={formData.city} onChange={handleChange}
            className={`${selectBase} ${selectBorder(errors.city)}`}>
            <option value="">Select city</option>
            {CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
          {errors.city && <p className="text-xs text-red-600 dark:text-red-400">⚠ {errors.city}</p>}
        </div>

        {/* NEW — Feature H: Pickup address
            Placed directly below city because they're logically related (both location).
            Uses the MapPin icon to visually connect it to the city row above.
            Shown to restaurants only — NGOs see it on the card after claiming.
            char counter matches Description pattern for consistency. */}
        <div className="flex flex-col gap-1">
          <Input
            label="Pickup Address"
            name="pickupAddress"
            value={formData.pickupAddress}
            onChange={handleChange}
            placeholder="e.g. 12, MG Road, Ground Floor, Near Metro Gate 2"
            error={errors.pickupAddress}
            icon={MapPin}
            required
            hint={`Full street address where NGO should collect · ${formData.pickupAddress.length}/${LISTING_LIMITS.ADDRESS_MAX} chars`}
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
  <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-2">
    Photo <span className="text-slate-400 dark:text-slate-500 font-normal text-sm">(temporarily unavailable)</span>
  </h3>

  <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4">
    <p className="text-sm text-amber-700 dark:text-amber-300">
      Photo uploads are temporarily unavailable.
    </p>
  </div>
</div>

      {/* Form actions — unchanged */}
      <div className="flex gap-3">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>Cancel</Button>
        )}
        <Button type="submit" variant="primary" fullWidth loading={submitting} icon={Upload}>
          {submitting ? 'Posting...' : submitLabel}
        </Button>
      </div>
    </form>
  );
};

export default ListingForm;
