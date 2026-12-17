import type { MouseEvent, ReactNode, Ref } from 'react';
import { Link, useLocation } from 'react-router-dom';
// The Casting Room type: Instrument Serif for display, Geist for text, Geist Mono for annotations and numbers
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
// Devanagari (Grama Sathi): unicode-range scoped, so it only downloads where Hindi text appears
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/600.css';
import Monogram from '../components/core/Monogram';
import { setSound, useSoundOn } from '../lib/sound';
import { scrollToTarget } from '../lib/scroll';
import './studio.css';

/** Work is a section of the home page; the rest are pages of their own */
const LINKS = [
  { id: 'work', label: 'Work', to: '/#work' },
  { id: 'index', label: 'Index', to: '/projects' },
  { id: 'about', label: 'About', to: '/about' },
  { id: 'contact', label: 'Contact', to: '/contact' },
];

/** On the home page Work scrolls to its section; everything else is a route. Sound is off until asked for. */
export function StudioNav({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const { pathname } = useLocation();
  const sound = useSoundOn();
  const home = pathname === '/';
  const jump = (id: string) => (e: MouseEvent) => {
    if (!home || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    scrollToTarget(`#${id}`);
    history.replaceState(null, '', `#${id}`);
  };
  return (
    <header className={`st-nav${tone === 'dark' ? ' st-nav--dark' : ''}`}>
      <Link to="/" className="st-wordmark">
        <Monogram size={30} className="st-mark" />
        Samudra Kar
      </Link>
      <nav aria-label="Main">
        {LINKS.map((l, i) =>
          home && l.to.startsWith('/#') ? (
            <a key={l.id} href={`#${l.id}`} onClick={jump(l.id)} data-n={String(i + 1).padStart(2, '0')}>{l.label}</a>
          ) : (
            <Link key={l.id} to={l.to} aria-current={pathname === l.to ? 'page' : undefined} data-n={String(i + 1).padStart(2, '0')}>{l.label}</Link>
          ),
        )}
        <button type="button" className="st-sound" aria-pressed={sound} onClick={() => setSound(!sound)} data-sound="none">
          <span className="st-sound__bars" aria-hidden="true"><i /><i /><i /></span>
          <span className="st-sound__word">Sound {sound ? 'on' : 'off'}</span>
        </button>
      </nav>
    </header>
  );
}

/** Every studio page: the ivory ground, the nav and the type. */
export function StudioPage({ children, className = '', rootRef, tone }: { children: ReactNode; className?: string; rootRef?: Ref<HTMLElement>; tone?: 'light' | 'dark' }) {
  return (
    <main id="main" className={`studio ${className}`} ref={rootRef}>
      <StudioNav tone={tone} />
      {children}
    </main>
  );
}
