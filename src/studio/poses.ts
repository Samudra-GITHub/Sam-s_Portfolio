import { getProject } from '../data/projects';
import type { Look } from './sculpture';

/**
 * Where the one sculpture stands on each route. A pose is a centre and a height in viewport fractions, a turn,
 * a layer (behind or over the page) and a look. The home page is the exception: it stands large behind
 * the name ([data-sculpt="hero"]) and tucks into the top corner as you scroll (SculptureStage).
 */
export interface Place {
  /** centre, 0..1 of the viewport */
  cx: number;
  cy: number;
  /** height, 0..1 of the viewport */
  h: number;
  /** extra turn along its journey, 0..1 */
  turn: number;
  /** behind the page's content (true) or over it */
  back: boolean;
}

export interface Pose {
  place: Place | 'home';
  look: Look;
}

const CHROME: Look = { tint: null, tangle: 0, calm: 0 };
const QUIET: Look = { tint: null, tangle: 0, calm: 1 };

export function poseFor(pathname: string, compact: boolean): Pose {
  // on a phone the object always keeps to the top corner, out of the text's way
  // h is the band's height; it reads about 2.85 times as wide. On a phone it keeps to the top corner.
  const corner = (h: number, cy = 0.26): Place => (compact ? { cx: 0.8, cy: 0.13, h: Math.min(h, 0.06), turn: 0.4, back: true } : { cx: 0.8, cy, h, turn: 0.4, back: true });
  if (pathname === '/') return { place: 'home', look: CHROME };
  if (pathname === '/projects') return { place: corner(0.12, 0.22), look: CHROME };
  // the quiet pages: small, slow, up by the navigation
  if (pathname === '/about' || pathname === '/contact') return { place: compact ? corner(0.06) : { cx: 0.86, cy: 0.2, h: 0.1, turn: 0.15, back: true }, look: QUIET };
  const work = pathname.match(/^\/work\/([^/]+)\/?$/);
  if (work) {
    const p = getProject(work[1]);
    // smaller in the dark room: the project's own object holds the middle
    if (p) return { place: corner(0.1, 0.2), look: { tint: p.palette.accent, tangle: 0, calm: 0.3 } };
  }
  // anything else is the 404: the band knotted beside the empty page (the knot spreads wider than the loop)
  return { place: compact ? { cx: 0.5, cy: 0.2, h: 0.1, turn: 0.2, back: true } : { cx: 0.74, cy: 0.5, h: 0.2, turn: 0.2, back: true }, look: { tint: null, tangle: 1, calm: 0.5 } };
}
