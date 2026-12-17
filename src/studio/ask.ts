import { projects, getProject } from '../data/projects';
import { config } from '../data/config';

/**
 * "Ask the studio": every answer is written from src/data and points somewhere on the site. No model, no network:
 * a typed question is matched by keyword scoring, and anything that scores nothing gets an honest "no answer yet".
 */

export interface Answer {
  /** the one line read out (aria-live) and shown by the pill */
  line: string;
  /** where it goes: a route, or a section of the home page as /#id */
  to: string;
}

interface Topic {
  /** a suggested question, shown as a button; topics without one are reachable only by typing */
  ask?: string;
  words: string[];
  answer: () => Answer;
}

const title = (slug: string) => projects.find((p) => p.slug === slug)?.title ?? slug;
/** the home page's selected work, in the order it is shown */
const SELECTED = ['tarang', 'akasha-lens', 'krama', 'noir-cafe', 'rinti-ai'];

const TOPICS: Topic[] = [
  {
    ask: 'What have you built?',
    words: ['built', 'build', 'made', 'make', 'projects', 'work', 'portfolio', 'shipped', 'done', 'examples'],
    answer: () => ({
      line: `${SELECTED.map(title).join(', ').replace(/, ([^,]*)$/, ' and $1')}, selected from ${projects.length} projects.`,
      to: '/#work',
    }),
  },
  {
    ask: 'Show me something interactive',
    words: ['interactive', 'demo', 'play', 'try', 'hands', 'interact', 'cool'],
    answer: () => ({ line: `${title('akasha-lens')}: slide between a cloudy satellite image and the clear one, and run its cloud detector in your browser.`, to: '/work/akasha-lens' }),
  },
  {
    ask: 'What’s your strongest project?',
    words: ['strongest', 'best', 'favourite', 'favorite', 'proudest', 'proud', 'top', 'flagship'],
    answer: () => {
      // the first of the selected work that anyone can open live
      const p = SELECTED.map((s) => projects.find((q) => q.slug === s)).find((q) => q?.live) ?? projects[0];
      return { line: `${p.title}, if I pick one: ${p.tagline.replace(/\.$/, '').toLowerCase()}, and it is live for you to open.`, to: `/work/${p.slug}` };
    },
  },
  {
    ask: 'What are you working on now?',
    words: ['now', 'current', 'currently', 'working', 'building', 'today', 'next', 'latest', 'recent', 'progress'],
    answer: () => ({ line: `Right now: ${config.personal.currentlyBuilding}.`, to: '/#building' }),
  },
  {
    ask: 'How do I reach you?',
    words: ['reach', 'contact', 'email', 'mail', 'hire', 'talk', 'message', 'dm', 'social', 'instagram', 'github', 'linkedin', 'touch', 'collaborate', 'work with'],
    answer: () => ({ line: 'Instagram, GitHub or LinkedIn: all three are on the contact page.', to: '/contact' }),
  },
  {
    words: ['who', 'about', 'yourself', 'background', 'student', 'learning', 'story'],
    answer: () => ({ line: 'A designer, developer and student: more about me, and what I am learning, on the about page.', to: '/about' }),
  },
  {
    words: ['stack', 'tools', 'toolkit', 'tech', 'technology', 'languages', 'skills', 'react', 'three', 'typescript', 'python'],
    answer: () => ({ line: 'The toolkit, counted from what the projects actually use.', to: '/#toolkit' }),
  },
  {
    words: ['experiments', 'experiment', 'lab', 'sketches', 'shaders', 'small'],
    answer: () => ({ line: 'The experiments: smaller things, made to find something out.', to: '/#lab' }),
  },
  {
    words: ['all', 'index', 'list', 'every', 'everything', 'archive'],
    answer: () => ({ line: `All ${projects.length} projects, in one index.`, to: '/projects' }),
  },
];

export const SUGGESTED = TOPICS.filter((t) => t.ask).map((t) => ({ ask: t.ask!, answer: t.answer }));

/** words in project titles too common to mean that project ('show me your portfolio') */
const GENERIC = new Set(['portfolio', 'house', 'the', 'personal']);

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ');
const tokens = (s: string) => norm(s).split(/\s+/).filter(Boolean);

/** a typed question → the best answer, or null when nothing in it matches */
export function answer(question: string): Answer | null {
  const q = tokens(question);
  if (!q.length) return null;
  const text = ` ${q.join(' ')} `;

  // a project named outright wins: its own page, or the index if it has none
  const joined = q.join('');
  for (const p of projects) {
    const whole = norm(p.title).replace(/\s+/g, '');
    const words = norm(p.title).split(/\s+/).filter((w) => w.length > 3 && !GENERIC.has(w));
    if ((whole.length > 4 && !GENERIC.has(whole) && joined.includes(whole)) || q.includes(p.slug.replace(/-/g, '')) || words.some((w) => q.includes(w)) || q.some((x) => x.length > 3 && !GENERIC.has(whole) && whole.startsWith(x))) {
      const status = p.status ? ` ${p.status.split(/(?<=\.)\s/)[0]}` : '';
      return { line: `${p.title}: ${p.tagline}${status}`, to: getProject(p.slug) ? `/work/${p.slug}` : '/projects' };
    }
  }

  let best: Topic | null = null, top = 0;
  for (const t of TOPICS) {
    // a phrase counts 3, a whole-word hit 2, a word that starts with the keyword (built → build) counts 1
    const score = t.words.reduce((n, w) => n + (text.includes(` ${w} `) ? (w.includes(' ') ? 3 : 2) : q.some((x) => x.length > 3 && x.startsWith(w)) ? 1 : 0), 0);
    if (score > top) {
      best = t;
      top = score;
    }
  }
  return best ? best.answer() : null;
}

export const NO_ANSWER = 'I don’t have an answer for that yet. Try one of these:';
