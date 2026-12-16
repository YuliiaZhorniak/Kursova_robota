import { useLayoutEffect, useRef, useState } from 'react';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Адаптивне відображення фінансової суми: сума та символ валюти завжди в одному рядку,
 * розмір шрифту автоматично зменшується залежно від довжини числа та ширини контейнера.
 * Без обрізання, без троєкрапок, без втрати точності.
 */
export default function Money({
  value,
  currency = 'UAH',
  sign,
  className,
  base = 28,
  min = 12,
  block = true,
}) {
  const text = `${sign || ''}${formatMoney(value, currency)}`;
  const hostRef = useRef(null);
  const probeRef = useRef(null);
  const [size, setSize] = useState(base);

  const compute = () => {
    const host = hostRef.current;
    const probe = probeRef.current;
    if (!host || !probe) return;
    const parent = host.parentElement;
    if (!parent) return;
    const style = window.getComputedStyle(parent);
    const available =
      parent.clientWidth - parseFloat(style.paddingLeft || '0') - parseFloat(style.paddingRight || '0');
    probe.style.fontSize = `${base}px`;
    const natural = probe.scrollWidth;
    if (!isFinite(available) || available <= 0 || natural <= 0) {
      setSize(base);
      return;
    }
    if (natural <= available) {
      setSize(base);
      return;
    }
    const scale = available / natural;
    setSize(Math.max(min, Math.min(base, Math.floor(base * scale))));
  };

  useLayoutEffect(() => {
    compute();
    const parent = hostRef.current?.parentElement;
    if (!parent) return undefined;
    const ro = new window.ResizeObserver(() => compute());
    ro.observe(parent);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, base, min]);

  return (
    <span
      ref={hostRef}
      className={cn(
        'whitespace-nowrap tabular-nums',
        block ? 'block w-full' : 'inline-block max-w-full',
        className,
      )}
      style={{ fontSize: `${size}px`, lineHeight: 1.15 }}
    >
      {text}
      <span
        ref={probeRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 invisible whitespace-nowrap"
        style={{ fontSize: `${base}px` }}
      >
        {text}
      </span>
    </span>
  );
}