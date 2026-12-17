import { useEffect, useRef } from 'react';
import { useFinePointer, matches, MQ } from '../lib/runtime';

/**
 * The studio's cursor: a small graphite point exactly on the pointer, and a ring that trails it and opens around
 * anything you can press. It inverts against what is under it, so it reads on ivory and graphite alike.
 * Mouse and trackpad only; on touch, and wherever you type, the system cursor stays.
 */
export default function StudioCursor() {
  const fine = useFinePointer();
  return fine ? <Cursor /> : null;
}

function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = dot.current!, r = ring.current!;
    const html = document.documentElement;
    const reduced = matches(MQ.reducedMotion);
    let x = -100, y = -100, rx = x, ry = y, raf = 0, last = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      const k = reduced ? 1 : 1 - Math.exp(-dt * 18);
      rx += (x - rx) * k;
      ry += (y - ry) * k;
      d.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX;
      y = e.clientY;
      html.classList.add('has-st-cursor');
      d.dataset.on = r.dataset.on = 'true';
      wake();
    };
    const over = (e: PointerEvent) => {
      const t = e.target as Element | null;
      const typing = t?.closest('input, textarea, select, [contenteditable="true"]');
      const press = !typing && t?.closest('a[href], button, [role="button"], [role="tab"], summary, label, input[type="range"]');
      r.dataset.kind = typing ? 'text' : press ? 'press' : '';
      d.dataset.kind = r.dataset.kind;
    };
    const down = () => (r.dataset.down = 'true');
    const up = () => (r.dataset.down = 'false');
    const leave = () => (d.dataset.on = r.dataset.on = 'false');

    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerover', over, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    html.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerover', over);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      html.removeEventListener('pointerleave', leave);
      html.classList.remove('has-st-cursor');
    };
  }, []);

  return (
    <>
      <div ref={ring} className="st-cursor st-cursor--ring" aria-hidden="true" />
      <div ref={dot} className="st-cursor st-cursor--dot" aria-hidden="true" />
    </>
  );
}
