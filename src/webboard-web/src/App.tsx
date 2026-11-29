import { useEffect, useId, useState } from 'react'
import { Link, Route, Routes } from 'react-router'
import { USERNAME_MAX_LENGTH, UsernameProvider, useUsername } from './identity/UsernameContext'
import TopicPage from './pages/TopicPage'
import TopicsPage from './pages/TopicsPage'
import { BrandMark } from './components'
import './styles/app.css'

type Theme = 'light' | 'dark'

function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('webboard-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* storage can be blocked */
  }
  return systemTheme()
}

// Applied at load, before the first paint, so a saved choice never flashes the other theme.
document.documentElement.dataset.theme = initialTheme()

/** Overrides the OS colour scheme for this page; the stored value is only a per-viewer convenience. */
function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(initialTheme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  function flip() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try {
      localStorage.setItem('webboard-theme', next)
    } catch {
      /* storage can be blocked */
    }
  }
  return (
    <button className="icon-btn" type="button" onClick={flip} aria-label={theme === 'dark' ? 'สลับเป็นธีมสว่าง' : 'สลับเป็นธีมมืด'}>
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
        {theme === 'dark' ? (
          <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M5.9 5.9l1.4 1.4M16.7 16.7l1.4 1.4M18.1 5.9l-1.4 1.4M7.3 16.7l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" />
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        )}
      </svg>
    </button>
  )
}

/** The name sent as `authorName` on every post; there are no accounts. */
function UsernameField() {
  const { username, setUsername } = useUsername()
  // A local draft keeps spaces the viewer is still typing; the context stores the trimmed name.
  const [draft, setDraft] = useState(username)
  const id = useId()
  return (
    <div className="name-field">
      <label htmlFor={id}>ชื่อผู้ใช้</label>
      <input
        id={id}
        name="username"
        type="text"
        autoComplete="nickname"
        maxLength={USERNAME_MAX_LENGTH}
        placeholder="ตั้งชื่อของคุณ"
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value)
          setUsername(e.target.value)
        }}
        onBlur={() => setDraft(username)}
      />
    </div>
  )
}

function SiteHeader() {
  return (
    <header className="site">
      <Link className="brand" to="/">
        <BrandMark />
        <span>Webboard</span>
      </Link>
      <div className="acts">
        <UsernameField />
        <ThemeToggle />
      </div>
    </header>
  )
}

export default function App() {
  return (
    <UsernameProvider>
      <div className="app">
        <SiteHeader />
        <main className="view">
          <Routes>
            <Route path="/" element={<TopicsPage />} />
            <Route path="/topics/:id" element={<TopicPage />} />
            <Route path="*" element={<p className="board">ไม่พบหน้านี้</p>} />
          </Routes>
        </main>
      </div>
    </UsernameProvider>
  )
}
