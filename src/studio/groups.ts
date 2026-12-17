/** every project, grouped by the kind of work it is; the counts and the lens come from the project data */
export const GROUPS: { key: string; label: string; slugs: string[] }[] = [
  { key: 'web', label: 'Web products', slugs: ['tarang', 'krama', 'noir-cafe', 'prahari', 'skycast'] },
  { key: 'ai', label: 'AI and vision', slugs: ['wednesday', 'rinti-ai', 'akasha-lens', 'grama-sathi', 'niriksh-ai'] },
  { key: 'motion', label: 'Interfaces and motion', slugs: ['personal-portfolio', 'the-waffle-house', 'orbit-os', 'previous-portfolio', 'first-website'] },
  { key: 'embedded', label: 'Embedded', slugs: ['catch-the-rocket', 'speed-of-numbers'] },
];
