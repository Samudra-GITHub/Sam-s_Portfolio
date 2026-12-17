import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { scrollToTarget } from '../lib/scroll';
import { answer, NO_ANSWER, SUGGESTED, type Answer } from './ask';
import './ask.css';

/**
 * "Ask the studio": a pill at the bottom of every page. It opens five suggested questions and a field; an answer
 * takes you to the part of the site that answers it and says so in one line (read out through aria-live).
 * Nothing leaves the browser: answers are written from src/data and matched in ask.ts.
 */
export default function AskStudio() {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState('');
  const [missed, setMissed] = useState(false);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const panel = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();

  const close = (refocus = true) => {
    setOpen(false);
    setMissed(false);
    if (refocus) pill.current?.focus();
  };

  // open: focus the first question; Escape or a press outside closes
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !pill.current?.contains(t)) close(false);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', down);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', down);
    };
  }, [open]);

  // the line fades after a while (a miss stays until the next question)
  useEffect(() => {
    if (!said || said === NO_ANSWER) return;
    const t = window.setTimeout(() => setSaid(''), 9000);
    return () => window.clearTimeout(t);
  }, [said]);

  const go = (a: Answer) => {
    setSaid(a.line);
    setQ('');
    close();
    if (a.to.startsWith('/#')) {
      // a section of the home page: scroll there, or arrive there (StudioHome reads the hash)
      if (pathname === '/') scrollToTarget(a.to.slice(1), { offset: -24 });
      else navigate(a.to);
    } else if (a.to !== pathname) navigate(a.to);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return field.current?.focus();
    const a = answer(q);
    if (a) return go(a);
    setMissed(true);
    setSaid(NO_ANSWER);
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus();
  };

  return (
    <div className="st-ask">
      <p className={`st-ask__said${said && !open ? ' is-on' : ''}`} role="status" aria-live="polite">
        {said}
      </p>
      <div ref={panel} id={id} className={`st-ask__panel${open ? ' is-open' : ''}`} hidden={!open} aria-label="Ask the studio">
        <p className="st-ask__head">{missed ? NO_ANSWER : 'Ask the studio'}</p>
        <ul className="st-ask__list">
          {SUGGESTED.map((s) => (
            <li key={s.ask}>
              <button type="button" onClick={() => go(s.answer())}>
                {s.ask}
                <span aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ul>
        <form className="st-ask__form" onSubmit={submit} role="search">
          <label htmlFor={`${id}-q`} className="st-ask__label">
            Or type a question
          </label>
          <input
            ref={field}
            id={`${id}-q`}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setMissed(false);
            }}
            placeholder="Tell me about Krama"
            autoComplete="off"
            enterKeyHint="go"
          />
          <button type="submit">Ask</button>
        </form>
      </div>
      <button ref={pill} type="button" className="st-ask__pill" aria-expanded={open} aria-controls={id} onClick={() => (open ? close() : setOpen(true))}>
        <span className="st-ask__dot" aria-hidden="true" />
        {open ? 'Close' : 'Ask the studio'}
      </button>
    </div>
  );
}
