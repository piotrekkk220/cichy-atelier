import { useRef, useState } from 'react'
import { projects } from './content'
import { Icon, Photo } from './ui'

export function Portfolio() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState(0)
  const project = projects[selected]

  return (
    <section className="portfolio wrap" id="portfolio" aria-labelledby="portfolio-heading" tabIndex={-1}>
      <div className="portfolio-heading section-heading" data-reveal>
        <div>
          <p className="micro">Portfolio</p>
          <h2 id="portfolio-heading">Wybrane <em>wnętrza.</em></h2>
        </div>
        <p>Trzy wnętrza, trzy sposoby na pracę ze światłem i materiałami. Fotografie pokazują inspiracje projektowe.</p>
      </div>
      <div className="project-grid">
        {projects.map(({ title, category, image, alt }, index) => (
          <article className={`project project-${index + 1}`} key={title}>
            <button className="project-button" type="button" aria-haspopup="dialog" aria-label={`Zobacz projekt: ${title}`} onClick={() => {
              setSelected(index)
              dialog.current?.showModal()
              if (dialog.current) dialog.current.scrollTop = 0
            }}>
              <span className="project-media" data-mask>
                <Photo name={image} alt={alt} sizes={index === 0 ? '(max-width: 700px) 92vw, 58vw' : '(max-width: 700px) 92vw, 38vw'} />
              </span>
              <span className="project-caption">
                <span><span className="project-name">{title}</span><span className="project-category">{category}</span></span>
                <span className="project-icon"><Icon name="chevron" /></span>
              </span>
            </button>
          </article>
        ))}
      </div>
      <dialog className="project-dialog" ref={dialog} aria-labelledby="project-title" onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}>
        <div className="project-detail">
          <Photo name={project.image} alt={project.alt} sizes="(max-width: 760px) 92vw, 850px" />
          <button className="icon-button detail-close" type="button" autoFocus aria-label="Zamknij szczegóły projektu" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
          <div className="project-detail-copy">
            <p className="micro">{project.category}</p>
            <h3 id="project-title">{project.title}</h3>
            <p>{project.copy}</p>
            {project.tour && <a className="text-link" href="#spacer" onClick={() => {
              dialog.current?.close()
              document.getElementById('spacer')?.focus({ preventScroll: true })
            }}>Przejdź do spaceru <Icon name="right" /></a>}
          </div>
        </div>
      </dialog>
    </section>
  )
}
