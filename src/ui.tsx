import { createContext, useContext, useLayoutEffect, useRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'

const PATHS: Record<string, string> = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z', check: 'm5 12 4 4L19 6', chevron: 'm9 5 7 7-7 7',
  pencil: 'm15 4 5 5M4 20l5-1L21 7l-5-5L4 14z', upload: 'M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5', download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  copy: 'M10 8h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM16 8V3H3v13h5', arrow: 'M5 12h14m-5-5 5 5-5 5',
  desktop: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 17v4m-5 0h10', mobile: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  mail: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 6l9 7 9-7', star: 'M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14', plus: 'M12 5v14M5 12h14', warn: 'M12 4 2.500 20h19zM12 10v4M12 17v.2',
}
export const Icon = ({ name, size = 16 }: { name: string; size?: number }) => (
  <svg className="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={PATHS[name]} /></svg>
)

export const PageCtx = createContext<{ text: Record<string, string>; setText: (k: string, v: string) => void; editing: boolean }>(null!)

/** Text that can be typed over in place. */
export function Editable({ value, onChange, on, multi, label, className = '' }: {
  value: string; onChange: (v: string) => void; on: boolean; multi?: boolean; label: string; className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    if (document.activeElement !== el && el.textContent !== value) el.textContent = value
  })
  const props: HTMLAttributes<HTMLSpanElement> = on
    ? {
        contentEditable: 'plaintext-only', suppressContentEditableWarning: true, role: 'textbox', 'aria-label': `Edit ${label}`,
        onInput: (e) => onChange(e.currentTarget.innerText.replace(/\n$/, '')),
        // Keep the click from pressing the button, link or label this text sits in.
        onClick: (e) => { e.preventDefault(); e.stopPropagation() },
        onKeyDown: (e) => {
          e.stopPropagation()
          if (e.key === 'Escape' || (e.key === 'Enter' && !multi)) { e.preventDefault(); e.currentTarget.blur() }
        },
      }
    : {}
  return <span ref={ref} className={`t ${on ? 'ed' : ''} ${className}`} {...props} />
}

/** A piece of page wording, editable in page-edit mode (or always, inside the preview). */
export function T({ k, multi, always }: { k: string; multi?: boolean; always?: boolean }) {
  const { text, setText, editing } = useContext(PageCtx)
  return <Editable value={text[k]} onChange={(v) => setText(k, v)} on={editing || !!always} multi={multi} label={k} />
}

/** Button that becomes a div while its label is being edited (typing a space would press a real button). */
export function Btn({ onClick, children, className = '', ...rest }: { onClick: () => void; children: ReactNode; className?: string } & Omit<HTMLAttributes<HTMLElement>, 'onClick'>) {
  const { editing } = useContext(PageCtx)
  if (!editing) return <button type="button" className={className} onClick={onClick} {...rest}>{children}</button>
  const key = (e: KeyboardEvent) => {
    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick() }
  }
  return <div role="button" tabIndex={0} className={className} onClick={onClick} onKeyDown={key} {...rest}>{children}</div>
}
