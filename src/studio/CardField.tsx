import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { paged, projects as all, type Project } from '../data/projects';
import { real } from '../lib/content';
import { gsap } from '../lib/gsap';
import { matches, MQ } from '../lib/runtime';
import { cover } from './media';
import { GROUPS } from './groups';
import { Notes, type NoteSpec } from './Annotation';
import './cards.css';

/**
 * The work as a field of small cards dealt on a table, seen at a slight angle. The pointer is the camera: the table
 * turns toward it, nearby cards turn to face it, the card under it lifts and straightens while its neighbours part,
 * and its notes draw in. A click flips the card up to the middle of the screen and opens the case study.
 * Everything is CSS 3D driven by one damped frame loop, which sleeps when the field is off screen or the tab is hidden.
 * Phones and reduced motion get a plain grid of the same cards (phones still lean the grid when dragged).
 */

const hasPage = (p: Project) => paged.some((q) => q.slug === p.slug);
const PERSP = 1400;

/** a small fixed random, so the deal is the same on every visit */
function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const firstLine = (s: string) => {
  const one = s.split(/(?<=[.!?])\s/)[0];
  return one.length > 72 ? `${one.slice(0, 70).replace(/\s+\S*$/, '')}…` : one;
};

function notesFor(p: Project): NoteSpec[] {
  return [
    { label: `${p.category} · ${p.year}`, x: 100, y: 10, to: 'right', reach: 26 },
    { label: real(p.live) ? 'Live' : 'Not deployed', x: 100, y: 34, to: 'right', reach: 26 },
    { label: firstLine(p.description), x: 50, y: 100, to: 'down', reach: 22 },
  ];
}

interface Spot {
  x: number;
  y: number;
  z: number;
  rz: number;
  out: boolean;
  at: number; // when this card starts moving to its new spot (the shuffle's stagger)
}
interface Live {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  s: number;
}

const CAP = 34; // the caption under each card, in px

/** the largest card that lets n cards sit in the stage without touching, and the columns that give it */
function fit(n: number, w: number, h: number, max: number) {
  let best = { cols: 1, cw: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cw = Math.min(max, (w * 0.9) / cols / 1.16, ((h * 0.92) / rows - CAP) / (4 / 3) / 1.1);
    if (cw > best.cw) best = { cols, cw };
  }
  return best;
}

/** where every card lies: the chosen ones in a staggered cluster at the front, the rest dropped back and spread wide */
function deal(list: Project[], on: Set<string>, w: number, h: number, cols0: number, cw: number, now: number): Spot[] {
  const ch = cw * (4 / 3) + CAP;
  const front = list.filter((p) => on.has(p.slug)), back = list.filter((p) => !on.has(p.slug));
  const spots = new Map<string, Spot>();
  const lay = (group: Project[], wide: number, z0: number, z1: number, out: boolean) => {
    const n = group.length;
    if (!n) return;
    const cols = out ? Math.min(n, cols0) : fit(n, w, h, Infinity).cols;
    const rows = Math.ceil(n / cols);
    const gx = Math.min(cw * 1.5, (w * 0.92) / cols) * wide, gy = Math.min(ch * 1.14, (h * 0.94) / rows) * wide;
    group.forEach((p, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
      const seed = all.indexOf(p) + 1;
      spots.set(p.slug, {
        x: (c - (inRow - 1) / 2) * gx + (r % 2 ? gx * 0.12 : -gx * 0.06) + (rand(seed) - 0.5) * gx * 0.12,
        y: (r - (rows - 1) / 2) * gy + (rand(seed + 9) - 0.5) * gy * 0.08,
        z: z0 + rand(seed + 3) * (z1 - z0),
        rz: (rand(seed + 5) - 0.5) * 7,
        out,
        at: now + i * 32,
      });
    });
  };
  lay(front, 1, -220, 70, false);
  lay(back, 1.45, -620, -460, true);
  return list.map((p) => spots.get(p.slug)!);
}

