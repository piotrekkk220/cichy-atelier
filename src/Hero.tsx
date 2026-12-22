import { Header, Icon } from './ui'
import { HouseViewport } from './HouseViewport'

export function Hero() {
  return (
    <section className="hero" id="start" aria-labelledby="hero-heading" tabIndex={-1}>
      <div className="hero-visual">
        <HouseViewport mode="hero" />
      </div>
      <div className="hero-shade" />
      <Header />
      <div className="hero-content">
        <h1 id="hero-heading">
          <span className="hero-line"><span>Wnętrza,</span></span>
          <span className="hero-line"><em>które wyciszają.</em></span>
        </h1>
        <p>Projektujemy wnętrza, w których światło, naturalne materiały i proporcje dają przestrzeń do odpoczynku.</p>
      </div>
      <div className="hero-footer">
        <a className="scroll-link" href="#studio"><Icon name="down" /><span>Przewiń</span></a>
        <a className="entry-link" href="#spacer">Wejdź do wnętrza <Icon name="right" /></a>
      </div>
    </section>
  )
}
