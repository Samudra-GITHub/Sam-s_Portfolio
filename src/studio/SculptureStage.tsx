import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { gsap } from '../lib/gsap';
import { matches, MQ } from '../lib/runtime';
import { poseFor, type Place } from './poses';
import type { createSculpture } from './sculpture';

/**
 * The site's one WebGL canvas. It is mounted once, above the routes, and never unmounts: on each route the
 * sculpture travels (~0.9 s) to that route's pose, so moving between pages feels like moving through one room.
 * Three.js arrives in its own chunk after the first paint. Without WebGL, or after a lost context, a still
 * chrome pill stands in the same place; everything else on the page works without either.
 */

const TRAVEL = 900; // ms
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** the home page: large behind the name, then tucked into the top corner under the navigation as the hero scrolls away */
function home(prev: Place, compact: boolean): Place {
  const row = document.querySelector<HTMLElement>('[data-sculpt="hero"]');
  if (!row) return prev; // the page is still arriving: hold where it was
  const r = row.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight;
  // 0 with the name in view, 1 once it has scrolled about half a screen away
  const j = smooth((vh * 0.42 - (r.top + r.height / 2)) / (vh * 0.5));
  // the band reads about 2.85 times as wide as it is tall
  const bigH = Math.min(vh * (compact ? 0.3 : 0.46), (r.width / 2.85) * (compact ? 1.15 : 0.95));
  const smallH = vh * (compact ? 0.05 : 0.075);
  const big = { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  const small = { cx: vw - (smallH * 1.45 + (compact ? 20 : 40)), cy: (compact ? 64 : 76) + smallH / 2 };
  const cx = big.cx + (small.cx - big.cx) * j, cy = big.cy + (small.cy - big.cy) * j, h = bigH + (smallH - bigH) * j;
  // always behind the page: tucked away it must never cover a heading; opaque sections simply hide it
  return { cx: cx / vw, cy: cy / vh, h: h / vh, turn: j, back: true };
}

export default function SculptureStage() {
  const { pathname } = useLocation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useRef<HTMLDivElement>(null);
  const route = useRef(pathname);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    route.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const cv = canvas.current, pill = still.current;
    if (!cv || !pill) return;
    const reduced = matches(MQ.reducedMotion);
    let s: ReturnType<typeof createSculpture> | null = null;
    let gone = false;

    // where it is drawn now, where it is going, and the journey between the two
    let shown: Place = { cx: 0.5, cy: 0.42, h: 0.2, turn: 0, back: false };
    let target: Place = shown;
    let from: Place = shown;
    let key = '';
    let t0 = 0;

    const tick = () => {
      const now = performance.now();
      const compact = matches(MQ.compact);
      const pose = poseFor(route.current, compact);
      if (route.current !== key) {
        // the first page is simply where it starts; every later route is a journey
        t0 = key ? now : -Infinity;
        key = route.current;
        from = shown;
      }
      target = pose.place === 'home' ? home(target, compact) : pose.place;
      const k = reduced ? 1 : ease((now - t0) / TRAVEL);
      const mix = (a: number, b: number) => a + (b - a) * k;
      // the layer changes halfway, while the band is in the air between the two places
      shown = { cx: mix(from.cx, target.cx), cy: mix(from.cy, target.cy), h: mix(from.h, target.h), turn: mix(from.turn, target.turn), back: k < 0.5 ? from.back : target.back };

      const vw = window.innerWidth, vh = window.innerHeight;
      const cx = shown.cx * vw, cy = shown.cy * vh, h = shown.h * vh;
      const z = shown.back ? '-1' : '2';
      cv.style.zIndex = z;
      pill.style.zIndex = z;
      if (s) {
        s.place(cx, cy, h, shown.turn);
        s.setLook(pose.look);
        s.setVisible(cy + h > -40 && cy - h < vh + 40);
        s.tick(now);
      } else {
        // the still: a chrome pill of the band's proportions, in the same place
        const w = h * 2.6;
        pill.style.transform = `translate(${cx - w / 2}px, ${cy - h * 0.36}px)`;
        pill.style.width = `${w}px`;
        pill.style.height = `${h * 0.72}px`;
      }
    };
    gsap.ticker.add(tick);

    let make: (() => void) | null = null;
    const lost = (e: Event) => {
      e.preventDefault();
      s?.dispose();
      s = null;
      cv.style.visibility = 'hidden';
      setFailed(true);
    };
    const restored = () => {
      if (gone || !make) return;
      cv.style.visibility = '';
      make();
      setFailed(false);
    };
    cv.addEventListener('webglcontextlost', lost);
    cv.addEventListener('webglcontextrestored', restored);
    const cleanup = () => {
      gone = true;
      gsap.ticker.remove(tick);
      cv.removeEventListener('webglcontextlost', lost);
      cv.removeEventListener('webglcontextrestored', restored);
      s?.dispose();
    };

    // no WebGL at all: the still straight away, without fetching three.js or letting it log its failure
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) {
      const t = window.setTimeout(() => setFailed(true), 0);
      return () => {
        window.clearTimeout(t);
        cleanup();
      };
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    import('./sculpture')
      .then(({ createSculpture }) => {
        if (gone) return;
        make = () => {
          s = createSculpture(cv, { reduced, compact: matches(MQ.compact) });
        };
        make();
      })
      .catch(() => !gone && setFailed(true));
    return cleanup;
  }, []);

  return (
    <>
      <canvas ref={canvas} className="st-canvas" aria-hidden="true" />
      <div ref={still} className={`st-still${failed ? ' is-on' : ''}`} aria-hidden="true" />
    </>
  );
}
