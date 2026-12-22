import { TourLabel } from '../components/ui';
import { t } from '../lang';
import { useEffect, useRef, useState } from 'react';
import { Header, Icon } from '../components/ui';

export function Hero() {
  const hero = useRef<HTMLElement>(null);
  const [intro, setIntro] = useState<'waiting' | 'playing' | null>('waiting');
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    const section = hero.current!;
    const visual = section.querySelector<HTMLElement>('.hero-visual')!;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const pointer = matchMedia('(hover: hover) and (pointer: fine)');
    let disposed = false;

    if (motion.matches && window.scrollY === 0) {
      const images = Array.from(visual.querySelectorAll('img'));
      Promise.all(images.map((image) => image.decode()))
        .then(() => {
          if (!disposed) setIntro((current) => current && 'playing');
        })
        .catch(() => {
          if (!disposed) setIntro(null);
        });
    } else {
      setIntro(null);
    }

    function reset() {
      visual.removeAttribute('data-scan');
      visual.style.removeProperty('--x');
      visual.style.removeProperty('--y');
    }
    function move(event: PointerEvent) {
      if (!motion.matches || !pointer.matches || event.pointerType !== 'mouse') return;
      const box = visual.getBoundingClientRect();
      visual.style.setProperty('--mx', event.clientX - box.left + 'px');
      visual.style.setProperty('--my', event.clientY - box.top + 'px');
      visual.toggleAttribute('data-scan', !(event.target as Element).closest('button,a'));
      visual.style.setProperty('--x', (event.clientX - box.left - box.width / 2) * -0.026 + 'px');
      visual.style.setProperty('--y', (event.clientY - box.top - box.height / 2) * -0.026 + 'px');
    }
    section.addEventListener('pointerdown', move);
    section.addEventListener('pointermove', move);
    section.addEventListener('pointerleave', reset);
    return () => {
      disposed = true;
      section.removeEventListener('pointerdown', move);
      section.removeEventListener('pointermove', move);
      section.removeEventListener('pointerleave', reset);
    };
  }, []);
  const dir = import.meta.env.BASE_URL + 'fotografie/';
  return (
    <section ref={hero} className="hero-scroll" aria-labelledby="hero-heading" data-drawing={drawing}>
      <div className="hero">
        <div className="hero-visual" data-intro={intro ?? undefined}>
          <img
            src={dir + 'jadalnia-1920.webp'}
            srcSet={dir + 'jadalnia-1024.webp 1024w, ' + dir + 'jadalnia-1920.webp 1920w'}
            sizes="(orientation: portrait) 156svh, 100vw"
            fetchPriority="high"
            alt={t(
              'Jadalnia z oliwkowymi krzesłami i przeszkleniem wychodzącym na ogród',
              'Dining room with olive chairs facing the garden',
            )}
          />
          <img className="scanner" alt="" src={dir + 'jadalnia-rysunek.svg'} />
          <img
            className="blueprint"
            fetchPriority="high"
            onAnimationEnd={() => setIntro(null)}
            src={dir + 'jadalnia-rysunek.svg'}
            alt=""
          />
        </div>
        <div className="hero-shade" />
        <Header />
        <div className="hero-content">
          <p className="micro">{t('Architektura wnętrz', 'Interior architecture')}</p>
          <h1 id="hero-heading">
            Cichy
            <br />
            <em>Atelier</em>
          </h1>
          <a className="entry-link" href="#spacer">
            <span>
              <Icon name="right" />
            </span>
            <TourLabel />
          </a>
        </div>
        <div className="hero-footer">
          <a className="scroll-link" href="#studio">
            <Icon name="down" />
            <span>{t('O pracowni', 'The studio')}</span>
          </a>
          <button
            type="button"
            className="reveal-drawing"
            onClick={() => {
              setIntro(null);
              setDrawing(!drawing);
            }}
            aria-pressed={drawing}
          >
            <svg viewBox="0 0 36 28" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M1 2H35V26H1ZM18 0V28M1 10L9 6L18 11V23L9 19L1 22M9 6V19M21 5H32V23H21Z" />
              <path d="M21 5H32V23H21Z" fill="currentColor" />
            </svg>
            {drawing ? t('Pokaż wnętrze', 'Show interior') : t('Pokaż rysunek', 'Show drawing')}
          </button>
        </div>
      </div>
    </section>
  );
}
