import { useEffect, useRef, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { projects, paged, type Project } from '../data/projects';
import { real } from '../lib/content';
import { gsap } from '../lib/gsap';
import { matches, MQ } from '../lib/runtime';
import { cover } from './media';
import { GROUPS } from './groups';
import './plates.css';

/**
 * The index: every project as a plate you can pick up. Pointing lifts and tilts it; choosing one flies its face up
 * to fill the screen and lands on the case study. Projects without a page open their source instead (↗).
 */

const hasPage = (p: Project) => paged.some((q) => q.slug === p.slug);

/** the plate leans toward the pointer: --rx/--ry, read by plates.css */
function lean(e: PointerEvent<HTMLElement>) {
  const face = e.currentTarget.querySelector<HTMLElement>('.st-plate__face');
  if (!face || e.pointerType !== 'mouse') return;
  const r = face.getBoundingClientRect();
  const x = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
  const y = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
  face.style.setProperty('--ry', `${x * 14}deg`);
  face.style.setProperty('--rx', `${-y * 12}deg`);
}
function settle(e: PointerEvent<HTMLElement>) {
  const face = e.currentTarget.querySelector<HTMLElement>('.st-plate__face');
  face?.style.setProperty('--ry', '0deg');
  face?.style.setProperty('--rx', '0deg');
}

function Face({ p }: { p: Project }) {
  const pic = cover(p.slug);
  return (
    <span className="st-plate__face" style={{ '--plate-bg': p.palette.bg, '--plate-fg': p.palette.fg } as CSSProperties}>
      {pic ? (
        <img src={pic.src} alt="" width={pic.w} height={pic.h} loading="lazy" decoding="async" className={pic.w < 600 ? 'is-small' : ''} />
      ) : (
        // no screenshot exists: its own line on its own colour, and nothing pretending to be its interface
        <span className="st-plate__line-big">{p.tagline}</span>
      )}
    </span>
  );
}

function Plate({ p, n }: { p: Project; n: number }) {
  const navigate = useNavigate();
  const { key } = useLocation();
  const flight = useRef<gsap.core.Timeline | null>(null);
  // a flight that outlives its plate, or a navigation made while it flies, must never land
  useEffect(() => () => {
    flight.current?.kill();
    flight.current = null;
  }, [key]);
  const live = real(p.live);
  const page = hasPage(p);
  const body = (
    <>
      <Face p={p} />
      {/* the name comes first for screen readers; plates.css shows the meta line above it */}
      <span className="st-plate__name">{p.title}{!page && <span aria-hidden="true"> ↗</span>}</span>
      <span className="st-plate__meta st-meta">
        <span>{String(n).padStart(2, '0')}</span>
        <span>{p.category} · {p.year}</span>
      </span>
      <span className="st-plate__line">{p.tagline}</span>
      <span className={`st-plate__state${live ? ' is-live' : ''}`}>{live ? 'Live' : 'Not deployed'}</span>
    </>
  );

  // a plain click flies the face up to fill the screen, then lands on the case study
  const fly = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const to = `/work/${p.slug}`;
    if (matches(MQ.reducedMotion)) return;
    const link = e.currentTarget;
    const face = link.querySelector<HTMLElement>('.st-plate__face');
    if (!face) return;
    e.preventDefault();
    const r = face.getBoundingClientRect();
    const s = Math.min((innerWidth * 0.94) / r.width, (innerHeight * 0.86) / r.height);
    link.classList.add('is-flying');
    link.closest('.st-plates')?.classList.add('is-leaving');
    flight.current?.kill();
    flight.current = gsap.timeline({ onComplete: () => navigate(to) })
      .to(face, { x: innerWidth / 2 - (r.left + r.width / 2), y: innerHeight / 2 - (r.top + r.height / 2), scale: s, rotateX: 0, rotateY: 0, duration: 0.7, ease: 'expo.inOut' })
      .to(face, { opacity: 0, duration: 0.22, ease: 'power1.in' }, 0.5);
  };

  return page ? (
    <Link className="st-plate" to={`/work/${p.slug}`} onClick={fly} onPointerMove={lean} onPointerLeave={settle}>
      {body}
    </Link>
  ) : (
    <a className="st-plate" href={p.github} target="_blank" rel="noreferrer" onPointerMove={lean} onPointerLeave={settle}>
      {body}
      <span className="sr-only"> (source, opens in a new tab)</span>
    </a>
  );
}

export function Plates() {
  return (
    <div className="st-plates">
      {GROUPS.map((g) => {
        const list = g.slugs.map((s) => projects.find((p) => p.slug === s)).filter((p): p is Project => Boolean(p));
        return (
          <section key={g.key} className="st-plates__group" data-reveal aria-labelledby={`plates-${g.key}`}>
            <h2 id={`plates-${g.key}`} className="st-plates__label" data-r>
              {g.label} <span className="st-meta">{list.length}</span>
            </h2>
            <ul className="st-plates__grid">
              {list.map((p) => (
                <li key={p.slug} data-r>
                  <Plate p={p} n={projects.indexOf(p) + 1} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
