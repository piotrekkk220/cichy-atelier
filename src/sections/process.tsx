import { useEffect, useRef, useState } from 'react';
import { t } from '../lang';
import { process } from '../content';
import { Icon } from '../components/ui';

function stopAtProcess(section: HTMLElement) {
  let target: number | undefined;
  let previousY = scrollY;
  let holding = false;
  let timer = 0;
  let touching = false;

  function reset() {
    clearTimeout(timer);
    target = undefined;
    holding = false;
    touching = false;
  }

  function arm(start: number) {
    reset();
    const top = scrollY + section.getBoundingClientRect().top;
    if (top > start + 1) target = top;
  }

  function expire() {
    clearTimeout(timer);
    timer = window.setTimeout(reset, 160);
  }

  function touchStart(event: TouchEvent) {
    if (event.touches.length !== 1) return reset();
    arm(scrollY);
    touching = true;
  }

  function touchEnd() {
    touching = false;
    expire();
  }

  function wheel(event: WheelEvent) {
    if (event.ctrlKey || event.deltaY <= 0) return reset();
    if (target === undefined) arm(previousY);
    if (target !== undefined) expire();
  }

  function scroll() {
    previousY = scrollY;
    if (target === undefined) return;
    if (!touching) expire();
    if (scrollY >= target) holding = true;
    if (holding && Math.abs(scrollY - target) > 0.5) {
      window.scrollTo({ top: target, behavior: 'instant' });
    }
  }

  window.addEventListener('touchstart', touchStart, { passive: true });
  window.addEventListener('touchend', touchEnd, { passive: true });
  window.addEventListener('touchcancel', reset);
  window.addEventListener('wheel', wheel, { passive: true });
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('keydown', reset);
  window.addEventListener('click', reset, true);
  return () => {
    reset();
    window.removeEventListener('touchstart', touchStart);
    window.removeEventListener('touchend', touchEnd);
    window.removeEventListener('touchcancel', reset);
    window.removeEventListener('wheel', wheel);
    window.removeEventListener('scroll', scroll);
    window.removeEventListener('keydown', reset);
    window.removeEventListener('click', reset, true);
  };
}

export function Process() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const last = process.length - 1;

  useEffect(() => stopAtProcess(section.current!), []);

  useEffect(() => {
    const node = section.current!;
    const shell = node.firstElementChild as HTMLElement;
    let frame = 0;
    function update() {
      frame = 0;
      const { top, height } = node.getBoundingClientRect();
      const distance = height - shell.offsetHeight;
      if (distance > 1) setActive(Math.min(last, Math.max(0, Math.round((-top * last) / distance))));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    observer.observe(shell);
    window.addEventListener('scroll', schedule, { passive: true });
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
    };
  }, [last]);

  function go(index: number) {
    const node = section.current!;
    const distance = node.offsetHeight - (node.firstElementChild as HTMLElement).offsetHeight;
    if (distance <= 1) setActive(index);
    else
      window.scrollTo({
        top: window.scrollY + node.getBoundingClientRect().top + (distance * index) / last,
        behavior: 'smooth',
      });
  }

  return (
    <section ref={section} className="process" id="proces" aria-labelledby="process-heading" tabIndex={-1}>
      <div className="process-shell">
        <div className="wrap">
          <p className="micro">{t('Jak pracujemy', 'How we work')}</p>
          <h2 id="process-heading">
            {t('Od rozmowy ', 'From words ')}
            <em>{t('do wnętrza.', 'to space.')}</em>
          </h2>
          <div className="stage-window" aria-live="polite">
            <div className="stage-track" style={{ transform: 'translateX(-' + active * 100 + '%)' }}>
              {process.map(({ title, copy }, index) => (
                <article className="stage" key={title} aria-hidden={active !== index}>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
          </div>
          <div className="stage-controls">
            <button
              type="button"
              className="icon-button"
              disabled={!active}
              onClick={() => go(active - 1)}
              aria-label={t('Poprzedni etap', 'Previous stage')}
            >
              <Icon name="left" />
            </button>
            <button
              type="button"
              className="icon-button"
              disabled={active === last}
              onClick={() => go(active + 1)}
              aria-label={t('Następny etap', 'Next stage')}
            >
              <Icon name="right" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
