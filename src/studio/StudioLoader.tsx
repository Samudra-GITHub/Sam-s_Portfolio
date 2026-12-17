import { useEffect, useState } from 'react';
import Monogram from '../components/core/Monogram';
import { matches, MQ } from '../lib/runtime';

const FLAG = 'st-loaded';
const seen = () => {
  try {
    return sessionStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
};

/**
 * The first visit of a session opens on the monogram while the type loads, then lifts away (at most ~1.4 s).
 * Later visits, and anyone who prefers reduced motion, go straight in. The page underneath is already there:
 * the loader only covers it, so nothing waits on it.
 */
export default function StudioLoader() {
  const [state, setState] = useState<'on' | 'leaving' | 'off'>(() => (seen() || matches(MQ.reducedMotion) ? 'off' : 'on'));

  // while the loader covers the page, nothing under it can take focus
  useEffect(() => {
    const site = document.getElementById('site');
    if (state !== 'on' || !site) return;
    site.inert = true;
    return () => {
      site.inert = false;
    };
  }, [state]);

  useEffect(() => {
    if (state === 'leaving') {
      // in case the lift's transitionend never arrives (a background tab, say)
      const t = window.setTimeout(() => setState('off'), 1000);
      return () => window.clearTimeout(t);
    }
    if (state !== 'on') return;
    try {
      sessionStorage.setItem(FLAG, '1');
    } catch {
      /* storage blocked: it simply plays again next time */
    }
    let gone = false;
    const lift = () => !gone && setState('leaving');
    const cap = window.setTimeout(lift, 1400);
    // wait for the type (no flash of fallback fonts under the lift), but never longer than the cap
    void document.fonts.ready.then(() => window.setTimeout(lift, 650));
    return () => {
      gone = true;
      window.clearTimeout(cap);
    };
  }, [state]);

  if (state === 'off') return null;
  return (
    <div className={`st-loader${state === 'leaving' ? ' is-leaving' : ''}`} aria-hidden="true" onTransitionEnd={() => state === 'leaving' && setState('off')}>
      <Monogram size={64} className="st-loader__mark" />
      <span className="st-loader__name">Samudra Kar</span>
      <span className="st-loader__line" />
    </div>
  );
}
