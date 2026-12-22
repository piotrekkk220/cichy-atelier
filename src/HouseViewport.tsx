import { useEffect, useRef } from 'react'
import type { registerViewport } from './three/viewer'

export function HouseViewport({ mode, room = 0, onRoomChange }: { mode: 'hero' | 'tour'; room?: number; onRoomChange?: (room: number) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const viewport = useRef<ReturnType<typeof registerViewport> | undefined>(undefined)
  const latestRoom = useRef(room)

  useEffect(() => {
    latestRoom.current = room
    viewport.current?.select(room)
  }, [room])

  useEffect(() => {
    const element = host.current
    if (!element) return
    let disposed = false
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      import('./three/viewer').then(({ registerViewport }) => {
        if (!disposed) viewport.current = registerViewport(element, mode, latestRoom.current, onRoomChange)
      }).catch(() => {
        if (!disposed) element.dataset.scene = 'failed'
      })
    }, { rootMargin: '220px' })
    observer.observe(element)

    return () => {
      disposed = true
      observer.disconnect()
      viewport.current?.dispose()
      viewport.current = undefined
    }
  }, [mode, onRoomChange])

  return (
    <div ref={host} className="house-viewport">
      <div className="scene-loading" role="status">
        <span>Ładowanie sceny 3D</span>
        <span className="scene-loading-track" aria-hidden="true" />
      </div>
      <p className="scene-error" role="status">Scena 3D jest niedostępna w tej przeglądarce.</p>
      <p className="scene-no-script">Włącz JavaScript, aby zobaczyć scenę 3D.</p>
    </div>
  )
}
