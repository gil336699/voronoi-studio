import { type ReactNode, useEffect, useRef } from 'react'

// A modal dialog that takes focus, keeps Tab inside, and returns focus to where it was opened.
export function Modal({ role = 'dialog', labelledBy, describedBy, label, onClose, children }: {
  role?: 'dialog' | 'alertdialog'
  labelledBy?: string
  describedBy?: string
  label?: string
  onClose: () => void
  children: ReactNode
}) {
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    // Prefer the marked control, even when other buttons come first in the dialog.
    const first = card.current?.querySelector<HTMLElement>('[data-autofocus]') ?? card.current?.querySelector<HTMLElement>('button')
    first?.focus()
    return () => opener?.focus()
  }, [])
  // Tab goes round inside the dialog. It's moved here rather than by the browser, and from anywhere on the page: Safari's
  // Tab passes over buttons, its clicks leave them without the focus, and a button can go away while it has it.
  useEffect(() => {
    const tab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !card.current) return
      event.preventDefault()
      const items = [...card.current.querySelectorAll<HTMLElement>('button, [href], input:not([hidden]), select, textarea')]
      const at = items.indexOf(document.activeElement as HTMLElement)
      items[(at + (event.shiftKey ? (at < 0 ? 0 : -1) : 1) + items.length) % items.length]?.focus()
    }
    window.addEventListener('keydown', tab, true)
    return () => window.removeEventListener('keydown', tab, true)
  }, [])
  return <div className="help-backdrop" role="presentation" onClick={onClose}>
    <div ref={card} className="help-card" role={role} aria-modal="true" aria-labelledby={labelledBy} aria-describedby={describedBy}
      aria-label={label} onClick={event => event.stopPropagation()}>
      {children}
    </div>
  </div>
}
