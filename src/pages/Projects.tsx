import { useRef } from 'react';
import { projects } from '../data/projects';
import { StudioPage } from '../studio/StudioShell';
import { useStudioMotion } from '../studio/motion';
import { Plates } from '../studio/Plates';
import { Contact } from '../studio/sections';
import '../studio/project.css';

export default function Projects() {
  const root = useRef<HTMLElement>(null);
  useStudioMotion(root);
  return (
    <StudioPage rootRef={root}>
      <header className="st-page__head">
        <h1 className="st-page__title"><span className="st-clip"><span data-line>Index</span></span></h1>
        <p className="st-lead st-page__lead" data-fade>
          All {projects.length} projects, from a first HTML page in 2023 to a rocket ground station on an ESP32. Pick one up.
        </p>
      </header>
      <Plates />
      <Contact />
    </StudioPage>
  );
}
