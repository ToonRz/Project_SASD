import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

// No accounts: the viewer types a name, and it is sent as `authorName` on every post.
// It is kept in localStorage only as a per-viewer convenience; storage can be blocked, so every access is guarded.

const STORAGE_KEY = 'webboard-username'
export const USERNAME_MAX_LENGTH = 30

export function normalizeUsername(raw: string): string {
  return raw.trim().slice(0, USERNAME_MAX_LENGTH).trim()
}

function readStored(): string {
  try {
    return normalizeUsername(localStorage.getItem(STORAGE_KEY) ?? '')
  } catch {
    return ''
  }
}

function writeStored(value: string) {
  try {
    if (value) localStorage.setItem(STORAGE_KEY, value)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* storage can be blocked */
  }
}

export interface UsernameContextValue {
  /** Trimmed, at most 30 characters; empty when not set. */
  username: string
  setUsername: (raw: string) => void
}

const UsernameContext = createContext<UsernameContextValue | null>(null)

export function UsernameProvider({ children }: { children: ReactNode }) {
  const [username, setState] = useState<string>(readStored)

  const setUsername = useCallback((raw: string) => {
    const next = normalizeUsername(raw)
    setState(next)
    writeStored(next)
  }, [])

  const value = useMemo(() => ({ username, setUsername }), [username, setUsername])
  return <UsernameContext.Provider value={value}>{children}</UsernameContext.Provider>
}

export function useUsername(): UsernameContextValue {
  const ctx = useContext(UsernameContext)
  if (!ctx) throw new Error('useUsername must be used inside <UsernameProvider>')
  return ctx
}
