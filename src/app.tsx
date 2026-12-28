import { useEffect, useRef } from 'react';
import { projects } from './content';
import { slug, t } from './lang';
import { Brand, Icon } from './components/ui';
import { Study, Portfolio } from './sections/portfolio';
import { Hero } from './sections/hero';
import { Tour } from './sections/tour';
import { Contact } from './sections/contact';
import { Studio } from './sections/studio';
import { Services } from './sections/services';
import { Process } from './sections/process';
import { Materials } from './sections/materials';

function useStudioReveal() {
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = panel.current!;
    const motion = matchMedia(
      '(prefers-reduced-motion: no-preference) and (min-width:760px) and (pointer:fine)',
    );
    let distance = 1;
    let start = 0;
    let target = 0;
    let current = 0;
    let direction = 0;
    let frame = 0;
    let previous = 0;

    function draw(time: number) {
      const dt = Math.min(64, time - previous);
      previous = time;
      current += (target - current) * (1 - Math.exp(-dt / 78));
      if (Math.abs(target - current) < 0.25) current = target;
      element.style.setProperty('--reveal', String(current / distance));
      frame = current === target ? 0 : requestAnimationFrame(draw);
    }

    function scroll() {
      if (!motion.matches) return;
      const next = Math.max(0, Math.min(distance, window.scrollY - start));
      if (next === target) return;
      const delta = next - target;
      // Ignore tiny reversals from trackpad momentum.
      if (next > 0 && next < distance && direction * delta < 0 && Math.abs(delta) < 7) return;
      direction = Math.sign(delta);
      target = next;
      if (!frame) {
        previous = performance.now();
        frame = requestAnimationFrame(draw);
      }
    }

    function measure() {
      cancelAnimationFrame(frame);
      frame = direction = 0;
      const hero = element.previousElementSibling!;
      const box = hero.getBoundingClientRect();
      distance = box.height;
      start = element.getBoundingClientRect().top + window.scrollY - distance;
      target = current = Math.max(0, Math.min(distance, window.scrollY - start));
      element.style.setProperty('--reveal', String(current / distance));
      element.toggleAttribute('data-panels', motion.matches);
    }

    const resize = new ResizeObserver(measure);
    function syncMotion() {
      if (motion.matches) {
        resize.observe(element.previousElementSibling!);
        measure();
        window.addEventListener('scroll', scroll, { passive: true });
      } else {
        cancelAnimationFrame(frame);
        resize.disconnect();
        element.removeAttribute('data-panels');
        window.removeEventListener('scroll', scroll);
      }
    }
    syncMotion();
    motion.addEventListener('change', syncMotion);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      motion.removeEventListener('change', syncMotion);
      window.removeEventListener('scroll', scroll);
    };
  }, []);

  return panel;
}

export function App() {
  const index = projects.findIndex((p) => p.id === slug);
  return index < 0 ? <Home /> : <Study index={index} />;
}

function Home() {
  const panel = useStudioReveal();
  const site = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = footer.current!;
    let frame = 0;
    let x = 0,
      y = 0;
    function update() {
      frame = 0;
      el.style.setProperty(
        '--beam',
        (100 * x) / document.documentElement.clientWidth + '% ' + (100 * y) / window.innerHeight + '%',
      );
    }
    function track(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    }
    window.addEventListener('pointermove', track, { passive: true, capture: true });
    return () => {
      window.removeEventListener('pointermove', track, true);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const root = site.current!;
    const target = document.getElementById(location.hash.slice(1));
    if (target && !window.scrollY) target.scrollIntoView({ behavior: 'instant' });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.classList.add('revealed');
          observer.unobserve(target);
        }
      },
      { rootMargin: '0px 0px -4% 0px' },
    );
    root.querySelectorAll('[data-reveal], [data-mask]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={site}>
      <a className="skip" href="#tresc">
        {t('Przejdź do treści', 'Skip to content')}
      </a>
      <button
        hidden
        className="return-menu"
        onClick={() => document.querySelector<HTMLButtonElement>('.mobile-menu')?.click()}
      >
        <Icon name="menu" /> Menu
      </button>
      <main id="tresc" tabIndex={-1}>
        <div className="opening" id="start" tabIndex={-1}>
          <Hero />
          <section
            ref={panel}
            className="studio-panel"
            id="studio"
            aria-labelledby="studio-heading"
            tabIndex={-1}
          >
            <div className="studio-sheet">
              <Studio />
            </div>
          </section>
        </div>
        <Portfolio />
        <Tour />
        <Materials />
        <Services />
        <Process />
        <Contact />
      </main>
      <footer className="footer" ref={footer}>
        <a className="signature" href="#start">
          Cichy <em>Atelier</em>
        </a>
        <Brand />
        <p>
          {t('Projekt koncepcyjny · ', 'Concept project · ')}
          <a href="https://github.com/piotrekkk220">
            Piotr Okonek <Icon name="external" />
          </a>
        </p>
        <a className="back-top" href="#start">
          {t('Do góry ', 'Back to top ')}
          <Icon name="up" />
        </a>
      </footer>
    </div>
  );
}