export function CardField({ id, list, menu = false, title, lead, more, page = false }: { id?: string; list: Project[]; menu?: boolean; title: string; lead?: string; more?: boolean; page?: boolean }) {
  const Title = page ? 'h1' : 'h2';
  const navigate = useNavigate();
  const root = useRef<HTMLElement>(null);
  const table = useRef<HTMLUListElement>(null);
  const [filter, setFilter] = useState('all');
  const [flat, setFlat] = useState(() => matches(MQ.reducedMotion) || matches(MQ.compact));
  const groups = useMemo(() => GROUPS.filter((g) => list.some((p) => g.slugs.includes(p.slug))), [list]);
  const on = useMemo(() => new Set(filter === 'all' ? list.map((p) => p.slug) : (groups.find((g) => g.key === filter)?.slugs ?? [])), [filter, groups, list]);
  const shown = list.filter((p) => on.has(p.slug)).length;
  // shared with the frame loop without re-rendering
  const state = useRef({ spots: [] as Spot[], live: [] as Live[], hover: -1, px: 0, py: 0, inside: false, cam: { rx: 0, ry: 0 }, drag: 0 });
  const flight = useRef<{ tl: gsap.core.Timeline; ghost: HTMLElement } | null>(null);

  // the plain grid for phones and reduced motion, kept in step with the screen
  useEffect(() => {
    const a = window.matchMedia(MQ.reducedMotion), b = window.matchMedia(MQ.compact);
    const update = () => setFlat(a.matches || b.matches);
    a.addEventListener('change', update);
    b.addEventListener('change', update);
    return () => {
      a.removeEventListener('change', update);
      b.removeEventListener('change', update);
    };
  }, []);

  // deal (and re-deal on a new filter or size)
  useLayoutEffect(() => {
    const el = root.current, ul = table.current;
    if (!el || !ul || flat) return;
    const place = () => {
      const r = ul.getBoundingClientRect();
      // the card size is set by everything that could be in front, so it holds still while the filter changes
      const { cols, cw } = fit(list.length, r.width, r.height, list.length <= 6 ? 240 : 190);
      el.style.setProperty('--cw', `${cw}px`);
      const s = state.current;
      s.spots = deal(list, on, r.width, r.height, cols, cw, performance.now());
      if (s.live.length !== list.length) s.live = s.spots.map((p) => ({ x: p.x, y: p.y + 60, z: p.z - 300, rx: 0, ry: 0, rz: p.rz, s: 1 }));
      ul.querySelectorAll<HTMLElement>(':scope > li').forEach((li, i) => {
        const sp = s.spots[i];
        li.classList.toggle('is-out', sp.out);
        // farther cards are softer; set on a deal, never per frame
        li.style.setProperty('--blur', `${Math.max(0, -sp.z / 170).toFixed(2)}px`);
      });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(ul);
    return () => ro.disconnect();
  }, [list, on, flat]);

  // the frame loop: one damped value per card, plus the camera
  useEffect(() => {
    const el = root.current, ul = table.current;
    if (!el || !ul || flat) return;
    const lis = [...ul.querySelectorAll<HTMLElement>(':scope > li')];
    const s = state.current;
    let raf = 0, last = performance.now(), visible = false;
    const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = ul.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // the camera orbits a few degrees toward the pointer
      s.cam.ry = damp(s.cam.ry, s.inside ? s.px * 7 : 0, 3, dt);
      s.cam.rx = damp(s.cam.rx, s.inside ? -s.py * 5 : 0, 3, dt);
      ul.style.transform = `rotateX(${14 + s.cam.rx}deg) rotateY(${s.cam.ry}deg)`;
      const mx = cx + s.px * (r.width / 2), my = cy + s.py * (r.height / 2);
      const hov = s.hover >= 0 ? s.spots[s.hover] : null;
      lis.forEach((li, i) => {
        const sp = s.spots[i], v = s.live[i];
        if (!sp || !v) return;
        const go = now >= sp.at;
        let tx = go ? sp.x : v.x, ty = go ? sp.y : v.y, tz = go ? sp.z : v.z;
        let trx = 0, tryy = 0, ts = 1, trz = go ? sp.rz : v.rz;
        if (i === s.hover) {
          tz += 170;
          ts = 1.08;
          trz = 0;
        } else {
          if (hov && !sp.out) {
            // neighbours part away from the lifted card
            const dx = sp.x - hov.x, dy = sp.y - hov.y, d = Math.hypot(dx, dy) || 1;
            const push = Math.max(0, 1 - d / 340) * 46;
            tx += (dx / d) * push;
            ty += (dy / d) * push;
          }
          if (s.inside && !sp.out) {
            // close to the pointer, a card turns to face it
            const k = PERSP / (PERSP - v.z);
            const sx = cx + v.x * k, sy = cy + v.y * k;
            const dx = mx - sx, dy = my - sy;
            const pull = Math.max(0, 1 - Math.hypot(dx, dy) / 340);
            tryy = Math.max(-1, Math.min(1, dx / 170)) * 18 * pull;
            trx = -Math.max(-1, Math.min(1, dy / 170)) * 18 * pull;
            li.style.setProperty('--sx', `${50 - (tryy / 18) * 60}%`);
            li.style.setProperty('--sy', `${50 + (trx / 18) * 60}%`);
            li.style.setProperty('--shine', pull.toFixed(2));
          } else li.style.setProperty('--shine', '0');
        }
        v.x = damp(v.x, tx, 7, dt);
        v.y = damp(v.y, ty, 7, dt);
        v.z = damp(v.z, tz, 7, dt);
        v.rx = damp(v.rx, trx, 9, dt);
        v.ry = damp(v.ry, tryy, 9, dt);
        v.rz = damp(v.rz, trz, 6, dt);
        v.s = damp(v.s, ts, 10, dt);
        li.style.transform = `translate3d(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px, ${v.z.toFixed(1)}px) rotateZ(${v.rz.toFixed(2)}deg) rotateX(${v.rx.toFixed(2)}deg) rotateY(${v.ry.toFixed(2)}deg) scale(${v.s.toFixed(3)})`;
      });
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      run();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', run);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const b = el.getBoundingClientRect();
      s.inside = e.clientY >= b.top && e.clientY <= b.bottom;
      s.px = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1));
      s.py = Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height) * 2 - 1));
    };
    const leave = () => (s.inside = false);
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [flat, list]);

  // phones: a sideways drag leans the grid a little and lets it settle back
  useEffect(() => {
    const ul = table.current;
    if (!ul || !flat || matches(MQ.reducedMotion)) return;
    let x0 = 0;
    const down = (e: PointerEvent) => (x0 = e.clientX);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || !x0) return;
      const d = Math.max(-1, Math.min(1, (e.clientX - x0) / 160));
      ul.style.transition = 'none';
      ul.style.transform = `rotateY(${d * 10}deg) translateX(${d * 14}px)`;
    };
    const up = () => {
      x0 = 0;
      ul.style.transition = '';
      ul.style.transform = '';
    };
    ul.addEventListener('pointerdown', down);
    ul.addEventListener('pointermove', move);
    ul.addEventListener('pointerup', up);
    ul.addEventListener('pointercancel', up);
    return () => {
      ul.removeEventListener('pointerdown', down);
      ul.removeEventListener('pointermove', move);
      ul.removeEventListener('pointerup', up);
      ul.removeEventListener('pointercancel', up);
    };
  }, [flat]);

  // a flight that outlives the field must never land, nor leave its card behind
  useEffect(
    () => () => {
      flight.current?.tl.kill();
      flight.current?.ghost.remove();
    },
    [],
  );

  // a plain click flips the card up to the middle of the screen, then opens the case study
  const open = (p: Project) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || matches(MQ.reducedMotion)) return;
    const face = e.currentTarget.querySelector<HTMLElement>('.cr-card__face');
    if (!face) return;
    e.preventDefault();
    const r = face.getBoundingClientRect();
    const ghost = face.cloneNode(true) as HTMLElement;
    ghost.classList.add('cr-card__ghost');
    Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    document.body.appendChild(ghost);
    face.style.visibility = 'hidden';
    const s = Math.min((innerWidth * 0.62) / r.width, (innerHeight * 0.82) / r.height);
    flight.current?.tl.kill();
    const tl = gsap
      .timeline({
        onComplete: () => {
          navigate(`/work/${p.slug}`);
          gsap.to(ghost, { opacity: 0, duration: 0.35, delay: 0.1, onComplete: () => ghost.remove() });
        },
      })
      .to(ghost, { x: innerWidth / 2 - (r.left + r.width / 2), y: innerHeight / 2 - (r.top + r.height / 2), scale: s, rotateY: 360, rotateX: 0, transformPerspective: 1600, duration: 0.8, ease: 'expo.inOut' });
    flight.current = { tl, ghost };
  };

  const lift = (i: number) => () => (state.current.hover = i);
  const drop = (i: number) => () => state.current.hover === i && (state.current.hover = -1);

  return (
    <section ref={root} id={id} className={`cr-field${flat ? ' is-flat' : ''}`} aria-labelledby="cr-field-title" style={{ '--persp': `${PERSP}px` } as CSSProperties}>
      <header className="cr-field__head">
        <Title id="cr-field-title" className="cr-field__title">{title}</Title>
        {lead && <p className="cr-field__lead">{lead}</p>}
        {menu && (
          <div className="cr-field__menu" role="group" aria-label="Show projects by kind">
            {[{ key: 'all', label: 'All' }, ...groups].map((g) => (
              <button key={g.key} type="button" aria-pressed={filter === g.key} onClick={() => setFilter(g.key)}>
                {g.label}
              </button>
            ))}
          </div>
        )}
        {more && (
          <Link className="cr-field__more" to="/projects">
            See all projects <span aria-hidden="true">→</span>
          </Link>
        )}
        <p className="sr-only" aria-live="polite">{menu && filter !== 'all' ? `${shown} projects in ${groups.find((g) => g.key === filter)?.label}` : ''}</p>
      </header>
      <div className="cr-field__stage">
        <ul ref={table} className="cr-field__table">
          {list.map((p, i) => {
            const pic = cover(p.slug);
            const page = hasPage(p);
            const n = String(all.indexOf(p) + 1).padStart(2, '0');
            const out = !on.has(p.slug);
            const body = (
              <>
                <span className="cr-card__face" style={{ '--card-bg': p.palette.bg, '--card-fg': p.palette.fg } as CSSProperties}>
                  {pic ? (
                    <img src={pic.src} alt="" width={pic.w} height={pic.h} loading="lazy" decoding="async" />
                  ) : (
                    // no screenshot exists: its own line on its own colour, nothing pretending to be its interface
                    <span className="cr-card__line">{p.tagline}</span>
                  )}
                </span>
                <span className="cr-card__cap">
                  <span className="cr-card__n" aria-hidden="true">{n}</span>
                  <span className="cr-card__name">
                    {p.title}
                    {!page && <span aria-hidden="true"> ↗</span>}
                  </span>
                </span>
                {/* the notes as plain text, shown where the hover notes are not (phones, the plain grid) */}
                <span className="cr-card__meta">
                  {p.category} · {p.year} · {real(p.live) ? 'Live' : 'Not deployed'}
                </span>
              </>
            );
            return (
              <li key={p.slug} className={`cr-card cr-annotated${out ? ' is-out' : ''}`} onPointerEnter={lift(i)} onPointerLeave={drop(i)}>
                {page ? (
                  <Link className="cr-card__link" to={`/work/${p.slug}`} onClick={open(p)} onFocus={lift(i)} onBlur={drop(i)} tabIndex={out ? -1 : undefined}>
                    {body}
                  </Link>
                ) : (
                  <a className="cr-card__link" href={p.github} target="_blank" rel="noreferrer" onFocus={lift(i)} onBlur={drop(i)} tabIndex={out ? -1 : undefined}>
                    {body}
                    <span className="sr-only"> (source, opens in a new tab)</span>
                  </a>
                )}
                <Notes notes={notesFor(p)} label={`${p.title}, notes`} />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
