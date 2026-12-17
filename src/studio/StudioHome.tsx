import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { scrollToTarget } from '../lib/scroll';
import { StudioPage } from './StudioShell';
import { projects } from '../data/projects';
import { config } from '../data/config';
import { HOME_ZONES, useLeaves } from './useLeaves';
import Magnetic from '../components/core/Magnetic';
import { useStudioMotion } from './motion';
import { About, Contact, Experiments, Toolkit, Universe } from './sections';
import { Building } from './showcases';
import { CardField } from './CardField';
import { Kinetic } from './Kinetic';
import { useReel } from './reel';
import { Notes } from './Annotation';

const bySlug = (slug: string) => projects.find((p) => p.slug === slug)!;

// the five projects the home page leads with
const SELECTED = ['tarang', 'akasha-lens', 'krama', 'noir-cafe', 'rinti-ai'].map(bySlug);

/* ------------------------------------------------------------ the page */

export default function StudioHome() {
  const root = useRef<HTMLElement>(null);
  const leafCanvas = useLeaves(root, HOME_ZONES);
  useStudioMotion(root);
  useReel(root);
  // arriving from another page with a section in the address (/#about): go there once the page has laid out
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const t = window.setTimeout(() => scrollToTarget(hash, { immediate: true }), 120);
    return () => window.clearTimeout(t);
  }, [hash]);

  return (
    <StudioPage rootRef={root}>
      <canvas ref={leafCanvas} className="st-leaves" aria-hidden="true" />


      <section className="st-hero cr-hero" aria-labelledby="st-name">
        {/* where the sculpture stands: oversized and cut off by the right edge (SculptureStage reads this box) */}
        <div className="cr-hero__form" data-sculpt="hero" aria-hidden="true">
          <Notes
            className="is-on"
            notes={[
              { label: 'The material: chrome', x: 22, y: 26, to: 'left', reach: 56 },
              { label: 'Follows you through the studio', x: 16, y: 76, to: 'down', reach: 40 },
            ]}
          />
        </div>
        <h1 id="st-name" className="cr-hero__title">
          <span className="cr-hero__who" data-fade>
            Samudra Kar <span>Designer &amp; developer</span>
          </span>
          <span className="st-clip"><span data-line>Digital spaces</span></span>{' '}
          <span className="st-clip"><span data-line>that feel <em>physical.</em></span></span>
        </h1>
        <div className="cr-hero__foot">
          <p className="cr-hero__line" data-fade>
            I design and build interactive interfaces, web experiences and AI tools that feel like objects you could pick up.
          </p>
          <p className="st-meta cr-hero__meta" data-fade>
            Creative coding · AI interfaces · Web
            <br />
            Work from 2023 to 2026
          </p>
          <span data-fade>
            <Magnetic>
              <a className="st-button" href="#work">
                See selected work <span aria-hidden="true">↓</span>
              </a>
            </Magnetic>
          </span>
        </div>
      </section>

      <section className="st-intro" data-reveal aria-labelledby="st-approach">
        <div className="st-intro__text">
          <Kinetic as="h2" id="st-approach" className="st-title" text="Precision, with play." />
          <p className="st-statement" data-r>
            I&rsquo;m a designer, developer and student. I build digital spaces that feel physical: interfaces with weight, motion that explains what just
            happened, and AI tools you can actually read.
          </p>
          <dl className="st-notes" data-r>
            <dt>Now building</dt><dd>{config.personal.currentlyBuilding}</dd>
            <dt>Learning</dt><dd>{config.about.learning.replace(/^Deepening my knowledge in /, '').replace(/\.$/, '')}</dd>
            <dt>Experimenting</dt><dd>{config.about.experimenting.replace(/\.$/, '')}</dd>
          </dl>
        </div>
      </section>

      <Building />

      <CardField
        id="work"
        list={SELECTED}
        title="Selected work"
        lead="Music, research, satellites, sneakers and coffee, each designed and built end to end."
        more
      />

      <Universe />
      <About />
      <Experiments />
      <Toolkit />
      <Contact />
    </StudioPage>
  );
}
