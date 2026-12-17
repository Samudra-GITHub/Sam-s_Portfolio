import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { projects, paged, type Project } from '../data/projects';
import { config } from '../data/config';
import { real } from '../lib/content';
import { gsap } from '../lib/gsap';
import { matches, MQ } from '../lib/runtime';
import { cover } from './media';
import { Kinetic } from './Kinetic';
import { createField } from './field';
import { GROUPS } from './groups';
import Monogram from '../components/core/Monogram';
import Signature from './Signature';
import './sections.css';
import './about.css';

/* ============================================================ Project universe */



const groupOf = (slug: string) => GROUPS.find((g) => g.slugs.includes(slug))!;
const hasPage = (p: Project) => paged.some((q) => q.slug === p.slug);

function Lens({ p }: { p: Project }) {
  const pic = cover(p.slug);
  return (
    <motion.div
      key={p.slug}
      className="st-lens__card"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.45 }}
    >
      <div className="st-lens__pic" style={{ '--plate-bg': p.palette.bg, '--plate-fg': p.palette.fg, '--plate-accent': p.palette.accent } as CSSProperties}>
        {pic ? (
          <img src={pic.src} alt={pic.alt} width={pic.w} height={pic.h} className={pic.w < 600 ? 'is-small' : ''} />
        ) : (
          // no screenshot exists: the project's own line, set on its own colour, and nothing pretending to be its interface
          <p className="st-lens__plate">{p.tagline}</p>
        )}
      </div>
      <p className="st-meta">{p.category} · {p.year}{p.team ? ` · ${p.team}` : ''}{p.role && p.team ? ` · ${p.role}` : ''}</p>
      <p className="st-lens__desc">{p.description}</p>
      <p className="st-meta">{p.tech.join(' · ')}</p>
      {real(p.status) && <p className="st-lens__status">{p.status}</p>}
    </motion.div>
  );
}

