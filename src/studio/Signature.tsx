import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { matches, MQ } from '../lib/runtime';

/**
 * "Samudra Kar", signed by hand: one pen stroke for the first name, a lift, the surname, then the underline.
 * Scrolling draws it in pen order (each stroke takes its share of the scroll by its length); scrolling back
 * un-draws it. Reduced motion shows it signed.
 */
const STROKES = [
  // S, run on into "amudra"
  'M92 64C70 34 128 22 132 52C136 82 54 98 58 138C62 176 124 172 136 138' +
    'C142 120 168 116 166 136C164 152 142 152 146 136C150 124 168 128 172 150' +
    'C176 130 184 124 188 148C192 128 202 124 206 148C210 128 220 124 224 150' +
    'C228 162 240 160 242 132C242 150 250 160 262 148' +
    'C256 130 278 118 280 140C278 158 258 156 262 140C270 108 280 72 288 56C286 98 286 138 296 152' +
    'C300 140 302 130 310 132C316 134 316 140 324 138' +
    'C330 128 348 126 346 142C344 156 326 154 330 140C334 130 348 134 358 154',
  // K, the stem
  'M412 44C408 92 404 132 398 178',
  // K, the arm and leg, run on into "ar"
  'M462 52C442 82 420 102 404 116C430 124 450 148 470 172' +
    'C476 150 488 128 506 132C520 136 512 160 496 160C484 160 490 136 510 140C516 150 518 162 528 164' +
    'C532 150 534 138 546 140C552 141 554 146 562 144',
  // the underline, back under the whole name and out
  'M64 196C220 176 430 184 610 166',
];

export default function Signature({ className = '' }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    if (!el || matches(MQ.reducedMotion)) return;
    const paths = [...el.querySelectorAll<SVGPathElement>('path')];
    const lens = paths.map((p) => p.getTotalLength());
    const total = lens.reduce((a, b) => a + b, 0);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', end: 'bottom 35%', scrub: 0.6 } });
      let at = 0;
      paths.forEach((p, i) => {
        tl.fromTo(p, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: lens[i] / total, ease: 'none' }, at);
        at += lens[i] / total + 0.02; // the pen lifts between strokes
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <svg ref={svg} className={`cr-sign ${className}`} viewBox="0 0 640 220" role="img" aria-label="Samudra Kar, signed">
      {STROKES.map((d) => (
        <path key={d.slice(0, 12)} d={d} pathLength={1} />
      ))}
    </svg>
  );
}
