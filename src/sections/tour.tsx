import { Plan } from '../components/plan';
import { photo, t } from '../lang';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { rooms } from '../content';
import { Icon } from '../components/ui';
import { HouseViewport } from '../components/house-viewport';
import { useGalleryOnly, tourScrollQuery, tourScrollRange } from '../hooks/tour-scroll';

const times = [
  [t('Rano', 'Morning'), 'M2 17h20M5 20h14M6 17a6 6 0 0 1 12 0M12 3v5m-2-2 2-3 2 3M3 9l2 2m16-2-2 2'],
  [
    t('Południe', 'Noon'),
    'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  ],
  [t('Wieczór', 'Evening'), 'M10 3A9.2 9.2 0 1 0 21 14 8.6 8.6 0 0 1 10 3ZM18 3v6m-3-3h6'],
];

export function Tour() {
  const [active, setActive] = useState(0);
  const compact = useGalleryOnly();
  const [mode, setGallery] = useState<boolean>();
  const preferGallery = useCallback(() => setGallery(true), []);
  const gallery = compact || mode;

  const [time, setTime] = useState(1);
  const [look, setLook] = useState(false);
  const [camera, setCamera] = useState([0, 0, 1]);
  const drag = useRef<number[]>([]);
  useEffect(() => {
    setCamera((c) => (c[0] === 0 && c[1] === 0 && c[2] === 1 ? c : [0, 0, 1]));
  }, [active, gallery, look]);
  const room = rooms[active];
  const previous = (active + rooms.length - 1) % rooms.length;
  const next = (active + 1) % rooms.length;
  const touch = useRef<{ x: number; y: number } | null>(null);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (compact) setLook(false);
  }, [compact]);

  const roomTap = useRef<{ pointer: number; index: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = section.current;
    if (
      gallery ||
      !el ||
      !matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches
    )
      return;
    let timer = 0;
    function wake() {
      if (!el) return;
      el.classList.remove('idle');
      clearTimeout(timer);
      timer = window.setTimeout(() => el.classList.add('idle'), 3800);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) wake();
    });
    observer.observe(el);
    const events = ['pointermove', 'pointerdown', 'keydown', 'focusin', 'wheel'];
    events.forEach((name) => el.addEventListener(name, wake, { passive: true }));
    return () => {
      clearTimeout(timer);
      el.classList.remove('idle');
      observer.disconnect();
      events.forEach((name) => el.removeEventListener(name, wake));
    };
  }, [gallery]);

  useEffect(() => {
    const scrollMode = window.matchMedia(tourScrollQuery);
    let frame = 0;

    function syncRoom() {
      if (!scrollMode.matches || !section.current || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!scrollMode.matches || !section.current) return;
        if (section.current.querySelector('.house-viewport[data-scene="live"]')) return;
        const { top, distance } = tourScrollRange(section.current);
        if (distance) {
          const room = Math.round((-top / distance) * (rooms.length - 1));
          setActive(Math.min(rooms.length - 1, Math.max(0, room)));
        }
      });
    }

    syncRoom();
    window.addEventListener('scroll', syncRoom, { passive: true });
    window.addEventListener('resize', syncRoom, { passive: true });
    scrollMode.addEventListener('change', syncRoom);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', syncRoom);
      window.removeEventListener('resize', syncRoom);
      scrollMode.removeEventListener('change', syncRoom);
    };
  }, []);

  function navigate(index: number) {
    if (section.current && window.matchMedia(tourScrollQuery).matches) {
      const { top, distance } = tourScrollRange(section.current);
      if (distance) {
        window.scrollTo({
          top: window.scrollY + top + (distance * index) / (rooms.length - 1),
          behavior: section.current.querySelector('[data-render="software"]') ? 'instant' : 'smooth',
        });
        return;
      }
    }
    setActive(index);
  }

  function onKey(event: KeyboardEvent<HTMLElement>) {
    if (event.target instanceof HTMLInputElement || event.altKey || event.ctrlKey || event.metaKey) return;
    if (look && event.key.startsWith('Arrow')) {
      event.preventDefault();
      const x = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
      const y = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown');
      setCamera(([a, b, z]) => [
        Math.max(-1.15, Math.min(1.15, a + 0.1 * x)),
        Math.max(-0.6, Math.min(0.48, b + 0.1 * y)),
        z,
      ]);
      return;
    }
    const destinations = { ArrowLeft: previous, ArrowRight: next, Home: 0, End: rooms.length - 1 };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    navigate(destinations[event.key as keyof typeof destinations]);
  }

  function onTouchEnd(event: TouchEvent) {
    const start = touch.current;
    touch.current = null;
    const end = event.changedTouches[0];
    if (!start || !end) return;
    const distance = end.clientX - start.x;
    if (Math.abs(distance) > 48 && Math.abs(distance) > Math.abs(end.clientY - start.y) * 1.4) {
      navigate(distance < 0 ? next : previous);
    }
  }

  return (
    <section
      ref={section}
      className="tour"
      id="spacer"
      aria-labelledby="tour-heading"
      tabIndex={-1}
      onKeyDown={onKey}
    >
      <div className="tour-shell">
        <div className="tour-header">
          <p className="micro">{compact ? t('Galeria', 'Gallery') : t('Spacer 3D', '3D tour')}</p>
          <h2 id="tour-heading">
            {t('Dom ', 'House ')}
            <em>{t('wśród drzew', 'among trees')}</em>
          </h2>
          <p className="tour-scroll-guide">
            <Icon name="down" />
            {t(' Przewijaj, aby przejść dalej', ' Scroll to explore')}
          </p>
        </div>
        {!compact && (
          <>
            <Plan active={active} navigate={navigate} />
            <a className="tour-skip" href="#materialy">
              {t('Pomiń spacer ', 'Skip tour ')}
              <Icon name="skip" />
            </a>
          </>
        )}
        <div
          className="tour-stage"
          onTouchStart={(event) => {
            const point = event.touches[0];
            touch.current = !look && point ? { x: point.clientX, y: point.clientY } : null;
          }}
          onTouchEnd={onTouchEnd}
          onTouchCancel={() => {
            touch.current = null;
          }}
        >
          {gallery ? (
            <picture>
              <source
                media="(max-width: 759px) and (orientation: portrait), (pointer: coarse) and (orientation: portrait)"
                srcSet={import.meta.env.BASE_URL + 'fotografie/cycles/mobile' + active + '.webp'}
              />
              <img
                className="room-poster"
                loading="lazy"
                decoding="async"
                src={photo(active, !compact)}
                alt={room.name}
              />
            </picture>
          ) : (
            <HouseViewport
              preferGallery={gallery === undefined ? preferGallery : undefined}
              room={active}
              onRoomChange={setActive}
              time={time}
              camera={camera}
            />
          )}
          {look && (
            <div
              className="pan"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = [e.clientX, e.clientY, camera[0], camera[1]];
              }}
              onPointerMove={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const [x, y, a, b] = drag.current;
                setCamera([
                  Math.max(-1.15, Math.min(1.15, a + (e.clientX - x) / 420)),
                  Math.max(-0.6, Math.min(0.48, b + (e.clientY - y) / 420)),
                  camera[2],
                ]);
              }}
            />
          )}
          {!compact && (
            <div className="tools">
              <button
                aria-pressed={!!gallery}
                onClick={() => {
                  setLook(false);
                  setGallery(!gallery);
                }}
              >
                {gallery ? t('Włącz 3D', 'Start 3D') : t('Galeria', 'Gallery')}
              </button>
              {!gallery && (
                <>
                  {times.map(([label, path], i) => (
                    <button
                      className="daytime"
                      key={i}
                      title={label}
                      aria-label={label}
                      aria-pressed={time === i}
                      onClick={() => setTime(i)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d={path} />
                      </svg>
                      <span>{label}</span>
                    </button>
                  ))}
                  <button aria-pressed={look} onClick={() => setLook(!look)}>
                    {look ? t('Zakończ', 'Done') : t('Rozejrzyj się', 'Look around')}
                  </button>
                  {look && (
                    <label>
                      {t('Przeciągnij lub użyj strzałek · Zoom', 'Drag or use arrows · Zoom')}
                      <input
                        type="range"
                        min="1"
                        max="2"
                        step=".05"
                        value={camera[2]}
                        onChange={(e) => setCamera([camera[0], camera[1], +e.target.value])}
                      />
                    </label>
                  )}
                </>
              )}
            </div>
          )}
          <div className="tour-caption">
            <div aria-live="polite" aria-atomic="true">
              <h3>{room.name}</h3>
              <p>{room.note}</p>
            </div>
            <div className="hall-caption">
              <h3>{t('Korytarz', 'Hallway')}</h3>
              <p>{t('Galeria grafik w świetle z ogrodu.', 'Prints lit by the garden window.')}</p>
            </div>
            <div className="tour-arrows">
              <button
                type="button"
                className="icon-button"
                aria-label={`${t('Poprzednie pomieszczenie', 'Previous room')}: ${rooms[previous].name}`}
                onClick={() => navigate(previous)}
              >
                <Icon name="left" />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label={`${t('Następne pomieszczenie', 'Next room')}: ${rooms[next].name}`}
                onClick={() => navigate(next)}
              >
                <Icon name="right" />
              </button>
            </div>
          </div>
        </div>
        <div className="tour-nav" role="group" aria-label={t('Wybierz pomieszczenie', 'Select room')}>
          <span className="room-line" style={{ transform: 'translateX(' + active * 100 + '%)' }} />
          {rooms.map(({ name }, index) => (
            <button
              type="button"
              key={name}
              onClick={() => navigate(index)}
              aria-pressed={index === active}
              onPointerDown={(event) => {
                if (event.pointerType === 'touch' && event.isPrimary) {
                  roomTap.current = { pointer: event.pointerId, index, x: event.clientX, y: event.clientY };
                }
              }}
              onPointerCancel={() => {
                roomTap.current = null;
              }}
              onPointerUp={(event) => {
                const start = roomTap.current;
                roomTap.current = null;
                if (
                  start?.pointer === event.pointerId &&
                  start.index === index &&
                  Math.hypot(event.clientX - start.x, event.clientY - start.y) < 12
                )
                  navigate(index);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
