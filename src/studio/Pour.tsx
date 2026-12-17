import { useEffect, useRef, useState, type PointerEvent as PEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { matches, MQ } from '../lib/runtime';
import './pour.css';

const POURED = 'cr-poured'; // localStorage: this browser has poured once, so later visits pour by themselves
const SESSION = 'cr-pour-seen'; // sessionStorage: never twice in one visit
const HOLD = 1.7; // seconds of holding to fill the room
const AUTO = 1.05; // seconds for the pour that runs by itself
const DRAIN = 0.9; // seconds for a full room to pool back when let go
const SETTLE = 900; // ms for the flood to gather into the sculpture

const store = (s: Storage | undefined, k: string) => {
  try {
    return s?.getItem(k) === '1';
  } catch {
    return false;
  }
};
const keep = (s: Storage | undefined, k: string) => {
  try {
    s?.setItem(k, '1');
  } catch {
    /* storage blocked: it plays again next time */
  }
};
const touch = () => matches('(hover: none) and (pointer: coarse)');

type Phase = 'off' | 'wait' | 'auto' | 'settle';

/**
 * The pour (first visit to the home page). A still bone room with a small ink pool. Hold the pointer, Space or
 * Enter and chrome rises out of the pool until it floods the room, then gathers into the sculpture in the hero.
 * Let go early and it pools back. Skip is always there. On touch one tap pours it; after the first visit it pours
 * by itself; with reduced motion there is no pour at all. The page underneath is already rendered and inert.
 */
export default function Pour() {
  const { pathname } = useLocation();
  const [phase, setPhase] = useState<Phase>(() => {
    if (pathname !== '/' || matches(MQ.reducedMotion) || store(globalThis.sessionStorage, SESSION)) return 'off';
    return store(globalThis.localStorage, POURED) ? 'auto' : 'wait';
  });
  const root = useRef<HTMLDivElement>(null);
  const flood = useRef<HTMLDivElement>(null);
  const holding = useRef(false);
  const auto = useRef(phase === 'auto');
  const [label, setLabel] = useState(() => (touch() ? 'Tap to pour.' : 'Hold to pour.'));

  const finish = () => {
    keep(globalThis.localStorage, POURED);
    keep(globalThis.sessionStorage, SESSION);
    setPhase('off');
  };

  // the site under the pour takes no focus and no clicks
  useEffect(() => {
    const site = document.getElementById('site');
    if (phase === 'off' || !site) return;
    site.inert = true;
    // the sculpture stays hidden under the bone until the flood gathers into it
    if (phase !== 'settle') document.documentElement.classList.add('is-pouring');
    return () => {
      site.inert = false;
      document.documentElement.classList.remove('is-pouring');
    };
  }, [phase]);

  // the pour itself: one value, 0 (the ink pool) to 1 (the room is full of chrome)
  useEffect(() => {
    if (phase !== 'wait' && phase !== 'auto') return;
    const el = flood.current;
    if (!el) return;
    keep(globalThis.sessionStorage, SESSION); // leaving mid-pour still counts as having seen it
    let p = 0;
    let last = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); // capped, so a stalled frame never jumps the pour
      last = now;
      if (auto.current) p += dt / AUTO;
      else p += holding.current ? dt / HOLD : -dt / DRAIN;
      p = Math.max(0, Math.min(1, p));
      draw(el, p, now);
      root.current?.style.setProperty('--fill', p.toFixed(3));
      if (p >= 1) return setPhase('settle');
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  // gather the flood into the sculpture's place in the hero, then lift away
  useEffect(() => {
    if (phase !== 'settle') return;
    const el = flood.current, box = root.current;
    if (!el || !box) return;
    const to = document.querySelector('[data-sculpt="hero"]')?.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const R = cover(vw / 2, vh * 0.56);
    const from = { x: vw / 2, y: vh * 0.56, r: R };
    const end = to ? { x: Math.min(vw * 0.86, to.left + to.width / 2), y: to.top + to.height / 2, r: to.height * 0.42 } : { x: vw / 2, y: vh / 2, r: 0 };
    box.classList.add('is-settling');
    const t0 = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const k = Math.min(1, (now - t0) / SETTLE);
      const e = 1 - Math.pow(1 - k, 3);
      const x = from.x + (end.x - from.x) * e, y = from.y + (end.y - from.y) * e, r = from.r + (end.r - from.r) * e;
      el.style.transform = `translate(${x - from.x}px, ${y - from.y}px) scale(${r / R}, ${(r / R) * (1 - 0.35 * e)})`;
      el.style.opacity = String(1 - Math.max(0, (k - 0.35) / 0.65));
      if (k < 1) raf = requestAnimationFrame(frame);
      else finish();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  // Space and Enter pour anywhere on the page, like holding the pointer
  useEffect(() => {
    if (phase !== 'wait') return;
    const down = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (e.target instanceof Element && e.target.closest('.cr-pour__skip')) return; // Enter on Skip skips
      e.preventDefault();
      holding.current = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') holding.current = false;
    };
    const blur = () => (holding.current = false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [phase]);

  // focus starts on the pour, so the keyboard is already in the right place
  useEffect(() => {
    if (phase === 'wait') root.current?.querySelector<HTMLButtonElement>('.cr-pour__hold')?.focus({ preventScroll: true });
  }, [phase]);

  if (phase === 'off') return null;

  const press = (e: PEvent) => {
    if (phase !== 'wait') return;
    if (e.pointerType === 'touch' || touch()) {
      // touch: one tap is enough
      auto.current = true;
      setLabel('Pouring.');
      return;
    }
    if (e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    holding.current = true;
  };
  const release = () => {
    holding.current = false;
  };

  return (
    <div ref={root} className={`cr-pour${phase === 'auto' ? ' is-auto' : ''}`} role="dialog" aria-modal="true" aria-labelledby="cr-pour-title">
      <p className="cr-pour__who" aria-hidden="true">
        Samudra Kar <span>Sam&rsquo;s Studio</span>
      </p>
      <button
        type="button"
        className="cr-pour__hold"
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => e.preventDefault()}
        aria-describedby="cr-pour-hint"
      >
        <span className="cr-pour__pool" aria-hidden="true" />
        <span id="cr-pour-title" className="cr-pour__title">
          {phase === 'auto' ? 'Pouring.' : label}
        </span>
        <span id="cr-pour-hint" className="cr-pour__hint">
          <span>
            <span className="cr-pour__n">00</span> / {touch() ? 'One tap fills the room' : 'Press and hold, or hold Space'}
          </span>
          <span className="cr-pour__bar" aria-hidden="true" />
        </span>
      </button>
      <div ref={flood} className="cr-pour__flood" aria-hidden="true" />
      <button type="button" className="cr-pour__skip" onClick={finish}>
        Skip <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

/** the farthest corner from (x, y): the radius that covers the whole room */
function cover(x: number, y: number) {
  const vw = window.innerWidth, vh = window.innerHeight;
  return Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + 24;
}

/**
 * Chrome rises out of the pool: a flat ellipse that grows, rounds out and wobbles like something liquid.
 * The plate is drawn once at full-room size and only ever scaled down (transform only, and never blurry),
 * so its reflection, sky, horizon and floor, reads as chrome at every size.
 */
function draw(el: HTMLElement, p: number, now: number) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const x = vw / 2, y = vh * 0.56;
  const R = cover(x, y);
  if (el.dataset.r !== String(R)) {
    el.dataset.r = String(R);
    Object.assign(el.style, { width: `${R * 2}px`, height: `${R * 2}px`, left: `${x - R}px`, top: `${y - R}px` });
  }
  const pool = Math.min(64, vw * 0.12);
  const r = p <= 0 ? 0 : pool * 0.55 + (R - pool * 0.55) * Math.pow(p, 1.7);
  const wob = 1 + 0.025 * Math.sin(now / 140) * (1 - p);
  const flat = 0.3 + 0.7 * Math.min(1, p * 1.6);
  el.style.transform = `scale(${(r * wob) / R}, ${(r * flat * (2 - wob)) / R})`;
  el.style.setProperty('--sheen', `${(p * 30).toFixed(1)}%`);
}
