import { useId, useRef, useState, type ReactNode } from 'react'
import { links } from './content'

const widePhotos = new Set(['salon'])

export function Photo({ name, alt, className, priority = false, sizes = '100vw' }: {
  name: string
  alt: string
  className?: string
  priority?: boolean
  sizes?: string
}) {
  const root = `${import.meta.env.BASE_URL}fotografie/${name}`
  const wide = widePhotos.has(name)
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
  )

}

export function Icon({ name }: { name: 'down' | 'up' | 'chevron' | 'download' | 'mail' | 'send' | 'left' | 'right' | 'diagonal' | 'close' | 'plus' | 'menu' }) {
  const paths = {
    up: 'M12 21V4m-6 6 6-6 6 6',
    chevron: 'm9 6 6 6-6 6',
    download: 'M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4',
    mail: 'M3 6h18v12H3zM3 6l9 7 9-7',
    send: 'M22 2 9.5 14.5M22 2l-8 20-4.5-7.5L2 10 22 2Z',
    down: 'M12 3v17m-6-6 6 6 6-6',
    left: 'M20 12H4m6-6-6 6 6 6',
    right: 'M4 12h16m-6-6 6 6-6 6',
    diagonal: 'M5 19 19 5M8 5h11v11',
    close: 'm6 6 12 12M18 6 6 18',
    plus: 'M12 4v16M4 12h16',
    menu: 'M3 6h18M3 12h18M3 18h18',
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'menu' ? 1.8 : 1.15} strokeLinecap={name === 'menu' ? 'round' : undefined} aria-hidden="true"><path d={paths[name]} /></svg>
}

export function Brand() {
  return <a className="brand" href="#start" aria-label="Cichy Atelier — początek strony">CICHY /<br />ATELIER</a>
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <a className="text-link" href={href}>{children}<Icon name="diagonal" /></a>
}

export function Header() {
  const menu = useRef<HTMLDialogElement>(null)
  const menuId = useId()
  const [menuOpen, setMenuOpen] = useState(false)

  function navigate(event: React.MouseEvent<HTMLAnchorElement>) {
    const target = document.querySelector<HTMLElement>(event.currentTarget.hash)
    menu.current?.close()
    target?.focus({ preventScroll: true })
  }

  return (
    <header className="header">
      <Brand />
      <nav className="desktop-nav" aria-label="Menu główne">
        {links.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
      </nav>
      <a className="header-contact" href="#kontakt">Porozmawiajmy</a>
      <button className="mobile-menu" type="button" aria-label="Otwórz menu" aria-haspopup="dialog"
        aria-controls={menuId} aria-expanded={menuOpen} onClick={() => {
          menu.current?.showModal()
          setMenuOpen(true)
        }}>
        <Icon name="menu" /><span>Menu</span>
      </button>
      <dialog ref={menu} id={menuId} className="menu-dialog" aria-label="Menu główne" onCancel={() => setMenuOpen(false)} onClose={() => setMenuOpen(false)}>
        <div className="menu-top">
          <span className="brand" aria-hidden="true">CICHY /<br />ATELIER</span>
          <button type="button" className="icon-button mobile-menu-close" autoFocus aria-label="Zamknij menu" onClick={() => menu.current?.close()}><Icon name="close" /></button>
        </div>
        <nav aria-label="Nawigacja mobilna">
          {[...links, { href: '#kontakt', label: 'Kontakt' }].map(({ href, label }) => (
            <a key={href} href={href} onClick={navigate}>{label}</a>
          ))}
        </nav>
      </dialog>
    </header>
  )
}
