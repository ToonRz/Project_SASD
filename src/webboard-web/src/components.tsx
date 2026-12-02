import { useId, type CSSProperties, type ReactNode } from 'react'
import { ApiError } from './api/client'

/** Server times are UTC (timestamptz); show them in the viewer's local time (NFR-002). */
export function formatDateTime(iso: string): string {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(iso)
  const date = new Date(hasZone ? iso : `${iso}Z`)
  return date.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short', hour12: false })
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'เกิดข้อผิดพลาด'
}

export function fieldErrorsOf(err: unknown): Record<string, string[]> {
  return err instanceof ApiError ? err.fieldErrors : {}
}

export function normalizeTag(raw: string): string {
  return raw.trim().replace(/^#+/, '').replace(/\s+/g, '-').toLowerCase()
}

export function roomColorVar(color: string): string {
  switch (color) {
    case 'honey':
    case 'latte':
    case 'peach':
    case 'caramel':
    case 'stone':
    case 'matcha':
      return `var(--c-${color})`
    default:
      return 'var(--c-caramel)'
  }
}

export function RoomIcon({ icon, color, size = 'sm' }: { icon: string; color: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`r-ic r-ic-${size}`} style={{ '--rc': roomColorVar(color) } as CSSProperties} aria-hidden="true">
      <svg className="i" viewBox="0 0 24 24">
        {icon === 'i-book' ? (
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        ) : icon === 'i-code' ? (
          <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />
        ) : icon === 'i-bowl' ? (
          <path d="M4 11h16a8 8 0 0 1-16 0ZM7 11V7m5 4V5m5 6V8" />
        ) : icon === 'i-plane' ? (
          <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
        ) : icon === 'i-music' ? (
          <path d="M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        ) : (
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        )}
      </svg>
    </span>
  )
}

interface FieldProps {
  label: string
  name: string
  /** Server validation errors keyed by property name (PascalCase from ASP.NET). */
  errors?: Record<string, string[]>
  errorKey?: string
  multiline?: boolean
  type?: string
  autoComplete?: string
  placeholder?: string
  maxLength?: number
  inputMode?: 'numeric'
  className?: string
  value: string
  onChange: (value: string) => void
}

export function Field(props: FieldProps) {
  const id = useId()
  const messages = props.errors?.[props.errorKey ?? props.name] ?? []
  const common = {
    id,
    name: props.name,
    value: props.value,
    placeholder: props.placeholder,
    onChange: (e: { target: { value: string } }) => props.onChange(e.target.value),
  }
  return (
    <div className={messages.length ? 'field bad' : 'field'}>
      <label htmlFor={id}>{props.label}</label>
      {props.multiline ? (
        <textarea {...common} />
      ) : (
        <input
          {...common}
          type={props.type ?? 'text'}
          autoComplete={props.autoComplete ?? 'off'}
          inputMode={props.inputMode}
          maxLength={props.maxLength}
          className={props.className}
        />
      )}
      {messages.map((m) => (
        <span className="err" key={m}>
          {m}
        </span>
      ))}
    </div>
  )
}

export function FormError({ children }: { children: ReactNode }) {
  return children ? (
    <p className="err form-err" role="alert">
      {children}
    </p>
  ) : null
}

/** The mock's three-bar mark; decorative, so hidden from assistive tech. */
export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <rect x="2" y="3" width="20" height="3.4" rx="1.7" />
        <rect x="6.5" y="10.3" width="15.5" height="3.4" rx="1.7" />
        <rect x="11" y="17.6" width="11" height="3.4" rx="1.7" />
      </svg>
    </span>
  )
}
