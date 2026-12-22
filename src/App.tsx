import { useEffect, useRef } from 'react'
import { Hero } from './Hero'
import { Portfolio } from './Portfolio'
import { Tour } from './Tour'
import { Contact } from './Contact'
import { process, services } from './content'
import { Brand, Icon, Photo, TextLink } from './ui'

function Studio() {
  return (
    <section className="studio wrap" id="studio" aria-labelledby="studio-heading" tabIndex={-1}>
      <div className="studio-copy" data-reveal>
        <p className="micro">Studio architektury wnętrz</p>
        <h2 id="studio-heading">Cisza ma<br /><em>swój kształt.</em></h2>
        <p>W Cichy Atelier projektujemy mieszkania i domy wokół tego, jak wygląda w nich zwykły dzień. Zaczynamy od układu i drogi, którą wędruje światło. Dopiero potem dobieramy materiały, których chce się dotykać.</p>
        <TextLink href="#proces">Poznaj proces</TextLink>
      </div>
      <figure className="studio-figure">
        <div className="studio-media" data-mask><Photo name="studio" alt="Drewniane biurko z lampą ustawione przy oknie" sizes="(max-width: 700px) 92vw, 42vw" /></div>
        <figcaption className="micro">Materiały, światło, proporcje</figcaption>
      </figure>
    </section>
  )
}

function Services() {
  return (
    <section className="services wrap" id="uslugi" aria-labelledby="services-heading" tabIndex={-1}>
      <div data-reveal>
        <p className="micro">Usługi</p>
        <h2 id="services-heading">Zakres<br /><em>współpracy.</em></h2>
        <div className="service-image"><Photo name="detal" alt="Lampa na drewnianym stoliku" sizes="(max-width: 700px) 55vw, 352px" /></div>
      </div>
      <div className="service-list">
        {services.map(({ title, copy }, index) => (
          <details name="uslugi" key={title} open={index === 0}>
            <summary>{title}<Icon name="plus" /></summary>
            <p>{copy}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

function Process() {
  return (
    <section className="process" id="proces" aria-labelledby="process-heading" tabIndex={-1}>
      <div className="wrap">
        <div data-reveal>
          <p className="micro">Jak pracujemy</p>
          <h2 id="process-heading">Od rozmowy <em>do wnętrza.</em></h2>
        </div>
        <ol className="process-list">
          {process.map(({ title, copy }, index) => (
            <li key={title}>
              <span className="micro" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function App() {
  const site = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let disposed = false
    let cleanup: (() => void) | undefined
    // Vite's development HTML has no section targets until React first mounts.
    const anchorFrame = requestAnimationFrame(() => {
      if (window.scrollY === 0 && window.location.hash) {
        document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
      }
    })
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      import('./motion').then(({ setupMotion }) => {
        if (!disposed && site.current) cleanup = setupMotion(site.current)
      }).catch(() => {
        // The layout and controls also work with native scrolling.
      })
    }
    return () => {
      disposed = true
      cancelAnimationFrame(anchorFrame)
      cleanup?.()
    }
  }, [])

  return (
    <div ref={site}>
      <a className="skip" href="#tresc">Przejdź do treści</a>
      <main id="tresc" tabIndex={-1}>
        <Hero />
        <Studio />
        <Portfolio />
        <Tour />
        <Services />
        <Process />
        <Contact />
      </main>
      <footer className="footer">
        <Brand />
        <p>Pracownia architektury wnętrz</p>
        <a className="back-top" href="#start">Do góry <Icon name="up" /></a>
      </footer>
    </div>
  )
}
