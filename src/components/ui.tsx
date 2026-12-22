import { useGalleryOnly } from '../hooks/tour-scroll';
import { t, frame, switchLang } from '../lang';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { links } from '../content';

const widePhotos = new Set(['salon', 'sypialnia']);

export function Photo({
  name,
  alt,
  className,
  priority = false,
  sizes = '100vw',
}: {
  name: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const root = `${import.meta.env.BASE_URL}fotografie/${name}`;
  const wide = widePhotos.has(name);
  return (
    <img
      className={className}
      src={wide ? `${root}.webp` : `${root}-1024.webp`}
      srcSet={`${root}-640.webp 640w, ${root}-1024.webp 1024w${wide ? `, ${root}.webp 1600w` : ''}`}
      sizes={sizes}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'low'}
      decoding="async"
    />
  );
}

export function Icon({
  name,
}: {
  name:
    | 'down'
    | 'up'
    | 'chevron'
    | 'mail'
    | 'send'
    | 'left'
    | 'right'
    | 'external'
    | 'skip'
    | 'close'
    | 'plus'
    | 'menu';
}) {
  const paths = {
    up: 'M12 21V4m-6 6 6-6 6 6',
    chevron: 'm9 6 6 6-6 6',
    mail: 'M3 6h18v12H3zM3 6l9 7 9-7',
    send: 'M22 2 9.5 14.5M22 2l-8 20-4.5-7.5L2 10 22 2Z',
    down: 'M12 3v17m-6-6 6 6 6-6',
    left: 'M20 12H4m6-6-6 6 6 6',
    right: 'M4 12h16m-6-6 6 6-6 6',
    external: 'M12 5H4V20H19V12M11 13L21 3M14 3H21V10',
    skip: 'M4 5L12 13L20 5M4 18H20',
    close: 'm6 6 12 12M18 6 6 18',
    plus: 'M12 4v16M4 12h16',
    menu: 'M3 6h18M3 12h18M3 18h18',
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'menu' ? 1.8 : 1.15}
      strokeLinecap={name === 'menu' ? 'round' : undefined}
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function Brand() {
  return (
    <a
      className="brand"
      href="#start"
      aria-label={t('Cichy Atelier - początek strony', 'Cichy Atelier - Home')}
    >
      <svg viewBox="0 0 54 44" fill="none" stroke="currentColor" strokeWidth="1.55" aria-hidden="true">
        <path d="M2 42V2H52V42ZM10 42V8H44V42M18 42V14H36V42M26 42V20H28V42" />
      </svg>
      <span>
        Cichy <em>Atelier</em>
      </span>
    </a>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="text-link" href={href}>
      {children}
      <Icon name={href.startsWith('#') ? 'down' : 'left'} />
    </a>
  );
}

export function ChangingImage({ src }: { src: string }) {
  const [images, setImages] = useState([src]);
  useEffect(() => {
    if (images[0] === src) return;
    const next = new Image();
    let active = true;
    next.src = src;
    next
      .decode()
      .then(() => {
        if (active) setImages([src, images[0]]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [src, images]);
  return (
    <>
      {images.map((url, i) => (
        <img
          loading="lazy"
          decoding="auto"
          key={url}
          className={i ? 'previous-image' : 'current-image'}
          alt=""
          src={url}
        />
      ))}
    </>
  );
}

export function Header() {
  const menu = useRef<HTMLDialogElement>(null);
  const menuId = useId();
  const [menuOpen, setMenuOpen] = useState(false);

  const [preview, setPreview] = useState(0);
  useEffect(() => {
    const trigger = document.querySelector<HTMLButtonElement>('.return-menu')!;
    let previous = scrollY;
    function update() {
      if (Math.abs(scrollY - previous) < 12 && scrollY > 100) return;
      trigger.hidden = scrollY < innerHeight * 0.8 || scrollY > previous;
      previous = scrollY;
    }
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  function navigate(event: React.MouseEvent<HTMLAnchorElement>) {
    const target = document.querySelector<HTMLElement>(event.currentTarget.hash);
    menu.current?.close();
    target?.focus({ preventScroll: true });
  }

  return (
    <header className="header">
      <Brand />
      <nav className="desktop-nav" aria-label={t('Menu główne', 'Main menu')}>
        {links.map(({ href, label }) => (
          <a key={href} href={href}>
            {href === '#spacer' ? <TourLabel /> : label}
          </a>
        ))}
      </nav>
      <div className="nav-end">
        <a href={switchLang}>{t('EN', 'PL')}</a>
        <a className="header-contact" href="#kontakt">
          {t('Kontakt ', 'Contact ')}
          <Icon name="mail" />
        </a>
      </div>
      <button
        className="mobile-menu"
        type="button"
        aria-label={t('Otwórz menu', 'Open menu')}
        aria-haspopup="dialog"
        aria-controls={menuId}
        aria-expanded={menuOpen}
        onClick={() => {
          menu.current?.showModal();
          setMenuOpen(true);
        }}
      >
        <Icon name="menu" />
        <span>Menu</span>
      </button>
      <dialog
        ref={menu}
        id={menuId}
        className="menu-dialog"
        aria-label={t('Menu główne', 'Main menu')}
        onCancel={() => setMenuOpen(false)}
        onClose={() => setMenuOpen(false)}
      >
        {menuOpen && (
          <div className="preview">
            <ChangingImage src={frame([4, 0, 3, 5, 8, 7, 17][preview])} />
          </div>
        )}
        <div className="menu-top">
          <span className="brand" aria-hidden="true">
            CICHY /<br />
            ATELIER
          </span>
          <button
            type="button"
            className="icon-button mobile-menu-close"
            autoFocus
            aria-label={t('Zamknij menu', 'Close menu')}
            onClick={() => menu.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label={t('Nawigacja mobilna', 'Navigation')}>
          {[...links, { href: '#kontakt', label: t('Kontakt', 'Contact') }].map(({ href, label }, i) => (
            <a
              key={href}
              href={href}
              onFocus={() => setPreview(i)}
              onPointerEnter={() => setPreview(i)}
              onClick={navigate}
            >
              {href === '#spacer' ? <TourLabel /> : label}
            </a>
          ))}
        </nav>
      </dialog>
    </header>
  );
}

export function TourLabel() {
  return useGalleryOnly() ? t('Galeria', 'Gallery') : t('Spacer 3D', '3D tour');
}
