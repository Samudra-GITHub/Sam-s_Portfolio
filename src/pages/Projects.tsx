import { useRef } from 'react';
import { projects } from '../data/projects';
import { StudioPage } from '../studio/StudioShell';
import { useStudioMotion } from '../studio/motion';
import { CardField } from '../studio/CardField';
import { GROUPS } from '../studio/groups';
import { Contact } from '../studio/sections';
import '../studio/project.css';

// every project, in the order of its kind
const ALL = GROUPS.flatMap((g) => g.slugs).map((s) => projects.find((p) => p.slug === s)!).filter(Boolean);

export default function Projects() {
  const root = useRef<HTMLElement>(null);
  useStudioMotion(root);
  return (
    <StudioPage rootRef={root}>
      <CardField
        page
        menu
        list={ALL}
        title="Index"
        lead={`All ${projects.length} projects, from a first HTML page in 2023 to a rocket ground station on an ESP32. Pick one up.`}
      />
      <Contact />
    </StudioPage>
  );
}
