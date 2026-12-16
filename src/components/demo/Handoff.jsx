import { useState } from 'react';
import Button from '../common/Button';

const field = 'min-w-0 flex-1 rounded-lg border border-slate-300 bg-white dark:bg-slate-800 dark:border-slate-600 p-2';

export default function Handoff({ item, role, now, update }) {
  const [error, setError] = useState('');
  const active = item.validUntil > now;

  function generate() {
    const code = String(100000 + Math.floor(Math.random() * 900000));
    update({ code, validUntil: Date.now() + 600000 });
  }

  function confirm(event) {
    event.preventDefault();
    if (Date.now() >= item.validUntil) {
      setError('Code expired. Switch to Restaurant to generate another.');
    } else if (event.currentTarget.elements.code.value !== item.code) {
      setError('Incorrect code. Check the Restaurant view and try again.');
    } else {
      update({ status: 'Collected' });
    }
  }

  function send(event) {
    event.preventDefault();
    const text = event.currentTarget.elements.message.value.trim();
    if (!text) return;
    update({ messages: [...item.messages, { role, text }] });
    event.currentTarget.reset();
  }

  return (
    <div className="space-y-3">
      <h4 className="font-semibold">Pickup chat</h4>
      <div role="log" className="space-y-1 break-words">
        {item.messages.length === 0 && <p>Send a sample message and switch roles to reply.</p>}
        {item.messages.map((message, i) => (
          <p key={i}><strong>{message.role}</strong> · {message.text}</p>
        ))}
      </div>
      <form className="flex gap-2" onSubmit={send}>
        <input className={field} aria-label="Message" placeholder="Meet at the side gate?" name="message" maxLength={160} required />
        <Button type="submit" variant="secondary">Send</Button>
      </form>
      <h4 className="font-semibold">Verify pickup</h4>
      {role === 'Restaurant' ? (
        active ? (
          <div>
            <output aria-label="Pickup code" className="font-mono text-xl tracking-widest">{item.code}</output>
            <p>Enter this code as the NGO within 10 minutes.</p>
          </div>
        ) : <Button onClick={generate}>Generate pickup code</Button>
      ) : active ? (
        <form className="space-y-2" onSubmit={confirm}>
          <input className={field + ' w-full'} aria-label="Pickup code" placeholder="Six-digit code" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required />
          {error && <p role="alert">{error}</p>}
          <Button type="submit">Confirm collection</Button>
        </form>
      ) : <p>Switch to Restaurant to generate a new pickup code.</p>}
    </div>
  );
}
