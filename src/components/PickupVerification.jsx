import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Button from './common/Button';
import { issuePickupCode } from '../services/pickups.service';
import { requestError } from '../utils/requestError';

export function PickupCode({ pickup }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function generate() {
    setBusy(true);
    setError('');
    try {
      setCode(await issuePickupCode(pickup.id));
    } catch (cause) {
      setError(requestError(cause, 'Could not issue a code. Check the pickup status and try again.'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4 text-center text-slate-700 dark:text-slate-200">
      <p>Show this code to <strong>{pickup.ngoName}</strong> only when handing over {pickup.foodName}.</p>
      {code && <>
        <QRCodeSVG value={`foodbridge:${pickup.id}:${code}`} size={208} marginSize={4}
          className="mx-auto" aria-label="Pickup QR code" />
        <output aria-label="Handoff code" className="block text-3xl font-bold tracking-[0.25em] tabular-nums">{code}</output>
      </>}
      <p className="text-sm">Valid for 10 minutes. Generating a new code replaces the previous one.</p>
      {error && <p role="alert" className="text-red-500">{error}</p>}
      <Button fullWidth loading={busy} onClick={generate}>{code ? 'Replace code' : 'Generate code'}</Button>
    </div>
  );
}

async function scanImage(file) {
  const { default: decode } = await import('jsqr');
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    return decode(pixels.data, pixels.width, pixels.height)?.data;
  } finally {
    image.close();
  }
}

export function VerifyPickup({ pickup, onVerify }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function scan(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    setBusy(true);
    setCode('');
    setError('');
    try {
      const result = await scanImage(file);
      const prefix = `foodbridge:${pickup.id}:`;
      const digits = result?.startsWith(prefix) && result.slice(prefix.length);
      if (!digits || !/^[0-9]{6}$/.test(digits)) {
        setError('No matching QR code found. Try a clearer photo or type the code.');
      } else setCode(digits);
    } catch {
      setError('Could not read the image. Enter the six digits instead.');
    } finally {
      setBusy(false);
    }
  }
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onVerify(code);
    } catch (cause) {
      setError(cause.code === 'permission-denied'
        ? 'Code invalid or expired. Ask the restaurant for a new code.'
        : requestError(cause, 'Could not verify the pickup. Try again.'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4 text-slate-700 dark:text-slate-200">
      <p>After collecting <strong>{pickup.foodName}</strong> from {pickup.restaurantName}, enter their code or take a photo of their QR code.</p>
      <label className="block cursor-pointer rounded-xl border border-emerald-500 p-3 text-center text-emerald-600 focus-within:ring-2">
        Scan QR photo
        <input type="file" className="sr-only" accept="image/*" capture="environment" disabled={busy} onChange={scan} />
      </label>
      <label className="block">Six-digit code
        <input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
          className="mt-2 w-full rounded-xl border p-3 text-center text-2xl tracking-widest dark:bg-slate-800"
          value={code} disabled={busy} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
      </label>
      {error && <p role="alert" className="text-red-500">{error}</p>}
      <Button type="submit" loading={busy} disabled={code.length !== 6} fullWidth>Confirm collection</Button>
    </form>
  );
}
