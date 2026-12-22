import { useRef, useState } from 'react';
import { projects, rooms } from '../content';
import { home, photo, projectUrl, switchLang, t } from '../lang';
import { Plan } from '../components/plan';
import { Icon, TextLink } from '../components/ui';

const captions = [
  ...rooms.map((r) => r.name),
  t('Przy kominku', 'By the fire'),
  t('Stolik z orzecha', 'Walnut table'),
  t('Blat roboczy', 'Work surface'),
  t('Światło na kamieniu', 'Light on stone'),
  t('Kącik kawowy', 'Coffee corner'),
  t('Stół przy oknie', 'Window table'),
  t('Wyspa', 'Island'),
  t('Kolacja', 'Dinner'),
  t('Zagłówek', 'Headboard'),
  t('Fotel do czytania', 'Reading chair'),
  t('Światło nocne', 'Bedside light'),
  t('Kąpiel', 'Bath'),
  t('Umywalka', 'Vanity'),
  t('Wieczór', 'Evening'),
];

export function Portfolio() {
  return (
    <section className="portfolio wrap" id="portfolio" tabIndex={-1}>
      <div className="portfolio-heading section-heading" data-reveal>
        <div>
          <p className="micro">{t('Projekty', 'Projects')}</p>
          <h2>
            {t('Wybrane', 'Selected')} <em>{t('wnętrza.', 'interiors.')}</em>
          </h2>
        </div>
        <p>
          {t(
            'Jeden dom, trzy spojrzenia. Od układu pomieszczeń po światło przy łóżku.',
            'One house, three perspectives. From the floor plan to the light beside the bed.',
          )}
        </p>
      </div>
      <div className="project-grid">
        {projects.map(({ title, id, category, views }) => (
          <article key={id} className="project">
            <a href={projectUrl(id)} className="project-button">
              <span className="project-media" data-mask>
                <img src={photo(views[0])} loading="lazy" alt="" />
              </span>
              <span className="project-caption">
                <span>
                  <span className="project-name">{title}</span>
                  <span className="project-category">{category}</span>
                </span>
                <span className="project-icon">
                  <Icon name="chevron" />
                </span>
              </span>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Study({ index }: { index: number }) {
  const { title, category, copy, views } = projects[index];
  const next = projects[(index + 1) % projects.length];
  const [room, setRoom] = useState(index);
  const modal = useRef<HTMLDialogElement>(null);
  const start = useRef(0);
  const [selected, show] = useState<number | null>(null);
  const slide = selected ?? 0;
  const move = (step: number) => show((i) => ((i ?? 0) + step + views.length) % views.length);
  return (
    <main className="study wrap">
      <nav>
        <TextLink href={home + '#portfolio'}>{t('Wszystkie projekty', 'All projects')}</TextLink>
        <a href={switchLang}>{t('EN', 'PL')}</a>
      </nav>
      <header>
        <div>
          <p className="micro">
            {category} · {t('Koncepcja', 'Concept')} · 2026
          </p>
          <h1>{title}</h1>
        </div>
        <p>{copy}</p>
      </header>
      <div className="plates">
        {views.map((v, i) => (
          <figure key={v}>
            <button
              onClick={() => {
                show(i);
                modal.current?.showModal();
              }}
              aria-label={t('Powiększ', 'Enlarge') + ' · ' + captions[v]}
            >
              <img
                width="1600"
                height="1000"
                loading={i ? 'lazy' : 'eager'}
                src={photo(v)}
                srcSet={
                  photo(v) + ' 1080w, ' + photo(v, true) + ([0, 10, 12].includes(v) ? ' 3840w' : ' 1920w')
                }
                sizes={i % 3 ? '(max-width:700px) 100vw, 45vw' : '90vw'}
                alt={captions[v]}
              />
            </button>
            <figcaption>{captions[v]}</figcaption>
          </figure>
        ))}
      </div>
      <dialog
        onClose={() => show(null)}
        className="print-view"
        ref={modal}
        aria-label={title}
        onClick={(e) => {
          if (e.target === modal.current) modal.current.close();
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1);
          if (e.key === 'ArrowLeft') move(-1);
        }}
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const delta = start.current - e.changedTouches[0].clientX;
          if (Math.abs(delta) > 50) move(Math.sign(delta));
        }}
      >
        {selected !== null && (
          <img
            key={slide}
            src={photo(views[slide], true)}
            alt={captions[views[slide]]}
            onLoad={(e) => e.currentTarget.classList.add('ready')}
          />
        )}
        <nav>
          <button aria-label={t('Wstecz', 'Previous')} onClick={() => move(-1)}>
            <Icon name="left" />
          </button>
          <span aria-live="polite">{captions[views[slide]]}</span>
          <button aria-label={t('Dalej', 'Next')} onClick={() => move(1)}>
            <Icon name="right" />
          </button>
          <button onClick={() => modal.current?.close()}>{t('Zamknij', 'Close')}</button>
        </nav>
      </dialog>
      <section className="plan">
        <div>
          <p className="micro">{t('Wybierz pokój na rzucie', 'Select a room on the plan')}</p>
          <Plan active={room} navigate={setRoom} />
          <h2 aria-live="polite">{rooms[room].name}</h2>
          <p>7.40 × 7.25 m</p>
          <TextLink href={home + '#spacer'}>{t('Spacer po domu', 'Tour the house')}</TextLink>
        </div>
        <img key={room} src={photo(room)} alt={rooms[room].note} loading="lazy" />
      </section>
      <a className="next" href={projectUrl(next.id)}>
        <span className="micro">{t('Następny projekt', 'Next project')}</span>
        <h2>
          {next.title} <Icon name="right" />
        </h2>
      </a>
    </main>
  );
}
