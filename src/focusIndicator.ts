import { useLayoutEffect } from 'react'

export function useFocusIndicator() {
  useLayoutEffect(() => {
    const ring = document.createElement('div')
    ring.className = 'focus-indicator'
    ring.setAttribute('aria-hidden', 'true')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let active: HTMLElement | null = null
    let position = ''
    let frame = 0
    let movement: Animation | undefined
    let pulse: Animation | undefined
    let selected = false

    function draw() {
      frame = 0
      const target = document.activeElement
      if (!(target instanceof HTMLElement) || !target.matches('[data-nav]') || !target.getClientRects().length) {
        ring.remove()
        active = null
        selected = false
        position = ''
        return
      }

      const host = target.closest('dialog[open]') ?? document.body
      const before = ring.parentElement === host ? ring.getBoundingClientRect() : null
      const { left, top, width, height } = target.getBoundingClientRect()
      const bounds = {
        left: `${left - 4}px`, top: `${top - 4}px`,
        width: `${width + 8}px`, height: `${height + 8}px`,
      }
      const nextPosition = Object.values(bounds).join(',')
      if (position !== nextPosition || active !== target || !before) {
        movement?.cancel()
        Object.assign(ring.style, bounds)
        if (!before) host.append(ring)
        if (before && active !== target && !reducedMotion.matches) {
          movement = ring.animate(
            [{ left: `${before.left}px`, top: `${before.top}px`, width: `${before.width}px`, height: `${before.height}px` }, bounds],
            { duration: 165, easing: 'cubic-bezier(.2,.8,.25,1)' },
          )
        }
        active = target
        position = nextPosition
      }
      if (selected && !reducedMotion.matches) {
        pulse?.cancel()
        pulse = ring.animate(
          [{ boxShadow: '0 0 0 5px #ffd39c9c, 0 0 24px #ffb36daa' }, {}],
          { duration: 220, easing: 'ease-out' },
        )
      }
      selected = false
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    function onSelect() {
      selected = true
      schedule()
    }

    window.addEventListener('focusin', schedule)
    window.addEventListener('focusout', schedule)
    window.addEventListener('scroll', schedule, true)
    window.addEventListener('resize', schedule)
    window.addEventListener('frame:select', onSelect)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      movement?.cancel()
      pulse?.cancel()
      ring.remove()
      window.removeEventListener('focusin', schedule)
      window.removeEventListener('focusout', schedule)
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('frame:select', onSelect)
    }
  }, [])
}
