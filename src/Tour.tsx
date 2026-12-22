import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react'
import { rooms } from './content'
import { Icon } from './ui'
import { HouseViewport } from './HouseViewport'
import { tourScrollQuery, tourScrollRange } from './tourScroll'

export function Tour() {
  const [active, setActive] = useState(0)
  const room = rooms[active]
  const previous = (active + rooms.length - 1) % rooms.length
  const next = (active + 1) % rooms.length
  const touch = useRef<{ x: number; y: number } | null>(null)
  const section = useRef<HTMLElement>(null)
  const roomTap = useRef<{ pointer: number; index: number; x: number; y: number } | null>(null)

  useEffect(() => {
    const scrollMode = window.matchMedia(tourScrollQuery)
    let frame = 0

    function syncRoom() {
      if (!scrollMode.matches || !section.current || frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        if (!scrollMode.matches || !section.current) return
        if (section.current.querySelector('.house-viewport[data-scene="live"]')) return
        const { top, distance } = tourScrollRange(section.current)
        if (distance) {
          const room = Math.round(-top / distance * (rooms.length - 1))
          setActive(Math.min(rooms.length - 1, Math.max(0, room)))
        }
      })
    }

    syncRoom()
    window.addEventListener('scroll', syncRoom, { passive: true })
    window.addEventListener('resize', syncRoom, { passive: true })
    scrollMode.addEventListener('change', syncRoom)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', syncRoom)
      window.removeEventListener('resize', syncRoom)
      scrollMode.removeEventListener('change', syncRoom)
    }
  }, [])

  function navigate(index: number) {
    if (section.current && window.matchMedia(tourScrollQuery).matches) {
      const { top, distance } = tourScrollRange(section.current)
      if (distance) {
        window.scrollTo({ top: window.scrollY + top + distance * index / (rooms.length - 1), behavior: 'smooth' })
        return
      }
    }
    setActive(index)
  }

  function onKey(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const destinations = { ArrowLeft: previous, ArrowRight: next, Home: 0, End: rooms.length - 1 }
    if (!Object.hasOwn(destinations, event.key)) return
    event.preventDefault()
    navigate(destinations[event.key as keyof typeof destinations])
  }

  function onTouchEnd(event: TouchEvent) {
    const start = touch.current
    touch.current = null
    const end = event.changedTouches[0]
    if (!start || !end) return
    const distance = end.clientX - start.x
    if (Math.abs(distance) > 48 && Math.abs(distance) > Math.abs(end.clientY - start.y) * 1.4) {
      navigate(distance < 0 ? next : previous)
    }
  }

  return (
    <section ref={section} className="tour" id="spacer" aria-labelledby="tour-heading" tabIndex={-1} onKeyDown={onKey}>
      <div className="tour-shell">
        <div className="tour-header">
          <h2 id="tour-heading">Spacer <em>po wnętrzu.</em></h2>
          <p>Dom wśród drzew <span>·</span> 4 pomieszczenia</p>
          <p className="tour-scroll-guide"><Icon name="down" /> Przewijaj, aby przejść dalej</p>
        </div>
        <a className="tour-skip" href="#uslugi">Pomiń spacer <Icon name="diagonal" /></a>
        <div
          className="tour-stage"
          onTouchStart={(event) => {
            const point = event.touches[0]
            touch.current = point ? { x: point.clientX, y: point.clientY } : null
          }}
          onTouchEnd={onTouchEnd}
          onTouchCancel={() => { touch.current = null }}
        >
          <HouseViewport mode="tour" room={active} onRoomChange={setActive} />
          <div className="tour-caption">
            <div aria-live="polite" aria-atomic="true">
              <h3>{room.name}</h3>
              <p>{room.note}</p>
            </div>
            <div className="tour-arrows">
              <button type="button" className="icon-button" aria-label={`Poprzednie pomieszczenie: ${rooms[previous].name}`} onClick={() => navigate(previous)}><Icon name="left" /></button>
              <button type="button" className="icon-button" aria-label={`Następne pomieszczenie: ${rooms[next].name}`} onClick={() => navigate(next)}><Icon name="right" /></button>
            </div>
          </div>
        </div>
        <div className="tour-nav" role="group" aria-label="Wybierz pomieszczenie">
          {rooms.map(({ name }, index) => (
            <button type="button" key={name} onClick={() => navigate(index)} aria-pressed={index === active}
              onPointerDown={(event) => {
                if (event.pointerType === 'touch' && event.isPrimary) {
                  roomTap.current = { pointer: event.pointerId, index, x: event.clientX, y: event.clientY }
                }
              }}
              onPointerCancel={() => { roomTap.current = null }}
              onPointerUp={(event) => {
                const start = roomTap.current
                roomTap.current = null
                if (start?.pointer === event.pointerId && start.index === index &&
                    Math.hypot(event.clientX - start.x, event.clientY - start.y) < 12) navigate(index)
              }}>
              <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{name}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
