import type { CSSProperties } from 'react';
import './annotation.css';

export interface NoteSpec {
  /** the short label after the number: facts from src/data only */
  label: string;
  /** where the dot sits on the object, in percent of the annotated box */
  x: number;
  y: number;
  /** which way the hairline runs from the dot to its label */
  to?: 'left' | 'right' | 'up' | 'down';
  /** hairline length in px */
  reach?: number;
}

/**
 * Museum-label callouts: a 1px copper hairline from a dot on the object to a short mono label ("01 / Cast in browser
 * storage"). Real text in an ordered list, so a screen reader reads them as a plain list. They show on hover or focus
 * inside the nearest `.cr-annotated`, and always on touch screens (annotation.css).
 */
export function Notes({ notes, tone = 'bone', className = '', label }: { notes: NoteSpec[]; tone?: 'bone' | 'ink'; className?: string; label?: string }) {
  if (!notes.length) return null;
  return (
    <ol className={`cr-notes cr-notes--${tone} ${className}`} aria-label={label}>
      {notes.map((n, i) => (
        <li
          key={n.label}
          className="cr-note"
          data-to={n.to ?? 'right'}
          style={{ '--x': `${n.x}%`, '--y': `${n.y}%`, '--reach': `${n.reach ?? 56}px`, '--i': i } as CSSProperties}
        >
          <span className="cr-note__line" aria-hidden="true" />
          <span className="cr-note__label">
            <span className="cr-note__n">{String(i + 1).padStart(2, '0')}</span> / {n.label}
          </span>
        </li>
      ))}
    </ol>
  );
}
