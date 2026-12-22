import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function setupMotion(root: HTMLElement) {
  const media = gsap.matchMedia()
  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.hero-line > *', { yPercent: 105, duration: 1.05, stagger: 0.13, ease: 'power4.out' })
    gsap.from('.hero-content p, .hero-footer', { opacity: 0, y: 12, duration: 0.75, delay: 0.27, stagger: 0.1 })

    root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element) => {
      gsap.from(element, {
        opacity: 0,
        y: 24,
        duration: 0.7,
        ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 96%', once: true },
      })
    })

    root.querySelectorAll<HTMLElement>('[data-mask]').forEach((element) => {
      gsap.from(element, {
        clipPath: 'inset(5% 0 10% 0)',
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: element, start: 'top 95%', once: true },
      })
    })
  }, root)

  return () => media.revert()
}
