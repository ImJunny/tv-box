import { useEffect } from 'react'
import { useFocusIndicator } from './focusIndicator'

export type Command = 'up' | 'down' | 'left' | 'right' | 'select' | 'back'

const keyboardCommands: Record<string, Command> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  Enter: 'select', ' ': 'select', Backspace: 'back', Escape: 'back',
}

export function focusControl(control?: HTMLElement | null) {
  control?.focus({ preventScroll: true })
  control?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

function moveWithinRow(row: HTMLElement[], current: number, next: number) {
  const target = row[next]
  if (!target) return
  const rail = target.closest<HTMLElement>('[data-paged-rail]')
  if (!rail) {
    focusControl(target)
    return
  }

  const pageSize = Number(getComputedStyle(rail).getPropertyValue('--rail-page-size'))
  const start = Math.floor(next / pageSize) * pageSize
  target.focus({ preventScroll: true })
  if (Math.floor(current / pageSize) !== Math.floor(next / pageSize)) {
    const padding = parseFloat(getComputedStyle(rail).paddingLeft)
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    rail.scrollTo({ left: row[start].offsetLeft - padding, behavior })
  }
}

// A future input adapter can emit these commands without simulating keystrokes.
export function dispatchCommand(command: Command) {
  window.dispatchEvent(new CustomEvent<Command>('frame:command', { detail: command }))
}

export function useCommandNavigation(onBack: () => void) {
  useFocusIndicator()
  useEffect(() => {
    function handle(command: Command) {
      if (command === 'back') {
        onBack()
        return
      }

      const scope = document.activeElement?.closest('dialog[open]') ??
        Array.from(document.querySelectorAll('dialog[open]')).at(-1) ?? document
      const rows = Array.from(scope.querySelectorAll('[data-nav-row]')).map((row) =>
        Array.from(row.querySelectorAll<HTMLElement>('[data-nav]')).filter((item) =>
          item.getClientRects().length > 0 && !item.matches(':disabled')))
        .filter((row) => row.length > 0)
      const active = document.activeElement as HTMLElement | null
      if (!rows.length) return
      const rowIndex = rows.findIndex((row) => active && row.includes(active))
      if (rowIndex < 0 || !active) {
        focusControl(rows[0][0])
        return
      }
      if (command === 'select') {
        window.dispatchEvent(new Event('frame:select'))
        active.click()
        return
      }
      const row = rows[rowIndex]
      const column = row.indexOf(active)
      if (command === 'left' || command === 'right') {
        moveWithinRow(row, column, column + (command === 'left' ? -1 : 1))
        return
      }

      const target = rows[rowIndex + (command === 'up' ? -1 : 1)]
      if (!target) return
      if (command === 'down' && target[0].closest('[data-enter-first]')) {
        focusControl(target[0])
        return
      }
      const center = (element: HTMLElement) => {
        const rect = element.getBoundingClientRect()
        return rect.left + rect.width / 2
      }
      const x = center(active)
      const nearest = target.reduce((best, item) =>
        Math.abs(center(item) - x) < Math.abs(center(best) - x) ? item : best)
      focusControl(nearest)
    }

    function onKey(event: KeyboardEvent) {
      const command = keyboardCommands[event.key]
      const target = event.target
      if (!command || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select')))) return
      event.preventDefault()
      if (event.repeat && (command === 'select' || command === 'back')) return
      handle(command)
    }

    function onCommand(event: Event) {
      handle((event as CustomEvent<Command>).detail)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('frame:command', onCommand)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('frame:command', onCommand)
    }
  }, [onBack])
}
