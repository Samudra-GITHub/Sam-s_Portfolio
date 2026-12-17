import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { scrollToTarget } from '../lib/scroll';
import { StudioPage } from './StudioShell';
import { projects } from '../data/projects';
import { config } from '../data/config';
import { HOME_ZONES, useLeaves } from './useLeaves';
import Magnetic from '../components/core/Magnetic';
import { light, useStudioMotion } from './motion';
import { About, Contact, Experiments, Toolkit, Universe } from './sections';
import { Akasha, Building, Rinti } from './showcases';
import { Kinetic } from './Kinetic';
import { useReel } from './reel';

const W = `${import.meta.env.BASE_URL}world`;
const bySlug = (slug: string) => projects.find((p) => p.slug === slug)!;

/**
 * One screen in a project's stack. depth: how far it stands out of the stack, in px (the stack leans toward the pointer,
 * so the layers part); tilt: the angle it flies in from (motion.ts).
 */
function Screen({ src, alt, w = 1440, h = 900, tilt, depth = 0, className = '' }: { src: string; alt: string; w?: number; h?: number; tilt?: number; depth?: number; className?: string }) {
  return (
    <figure className={`st-screen ${className}`} data-tilt={tilt} data-depth={depth} {...light}>
      <img src={src} alt={alt} width={w} height={h} loading="lazy" decoding="async" />
    </figure>
  );
}

function Links({ github, live }: { github?: string; live?: string }) {
  return (
    <p className="st-links" data-r>
      {live && (
        <a href={live} target="_blank" rel="noreferrer">
          Live site <span aria-hidden="true">↗</span>
        </a>
      )}
      {github && (
        <a href={github} target="_blank" rel="noreferrer">
          Source <span aria-hidden="true">↗</span>
        </a>
      )}
    </p>
  );
}

/* ------------------------------------------------------------ the showcases */

function Tarang() {
  const p = bySlug('tarang');
  return (
    <article className="st-show st-tarang" data-ground="ink" data-reveal aria-labelledby="w-tarang">
      <div className="st-tarang__text">
        <p className="st-meta" data-r>{p.category} · {p.year}</p>
        <h3 id="w-tarang" className="st-show__name" data-r>{p.title}</h3>
        <p className="st-lead" data-r>{p.tagline}</p>
        <p className="st-body" data-r>{p.description}</p>
        <ul className="st-facts" data-r>
          {p.highlights.slice(0, 3).map((h) => <li key={h}>{h}</li>)}
        </ul>
        <p className="st-meta" data-r>{p.tech.join(' · ')}</p>
        <Links github={p.github} live={p.live} />
      </div>
      <div className="st-tarang__stage" data-stack>
        <Screen className="st-tarang__home" src={`${W}/tarang/home.webp`} alt="Tarang's home screen: the album 'Analog Hearts' with the floating player along the bottom" tilt={-10} />
        <Screen className="st-tarang__now" src={`${W}/tarang/now-playing.webp`} alt="Tarang's now-playing view with the record artwork and playback controls" tilt={8} depth={70} />
        <Screen className="st-tarang__stats" src={`${W}/tarang/stats.webp`} alt="Tarang's listening stats: top artists, albums, genres and time of day" tilt={-6} depth={140} />
      </div>
    </article>
  );
}

function Krama() {
  const p = bySlug('krama');
  return (
    <article className="st-show st-krama" data-ground="ink" data-reveal aria-labelledby="w-krama">
      <h3 id="w-krama" className="st-krama__word" data-r>{p.title}</h3>
      <div className="st-krama__stage" data-stack>
        <Screen className="st-krama__home" src={`${W}/krama/home.webp`} alt="Krama's home page: the Gati Runner drop, set like a magazine cover" tilt={9} depth={40} />
        <Screen className="st-krama__product" src={`${W}/krama/product.webp`} alt="Krama's product page for the Gati Runner, with sizes and add to cart" tilt={0} depth={120} />
        <Screen className="st-krama__shop" src={`${W}/krama/shop.webp`} alt="Krama's shop grid with colour and size filters" tilt={-9} depth={40} />
      </div>
      <div className="st-krama__text">
        <p className="st-meta" data-r>{p.category} · {p.role} · {p.year}</p>
        <p className="st-lead" data-r>{p.tagline}</p>
        <p className="st-body" data-r>{p.description}</p>
        <p className="st-meta" data-r>{p.tech.join(' · ')}</p>
        <Links github={p.github} />
      </div>
    </article>
  );
}

function Noir() {
  const p = bySlug('noir-cafe');
  return (
    <article className="st-show st-noir" data-ground="paper" data-reveal aria-labelledby="w-noir">
      <div className="st-noir__stage" data-stack>
        <Screen className="st-noir__menu" src={`${W}/noir/menu.webp`} alt="Noir Café's menu page: 'Made slowly. Served simply.' with the espresso list" tilt={-8} />
        <Screen className="st-noir__shop" src={`${W}/noir/shop.webp`} alt="Noir Café's shop page with brewing equipment" tilt={8} depth={110} />
      </div>
      <div className="st-noir__text">
        <p className="st-meta" data-r>{p.category} · {p.year}</p>
        <h3 id="w-noir" className="st-show__name" data-r>{p.title}</h3>
        <p className="st-lead" data-r>{p.tagline}</p>
        <p className="st-body" data-r>{p.description}</p>
        <ul className="st-facts" data-r>
          {p.highlights.slice(0, 2).map((h) => <li key={h}>{h}</li>)}
        </ul>
        <Links github={p.github} />
      </div>
    </article>
  );
}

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


      <section className="st-hero" aria-labelledby="st-name">
        <h1 id="st-name" className="st-name" aria-label="Samudra Kar, designer and developer">
          {/* the sculpture (SculptureStage) stands large behind this row, then tucks into the corner as the page scrolls */}
          <span className="st-name__row" data-sculpt="hero" aria-hidden="true">
            <span className="st-clip"><span data-line>Samudra</span></span>
            <span className="st-clip"><span data-line>Kar</span></span>
          </span>
          <span className="st-role" aria-hidden="true">
            <span className="st-clip"><span data-line>Designer &amp; Developer</span></span>
          </span>
        </h1>
        <div className="st-hero__foot">
          <p className="st-meta" data-fade>
            Creative coding · AI interfaces · Web
            <br />
            Work from 2023 to 2026
          </p>
          <p className="st-hero__line" data-fade>
            I design and build interactive interfaces, web experiences and AI tools that feel like objects you could pick up.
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

      <section id="work" className="st-work" aria-labelledby="st-work-title">
        <div className="st-work__head" data-reveal>
          <Kinetic as="h2" id="st-work-title" className="st-title" mode="whip" text="Selected work" />
          <p className="st-lead" data-r>Music, research, satellites, sneakers and coffee, each designed and built end to end.</p>
        </div>
        {/* the ground turns graphite or ivory as each project takes the screen (useGround) */}
        <Tarang />
        <Akasha />
        <Krama />
        <Noir />
        <Rinti />
      </section>

      <Universe />
      <About />
      <Experiments />
      <Toolkit />
      <Contact />
    </StudioPage>
  );
}
