import { compactSceneQuery } from '../hooks/tour-scroll';
import { photo, t } from '../lang';
import { useEffect, useRef } from 'react';
import type { registerViewport } from '../three/viewer';

export function HouseViewport({
  room,
  onRoomChange,
  time,
  camera,
  preferGallery,
}: {
  preferGallery?: () => void;
  time: number;
  camera: number[];
  room: number;
  onRoomChange?: (room: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const viewport = useRef<ReturnType<typeof registerViewport> | undefined>(undefined);
  const controls = useRef({ time, camera });
  useEffect(() => {
    controls.current = { time, camera };
    viewport.current?.lighting(time);
    viewport.current?.look(camera[0], camera[1], camera[2]);
  }, [time, camera]);
  const latestRoom = useRef(room);

  useEffect(() => {
    latestRoom.current = room;
    viewport.current?.select(room);
  }, [room]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let disposed = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.05) return;
        observer.disconnect();
        import('../three/viewer')
          .then(({ registerViewport }) => {
            if (disposed) return;
            viewport.current = registerViewport(element, latestRoom.current, onRoomChange, preferGallery);
            const { time, camera } = controls.current;
            viewport.current.lighting(time);
            viewport.current.look(camera[0], camera[1], camera[2]);
          })
          .catch(() => {
            if (!disposed) element.dataset.scene = 'failed';
          });
      },
      { rootMargin: '0px 0px 480px', threshold: 0.05 },
    );
    observer.observe(element);

    return () => {
      disposed = true;
      observer.disconnect();
      viewport.current?.dispose();
      viewport.current = undefined;
    };
  }, [onRoomChange, preferGallery]);

  return (
    <div ref={host} className="house-viewport">
      <picture>
        <source media={compactSceneQuery} srcSet={photo(room)} />
        <img
          className="room-poster"
          loading="lazy"
          src={import.meta.env.BASE_URL + 'fotografie/view' + room + '.webp'}
          alt=""
        />
      </picture>
      <div className="scene-loading" role="status">
        <span>{t('Ładowanie sceny 3D', 'Loading the 3D tour')}</span>
        <span className="scene-loading-track" aria-hidden="true" />
      </div>
      <p className="scene-error" role="status">
        {t('Tryb zdjęć · 3D niedostępne', 'Gallery · 3D unavailable')}
      </p>
      <p className="scene-no-script">
        {t('Włącz JavaScript, aby zobaczyć scenę 3D.', 'Enable JavaScript for the 3D tour.')}
      </p>
    </div>
  );
}
