import { useEffect, useId, useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router'
import { BoardProvider, useBoard } from './BoardContext'
import { USERNAME_MAX_LENGTH, UsernameProvider, useUsername } from './identity/UsernameContext'
import NewTopicPage from './pages/NewTopicPage'
import TopicPage from './pages/TopicPage'
import TopicsPage from './pages/TopicsPage'
import { BrandMark, RoomIcon } from './components'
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
    <button className="icon-btn solid" type="button" onClick={flip} aria-label={theme === 'dark' ? 'สลับเป็นธีมสว่าง' : 'สลับเป็นธีมมืด'}>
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

function SearchBox() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')

  function submit(e: FormEvent) {
    e.preventDefault()
    const trimmed = query.trim()
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/')
  }

  return (
    <form className="search" role="search" onSubmit={submit}>
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        name="q"
        aria-label="ค้นหากระทู้"
        placeholder="ค้นหากระทู้..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
    </form>
  )
}

function SiteHeader({ onToggleNav }: { onToggleNav: () => void }) {
  return (
    <header className="topbar">
      <div className="topbar-in">
        <div className="brand-wrap">
          <button className="icon-btn nav-toggle" type="button" onClick={onToggleNav} aria-label="เปิดเมนูนำทาง">
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <Link className="brand" to="/">
            <BrandMark />
            <span>Webboard</span>
          </Link>
        </div>
        <SearchBox />
        <div className="top-actions">
          <UsernameField />
          <Link className="btn btn-honey btn-sm new-cta" to="/new">
            + ตั้งกระทู้
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

function LeftNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { rooms, tags } = useBoard()
  const location = useLocation()

  return (
    <>
      <div className={open ? 'scrim open' : 'scrim'} onClick={onClose} aria-hidden="true" />
      <aside className={open ? 'lnav open' : 'lnav'} aria-label="เมนูหลัก">
        <nav>
          <NavLink className={({ isActive }) => (isActive && location.pathname === '/' ? 'nav-item active' : 'nav-item')} to="/" end onClick={onClose}>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
            </svg>
            <span>หน้าหลัก</span>
          </NavLink>
          <NavLink className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')} to="/new" onClick={onClose}>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>ตั้งกระทู้ใหม่</span>
          </NavLink>

          <div className="nav-sec">
            <div className="nav-h">ห้องทั้งหมด</div>
            <div className="nav-list">
              {rooms.map((room) => (
                <NavLink
                  key={room.id}
                  className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}
                  to={`/rooms/${room.id}`}
                  onClick={onClose}
                >
                  <RoomIcon icon={room.icon} color={room.color} size="sm" />
                  <span>{room.name}</span>
                  <span className="n">{room.topicCount}</span>
                </NavLink>
              ))}
            </div>
          </div>

          {tags.length > 0 && (
            <div className="nav-sec">
              <div className="nav-h">แท็กยอดนิยม</div>
              <div className="nav-list">
                {tags.slice(0, 8).map((tag) => (
                  <NavLink
                    key={tag.name}
                    className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}
                    to={`/tags/${encodeURIComponent(tag.name)}`}
                    onClick={onClose}
                  >
                    <span className="hash" aria-hidden="true">#</span>
                    <span>{tag.name}</span>
                    <span className="n">{tag.topicCount}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          )}
        </nav>
      </aside>
    </>
  )
}

export default function App() {
  const [navOpen, setNavOpen] = useState(false)

  return (
    <UsernameProvider>
      <BoardProvider>
        <div className="app">
          <SiteHeader onToggleNav={() => setNavOpen((v) => !v)} />
          <div className="shell">
            <LeftNav open={navOpen} onClose={() => setNavOpen(false)} />
            <main className="view">
              <Routes>
                <Route path="/" element={<TopicsPage />} />
                <Route path="/rooms/:roomId" element={<TopicsPage />} />
                <Route path="/tags/:tag" element={<TopicsPage />} />
                <Route path="/search" element={<TopicsPage />} />
                <Route path="/new" element={<NewTopicPage />} />
                <Route path="/topics/:id" element={<TopicPage />} />
                <Route path="*" element={<p className="board">ไม่พบหน้านี้</p>} />
              </Routes>
            </main>
          </div>
        </div>
      </BoardProvider>
    </UsernameProvider>
  )
}
