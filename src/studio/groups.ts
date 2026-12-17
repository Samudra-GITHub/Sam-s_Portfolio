import { projects } from '../data/projects';

/** every project, grouped by the kind of work it is; the counts and the lens come from the project data */
const LISTED: { key: string; label: string; slugs: string[] }[] = [
  { key: 'web', label: 'Web products', slugs: ['tarang', 'krama', 'noir-cafe', 'prahari', 'skycast'] },
  { key: 'ai', label: 'AI and vision', slugs: ['wednesday', 'rinti-ai', 'akasha-lens', 'grama-sathi', 'niriksh-ai'] },
  { key: 'motion', label: 'Interfaces and motion', slugs: ['personal-portfolio', 'the-waffle-house', 'orbit-os', 'previous-portfolio', 'first-website'] },
  { key: 'embedded', label: 'Embedded', slugs: ['catch-the-rocket', 'speed-of-numbers'] },
];

// a project added without a group above still shows up, under "More"
const rest = projects.map((p) => p.slug).filter((s) => !LISTED.some((g) => g.slugs.includes(s)));
export const GROUPS = rest.length ? [...LISTED, { key: "more", label: "More", slugs: rest }] : LISTED;
