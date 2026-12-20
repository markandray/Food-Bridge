import { useEffect, useRef } from 'react';

export default function ImpactValue({ value, animate }) {
  const ref = useRef(null);
  const formatted = value.toLocaleString('en-IN');
  useEffect(() => {
    if (!animate || !value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const node = ref.current;
    const start = performance.now();
    const format = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
    let frame;
    function tick(time) {
      const t = Math.max(0, (time - start) / 750);
      if (t >= 1) {
        node.textContent = formatted;
        return;
      }
      node.textContent = format.format(Math.floor(value * (1 - (1 - t) ** 3)));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      node.textContent = formatted;
    };
  }, [animate, formatted, value]);
  return <><span className="sr-only">{formatted}</span><span aria-hidden="true" ref={ref}>{formatted}</span></>;
}
