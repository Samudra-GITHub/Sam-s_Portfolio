import { useRef } from 'react';
import { StudioPage } from '../studio/StudioShell';
import { useStudioMotion } from '../studio/motion';
import { About, Contact, Experiments, Toolkit } from '../studio/sections';
import '../studio/project.css';

export default function AboutPage() {
  const root = useRef<HTMLElement>(null);
  useStudioMotion(root);
  return (
    <StudioPage rootRef={root}>
      <About page />
      <Toolkit />
      <Experiments />
      <Contact />
    </StudioPage>
  );
}
