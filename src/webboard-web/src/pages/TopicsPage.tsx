import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import type { CreateTopicRequest, TopicSummaryDto } from '../api/types'
import { apiRequest } from '../api/client'
import { useUsername } from '../identity/UsernameContext'
import { Field, FormError, errorMessage, fieldErrorsOf, formatDateTime } from '../components'

export default function TopicsPage() {
  const [topics, setTopics] = useState<TopicSummaryDto[] | null>(null)
  const [loadError, setLoadError] = useState('')

  const load = useCallback(() => {
    apiRequest<TopicSummaryDto[]>('/api/topics')
      .then((list) => {
        setTopics(list)
        setLoadError('')
      })
      .catch((e: unknown) => setLoadError(errorMessage(e)))
  }, [])

  useEffect(load, [load])

  return (
    <div className="board">
      <section className="welcome">
        <h1 className="page-title">กระทู้ทั้งหมด</h1>
        <p>พูดคุย แลกเปลี่ยน และแสดงความเห็นกับเพื่อนๆ ได้ที่นี่</p>
      </section>
      <NewTopicForm />
      <FormError>{loadError}</FormError>
      {topics?.length === 0 && <p className="empty">ยังไม่มีกระทู้</p>}
      {topics && topics.length > 0 && (
        <ul className="feed">
          {topics.map((t, i) => (
            <li key={t.id} className="rise" style={{ '--i': i } as CSSProperties}>
              <article className="post">
                <div className="meta">
                  โดย {t.authorName} · <time dateTime={t.createdAt}>{formatDateTime(t.createdAt)}</time>
                </div>
                <h2 className="p-title">
                  <Link className="t-link" to={`/topics/${t.id}`}>
                    {t.title}
                  </Link>
                </h2>
                <div className="p-actions">
                  <span className="pill">{t.commentCount} ความเห็น</span>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function NewTopicForm() {
  const { username } = useUsername()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!username) return
    setBusy(true)
    setError(null)
    try {
      const created = await apiRequest<TopicSummaryDto>('/api/topics', {
        method: 'POST',
        body: { authorName: username, title, body } satisfies CreateTopicRequest,
      })
      navigate(`/topics/${created.id}`)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  const fieldErrors = fieldErrorsOf(error)
  return (
    <form className="card" onSubmit={submit}>
      {!username && <p className="gate">ตั้งชื่อผู้ใช้ด้านบนก่อนตั้งกระทู้</p>}
      <Field label="หัวข้อกระทู้" name="title" errorKey="Title" errors={fieldErrors} placeholder="ไม่เกิน 200 ตัวอักษร" value={title} onChange={setTitle} />
      <Field label="เนื้อหา" name="body" errorKey="Body" errors={fieldErrors} multiline value={body} onChange={setBody} />
      {fieldErrors.AuthorName?.map((m) => <FormError key={m}>{m}</FormError>)}
      {error !== null && Object.keys(fieldErrors).length === 0 && <FormError>{errorMessage(error)}</FormError>}
      <div className="row">
        <button className="btn btn-honey" type="submit" disabled={busy || !username}>
          ตั้งกระทู้
        </button>
      </div>
    </form>
  )
}