export function Universe() {
  const [filter, setFilter] = useState<string>('all');
  const [active, setActive] = useState('tarang');
  const list = useMemo(() => projects.filter((p) => groupOf(p.slug)).filter((p) => filter === 'all' || groupOf(p.slug).key === filter), [filter]);
  const current = projects.find((p) => p.slug === active) ?? list[0];

  return (
    <section id="universe" className="st-universe" aria-labelledby="st-universe-title">
      <div className="st-universe__head" data-reveal>
        <h2 id="st-universe-title" className="st-title st-title--big" data-r>Project universe</h2>
        <p className="st-lead" data-r>
          All {projects.length} projects, from a first HTML page in 2023 to a rocket ground station on an ESP32. Point at one to look closer.
        </p>
        <div className="st-filter" role="group" aria-label="Filter projects by kind" data-r>
          <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
            Everything <span>{projects.length}</span>
          </button>
          {GROUPS.map((g) => (
            <button key={g.key} type="button" aria-pressed={filter === g.key} onClick={() => setFilter(g.key)}>
              {g.label} <span>{g.slugs.length}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="st-universe__body">
        <ol className="st-uni">
          {list.map((p) => {
            const inner = (
              <>
                <span className="st-uni__no">{String(projects.indexOf(p) + 1).padStart(2, '0')}</span>
                <span className="st-uni__name">{p.title}</span>
                <span className="st-uni__kind st-meta">{groupOf(p.slug).label}</span>
                <span className="st-uni__year st-meta">{p.year}</span>
                <span className="st-uni__line">{p.tagline}</span>
              </>
            );
            const handlers = { onPointerEnter: () => setActive(p.slug), onFocus: () => setActive(p.slug) };
            return (
              <li key={p.id} className={current?.slug === p.slug ? 'is-on' : ''}>
                {hasPage(p) ? (
                  <Link to={`/work/${p.slug}`} {...handlers}>{inner}</Link>
                ) : (
                  <a href={p.github} target="_blank" rel="noreferrer" {...handlers}>{inner}</a>
                )}
              </li>
            );
          })}
        </ol>
        <aside className="st-lens" aria-live="polite" aria-label="Project preview">
          <AnimatePresence mode="wait" initial={false}>
            {current && <Lens key={current.slug} p={current} />}
          </AnimatePresence>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================ About */

/** no photograph: the name signed by hand as you scroll, then the bio in his own words (src/data) and what he is on now */
export function About({ page = false }: { page?: boolean }) {
  const team = projects.filter((p) => p.team);
  const Title = page ? 'h1' : 'h2';
  const now: [string, string][] = [
    ['Interested in', config.about.interests],
    ['Learning', config.about.learning],
    ['Trying out', config.about.experimenting],
  ];
  return (
    <section id="about" className="cr-about" data-reveal aria-labelledby="st-about-title">
      <Title id="st-about-title" className="cr-about__label">About</Title>
      <Signature className="cr-about__sign" />
      <p className="cr-about__bio" data-r>{config.about.bio}</p>
      <dl className="cr-about__now" data-r>
        {now.map(([k, v], i) => (
          <div key={k}>
            <dt><span>{String(i + 1).padStart(2, '0')}</span> / {k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <dl className="cr-about__facets">
        {config.about.facets.map((f) => (
          <div key={f.key} data-r>
            <dt>{f.title}</dt>
            <dd>{f.line}</dd>
          </div>
        ))}
      </dl>
      {team.length > 0 && (
        <div className="cr-about__credits" data-r>
          <h3 className="st-meta">Team work, credited</h3>
          <ul>
            {team.map((p) => (
              <li key={p.id}>
                <span>{p.title}</span>
                <span className="st-meta">{p.team} · {p.role}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/* ============================================================ Experiments */

/** study 01: each letter's weight follows the pointer's distance (Geist is variable, 100 to 900) */
function WeightStudy() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matches(MQ.reducedMotion)) return;
    const letters = Array.from(el.querySelectorAll<HTMLSpanElement>('span'));
    let px = -9999, py = -9999, raf = 0;
    const draw = () => {
      raf = 0;
      for (const l of letters) {
        const r = l.getBoundingClientRect();
        const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
        const k = Math.max(0, 1 - d / 260);
        l.style.fontVariationSettings = `'wght' ${Math.round(160 + 640 * k * k)}`;
      }
    };
    const move = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const leave = () => {
      px = py = -9999;
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const box = el.parentElement!;
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerleave', leave);
    return () => {
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <p ref={ref} className="st-weight">
      <span className="sr-only">Weight</span>
      {'Weight'.split('').map((c, i) => <span key={i} aria-hidden="true">{c}</span>)}
    </p>
  );
}

/** study 02: a chip you can throw; it returns on a critically damped spring and reports the speed you let go at */
function SpringStudy() {
  const [speed, setSpeed] = useState<number | null>(null);
  const x = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 24 });
  const rot = useTransform(sx, [-200, 200], [-12, 12]);
  return (
    <div className="st-spring">
      <motion.button
        type="button"
        className="st-spring__chip"
        drag
        dragSnapToOrigin
        dragElastic={0.35}
        dragTransition={{ bounceStiffness: 320, bounceDamping: 22 }}
        style={{ rotate: rot }}
        onDrag={(_, info) => x.set(info.offset.x)}
        onDragEnd={(_, info) => {
          x.set(0);
          setSpeed(Math.round(Math.hypot(info.velocity.x, info.velocity.y)));
        }}
        aria-label="A chip you can drag and throw"
      >
        Throw me
      </motion.button>
      <p className="st-meta" aria-live="polite">{speed === null ? 'Drag it and let go.' : `Let go at ${speed} px/s.`}</p>
    </div>
  );
}

/** study 03: a word the scroll takes apart and puts back together */
function ScrubStudy() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matches(MQ.reducedMotion)) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll('span'),
        { yPercent: (i) => (i % 2 ? 90 : -90), rotate: (i) => (i % 2 ? 14 : -14), opacity: 0.25 },
        { yPercent: 0, rotate: 0, opacity: 1, ease: 'none', stagger: 0.04, scrollTrigger: { trigger: el, start: 'top 95%', end: 'center 50%', scrub: 0.5 } },
      );
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <p ref={ref} className="st-scrub">
      <span className="sr-only">Choreography</span>
      {'Choreography'.split('').map((c, i) => <span key={i} aria-hidden="true">{c}</span>)}
    </p>
  );
}

/** study 04: a fragment shader; the pointer pushes the contour lines aside */
function FieldStudy() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState<'' | 'off' | 'lost'>('');
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const reduced = matches(MQ.reducedMotion);
    let dispose = createField(cv, { reduced });
    let t = 0;
    if (!dispose) t = window.setTimeout(() => setFailed('off'), 0);
    // the GPU can drop the context (driver reset, too many contexts); say so, and draw again once it is restored
    const lost = (e: Event) => {
      e.preventDefault();
      dispose?.();
      dispose = null;
      setFailed('lost');
    };
    const restored = () => {
      dispose = createField(cv, { reduced });
      setFailed(dispose ? '' : 'off');
    };
    cv.addEventListener('webglcontextlost', lost);
    cv.addEventListener('webglcontextrestored', restored);
    return () => {
      window.clearTimeout(t);
      cv.removeEventListener('webglcontextlost', lost);
      cv.removeEventListener('webglcontextrestored', restored);
      dispose?.();
    };
  }, []);
  return (
    <div className="st-field">
      <canvas ref={ref} aria-hidden="true" />
      {failed === 'off' && <p className="st-meta">This browser has WebGL switched off, so the field can&rsquo;t draw.</p>}
      {failed === 'lost' && <p className="st-meta">The graphics card dropped the field for a moment. It will draw again when it comes back.</p>}
    </div>
  );
}

export function Experiments() {
  const shipped = ['the-waffle-house', 'orbit-os'].map((s) => projects.find((p) => p.slug === s)!).filter(Boolean);
  return (
    <section id="lab" className="st-lab" aria-labelledby="st-lab-title">
      <div className="st-lab__head" data-reveal>
        <h2 id="st-lab-title" className="st-title st-title--big" data-r>Experiments</h2>
        <p className="st-lead" data-r>
          Four small studies in what I&rsquo;m experimenting with: {config.about.experimenting.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}. They run here, on this page.
        </p>
      </div>
      <div className="st-lab__grid" data-reveal>
        <figure className="st-study st-study--weight" data-r>
          <WeightStudy />
          <figcaption><span className="st-meta">Study 01</span> Each letter takes its weight from how close the pointer is.</figcaption>
        </figure>
        <figure className="st-study st-study--spring" data-r>
          <SpringStudy />
          <figcaption><span className="st-meta">Study 02</span> A spring that keeps the speed of your throw.</figcaption>
        </figure>
        <figure className="st-study st-study--scrub" data-r>
          <ScrubStudy />
          <figcaption><span className="st-meta">Study 03</span> The scroll takes the word apart and sets it back.</figcaption>
        </figure>
        <figure className="st-study st-study--field" data-r>
          <FieldStudy />
          <figcaption><span className="st-meta">Study 04</span> A fragment shader: move the pointer through the field and the lines part around it.</figcaption>
        </figure>
      </div>
      <ul className="st-lab__shipped" data-reveal>
        {shipped.map((p) => (
          <li key={p.id} data-r>
            <span className="st-meta">Shipped experiment</span>
            <span className="st-lab__name">{p.title}</span>
            <span>{p.tagline}</span>
            <span className="st-links">
              {p.live && <a href={p.live} target="_blank" rel="noreferrer">Live site <span aria-hidden="true">↗</span></a>}
              {p.github && <a href={p.github} target="_blank" rel="noreferrer">Source <span aria-hidden="true">↗</span></a>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ============================================================ Toolkit */

const KITS: { label: string; tools: string[] }[] = [
  { label: 'Languages', tools: ['TypeScript', 'Python', 'C++', 'HTML', 'CSS', 'LaTeX'] },
  { label: 'Interface', tools: ['React', 'Next.js', 'Vite', 'Tailwind CSS', 'Zustand', 'Recharts'] },
  { label: 'Motion and 3D', tools: ['Framer Motion', 'GSAP', 'Lenis', 'Three.js', 'React Three Fiber', 'WebGL'] },
  { label: 'AI and data', tools: ['PyTorch', 'NumPy', 'scikit-image', 'Matplotlib', 'faster-whisper', 'edge-tts', 'Groq', 'Llama 3.3 (Groq)'] },
  { label: 'Back end', tools: ['Flask', 'FastAPI', 'Prisma', 'PostgreSQL', 'Supabase', 'Stripe', 'Docker', 'OpenWeatherMap API'] },
  { label: 'Hardware', tools: ['ESP32', 'Arduino'] },
];

export function Toolkit() {
  const used = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const p of projects) for (const t of p.tech) m.set(t, [...(m.get(t) ?? []), p.title]);
    return m;
  }, []);
  const known = new Set(KITS.flatMap((k) => k.tools));
  const other = [...used.keys()].filter((t) => !known.has(t));
  const kits = [...KITS, ...(other.length ? [{ label: 'Other', tools: other }] : [])].map((k) => ({
    ...k,
    tools: k.tools.filter((t) => used.has(t)).sort((a, b) => used.get(b)!.length - used.get(a)!.length),
  }));
  const [pick, setPick] = useState('React');

  return (
    <section id="toolkit" className="st-kit" data-reveal aria-labelledby="st-kit-title">
      <div className="st-kit__head">
        <h2 id="st-kit-title" className="st-title st-title--big" data-r>Toolkit</h2>
        <p className="st-lead" data-r>Counted from the projects themselves, not from a list of things I&rsquo;ve heard of. Pick a tool to see where it was used.</p>
        <p className="st-kit__used" aria-live="polite" data-r>
          <span className="st-kit__tool">{pick}</span>
          <span>{used.get(pick)?.join(', ')}</span>
        </p>
      </div>
      <div className="st-kit__grid">
        {kits.map((k) => (
          <div key={k.label} className="st-kit__group" data-r>
            <h3 className="st-meta">{k.label}</h3>
            <ul>
              {k.tools.map((t) => (
                <li key={t}>
                  <button type="button" aria-pressed={pick === t} onClick={() => setPick(t)} onPointerEnter={() => setPick(t)}>
                    <span>{t}</span>
                    <span className="st-meta">{used.get(t)!.length}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ============================================================ Contact */

const YEAR = new Date().getFullYear();
const handle = (url: string) => url.replace(/\/+$/, '').split('/').pop() ?? url;

export function Contact({ page = false }: { page?: boolean }) {
  const c = config.contact;
  const links = [
    { label: 'Instagram', url: real(c.instagram) },
    { label: 'GitHub', url: real(c.github) },
    { label: 'LinkedIn', url: real(c.linkedin) },
    ...c.otherLinks.map((l) => ({ label: l.label, url: real(l.url) })),
  ].filter((l): l is { label: string; url: string } => Boolean(l.url));

  return (
    <section id="contact" className="cr-contact" data-reveal aria-labelledby="st-contact-title">
      <div className="cr-contact__text">
        <Kinetic as={page ? 'h1' : 'h2'} id="st-contact-title" className="cr-contact__title" mode="drop" text={'Let’s build\nsomething.'} />
        <p className="st-lead" data-r>
          The quickest way to reach me is a message on any of these.
        </p>
      </div>
      <CallingCard links={links} />
      <footer className="st-foot">
        <p className="st-meta">© {YEAR} {config.name}</p>
        <p className="st-meta">Built with React, three.js and GSAP. Set in Instrument Serif, Geist and Geist Mono.</p>
        <a className="st-meta" href="#main">Back to top ↑</a>
      </footer>
    </section>
  );
}

/**
 * The calling card: name, what he does, and the three ways to reach him, on a small card that floats and turns
 * toward the pointer (damped, paused off screen). Reduced motion keeps it still.
 */
function CallingCard({ links }: { links: { label: string; url: string }[] }) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = card.current;
    if (!el || matches(MQ.reducedMotion)) return;
    let rx = 0, ry = 0, tx = 0, ty = 0, raf = 0, on = false;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      ty = Math.max(-1, Math.min(1, dx * 2.2)) * 16;
      tx = -Math.max(-1, Math.min(1, dy * 2.2)) * 12;
    };
    const frame = () => {
      rx += (tx - rx) * 0.08;
      ry += (ty - ry) * 0.08;
      el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      el.style.setProperty('--gx', `${(50 + ry * 3).toFixed(1)}%`);
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(frame);
    });
    io.observe(el);
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
    };
  }, []);
  return (
    <div className="cr-call" data-r>
      <div ref={card} className="cr-call__card">
        <p className="cr-call__top">
          <Monogram size={32} className="st-mark" />
          <span>{config.studio}</span>
        </p>
        <p className="cr-call__name">{config.name}</p>
        <p className="cr-call__role">Designer &amp; developer</p>
        <ul className="cr-call__links">
          {links.map((l, i) => (
            <li key={l.label}>
              <a href={l.url} target="_blank" rel="noreferrer">
                <span className="cr-call__n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="cr-call__label">{l.label}</span>
                <span className="cr-call__handle">{handle(l.url)}</span>
                <span aria-hidden="true">↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
