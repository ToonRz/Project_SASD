import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { apiRequest } from '../api/client'
import type { TopicSummaryDto } from '../api/types'
import { useBoard } from '../BoardContext'
import { FormError, RoomIcon, errorMessage, formatDateTime, roomColorVar } from '../components'

type ViewMode = 'card' | 'compact'

export default function TopicsPage() {
  const { roomId: roomIdParam, tag: tagParam } = useParams()
  const [searchParams] = useSearchParams()
  const q = (searchParams.get('q') ?? '').trim()
  const roomId = roomIdParam ? Number(roomIdParam) : null
  const activeTag = tagParam ? decodeURIComponent(tagParam) : ''

  const { rooms, tags } = useBoard()
  const [topics, setTopics] = useState<TopicSummaryDto[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [mode, setMode] = useState<ViewMode>('card')

  const activeRoom = roomId ? rooms.find((r) => r.id === roomId) ?? null : null

  const load = useCallback(() => {
    const params = new URLSearchParams()
    if (roomId && Number.isFinite(roomId)) params.set('roomId', String(roomId))
    if (activeTag) params.set('tag', activeTag)
    if (q) params.set('q', q)
    const qs = params.toString()
    apiRequest<TopicSummaryDto[]>(qs ? `/api/topics?${qs}` : '/api/topics')
      .then((list) => {
        setTopics(list)
        setLoadError('')
      })
      .catch((e: unknown) => setLoadError(errorMessage(e)))
  }, [roomId, activeTag, q])

  useEffect(load, [load])

  const totalTopics = rooms.reduce((sum, r) => sum + r.topicCount, 0) || (topics?.length ?? 0)
  const totalComments = (topics ?? []).reduce((sum, t) => sum + t.commentCount, 0)
  const topRooms = [...rooms].sort((a, b) => b.topicCount - a.topicCount).slice(0, 3)

  return (
    <div className="feed-layout">
      <div className="feed-main">
        {activeRoom ? (
          <section className="c-banner">
            <div className="c-cover" style={{ '--rc': roomColorVar(activeRoom.color) } as CSSProperties}>
              {activeRoom.sticker && <span className="sticker">{activeRoom.sticker}</span>}
            </div>
            <div className="c-head">
              <div className="c-icon" style={{ '--rc': roomColorVar(activeRoom.color) } as CSSProperties}>
                <RoomIcon icon={activeRoom.icon} color={activeRoom.color} size="lg" />
              </div>
              <div>
                <h1>{activeRoom.name}</h1>
                <p>{activeRoom.description}</p>
              </div>
              <Link className="btn btn-honey btn-sm" to={`/new?roomId=${activeRoom.id}`}>
                + ตั้งกระทู้ในห้องนี้
              </Link>
            </div>
          </section>
        ) : activeTag ? (
          <section className="plain-head">
            <h1>#{activeTag}</h1>
            <p>กระทู้ทั้งหมดที่ติดแท็ก #{activeTag}</p>
          </section>
        ) : q ? (
          <section className="plain-head">
            <h1>ผลการค้นหา &ldquo;{q}&rdquo;</h1>
            <p>
              พบ {topics?.length ?? 0} กระทู้ · <Link className="link" to="/">ดูทั้งหมด</Link>
            </p>
          </section>
        ) : (
          <section className="welcome">
            <h1>พูดคุย แลกเปลี่ยน<br />ได้ทุกเรื่องที่นี่</h1>
            <p>เลือกห้องที่สนใจ ตั้งกระทู้ถาม-ตอบ และร่วมแสดงความเห็นกับเพื่อนๆ ได้ทันที</p>
            <div className="acts">
              <Link className="btn btn-honey" to="/new">
                เริ่มตั้งกระทู้แรก
              </Link>
            </div>
          </section>
        )}

        <div className="feed-bar">
          <span className="sort-pill">ล่าสุด</span>
          <div className="vtoggle" role="group" aria-label="รูปแบบการแสดงผล">
            <button type="button" aria-pressed={mode === 'card'} onClick={() => setMode('card')}>
              การ์ด
            </button>
            <button type="button" aria-pressed={mode === 'compact'} onClick={() => setMode('compact')}>
              กระชับ
            </button>
          </div>
        </div>

        <FormError>{loadError}</FormError>
        {topics?.length === 0 && (
          <div className="state">
            <h2>ยังไม่มีกระทู้</h2>
            <p>เริ่มเปิดบทสนทนาแรกในหน้านี้ได้เลย</p>
            <Link className="btn btn-honey" to={activeRoom ? `/new?roomId=${activeRoom.id}` : '/new'}>
              ตั้งกระทู้ใหม่
            </Link>
          </div>
        )}
        {topics && topics.length > 0 && (
          <ul className="feed">
            {topics.map((t, i) => (
              <li key={t.id} className="rise" style={{ '--i': i } as CSSProperties}>
                <article className={mode === 'compact' ? 'post compact' : 'post'}>
                  <div className="p-meta">
                    <Link className="p-room" to={`/rooms/${t.roomId}`}>
                      <span className="r-dot" style={{ '--rc': roomColorVar(t.roomColor) } as CSSProperties} />
                      {t.roomName}
                    </Link>
                    <span className="dot">·</span>
                    <span>โดย {t.authorName}</span>
                    <span className="dot">·</span>
                    <time dateTime={t.createdAt}>{formatDateTime(t.createdAt)}</time>
                  </div>
                  <h2 className="p-title">
                    <Link className="t-link" to={`/topics/${t.id}`}>
                      {t.title}
                    </Link>
                  </h2>
                  {mode === 'card' && t.bodyExcerpt && <p className="p-ex">{t.bodyExcerpt}</p>}
                  {t.tags.length > 0 && (
                    <div className="flair">
                      {t.tags.map((tag) => (
                        <Link
                          key={tag}
                          className={tag === activeTag ? 'on' : undefined}
                          to={`/tags/${encodeURIComponent(tag)}`}
                        >
                          #{tag}
                        </Link>
                      ))}
                    </div>
                  )}
                  <div className="p-actions">
                    <Link className="pill" to={`/topics/${t.id}`}>
                      {t.commentCount} ความเห็น
                    </Link>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside className="rail-r" aria-label="สรุปข้อมูลเว็บบอร์ด">
        <section className="board-stats">
          <h2 className="bs-h">WEBBOARD</h2>
          <span className="bs-sub">ภาพรวมบอร์ด</span>
          <div className="split">
            <div>
              <span>กระทู้</span>
              <b>{totalTopics}</b>
            </div>
            <i aria-hidden="true" />
            <div>
              <span>ความเห็น</span>
              <b>{totalComments}</b>
            </div>
          </div>
          {topRooms.length > 0 && (
            <ul className="match">
              {topRooms.map((r) => (
                <li key={r.id}>
                  <Link to={`/rooms/${r.id}`}>
                    <RoomIcon icon={r.icon} color={r.color} size="sm" />
                    <span className="mid">
                      <b>{r.name}</b>
                      <span>{r.description}</span>
                    </span>
                    <span className="sc">
                      {r.topicCount}
                      <small>กระทู้</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link className="btn btn-cta btn-block" to="/new">
            <span>ตั้งกระทู้ใหม่</span>
            <span className="go" aria-hidden="true">→</span>
          </Link>
        </section>

        {tags.length > 0 && (
          <section className="card">
            <div className="card-h">
              <h3>แท็กยอดนิยม</h3>
            </div>
            <div className="tag-cloud">
              {tags.slice(0, 12).map((tag) => (
                <Link
                  key={tag.name}
                  className={tag.name === activeTag ? 'chip on' : 'chip'}
                  to={`/tags/${encodeURIComponent(tag.name)}`}
                >
                  #{tag.name} <span className="muted">({tag.topicCount})</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </aside>
    </div>
  )
}
