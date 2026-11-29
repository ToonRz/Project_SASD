import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { apiRequest } from '../api/client'
import type { CommentDto, CreateCommentRequest, TopicDetailDto } from '../api/types'
import { useUsername } from '../identity/UsernameContext'
import { Field, FormError, errorMessage, fieldErrorsOf, formatDateTime } from '../components'

export default function TopicPage() {
  const { id } = useParams()
  const [topic, setTopic] = useState<TopicDetailDto | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    apiRequest<TopicDetailDto>(`/api/topics/${encodeURIComponent(id ?? '')}`)
      .then((t) => {
        setTopic(t)
        setError('')
      })
      .catch((e: unknown) => setError(errorMessage(e)))
  }, [id])

  useEffect(load, [load])

  if (error) {
    return (
      <div className="board">
        <FormError>{error}</FormError>
      </div>
    )
  }
  if (!topic) return <div className="board">กำลังโหลด…</div>

  return (
    <div className="board">
      <article className="topic-full">
        <h1 className="topic-title">{topic.title}</h1>
        <div className="meta">
          โดย {topic.authorName} · <time dateTime={topic.createdAt}>{formatDateTime(topic.createdAt)}</time>
        </div>
        <p className="body">{topic.body}</p>
      </article>

      <section className="comments" aria-label="รายการความเห็น">
        <h2 className="c-toolbar">ความเห็น <span className="c-count">{topic.comments.length}</span></h2>
        {topic.comments.length === 0 && <p className="empty">ยังไม่มีความเห็น</p>}
        {topic.comments.map((c: CommentDto) => (
          <div className="comment" key={c.id}>
            <div className="c-top">
              <span className="who">{c.authorName}</span>
              <span className="meta">
                <time dateTime={c.createdAt}>{formatDateTime(c.createdAt)}</time>
              </span>
            </div>
            <span className="text">{c.body}</span>
          </div>
        ))}
      </section>

      <NewCommentForm topicId={topic.id} onPosted={load} />
    </div>
  )
}

function NewCommentForm({ topicId, onPosted }: { topicId: number; onPosted: () => void }) {
  const { username } = useUsername()
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!username) return
    setBusy(true)
    setError(null)
    try {
      await apiRequest<CommentDto>(`/api/topics/${topicId}/comments`, {
        method: 'POST',
        body: { authorName: username, body } satisfies CreateCommentRequest,
      })
      setBody('')
      onPosted()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  const fieldErrors = fieldErrorsOf(error)
  return (
    <form className="card" onSubmit={submit}>
      {!username && <p className="gate">ตั้งชื่อผู้ใช้ด้านบนก่อนแสดงความเห็น</p>}
      <Field label="ความเห็น" name="body" errorKey="Body" errors={fieldErrors} multiline value={body} onChange={setBody} />
      {fieldErrors.AuthorName?.map((m) => <FormError key={m}>{m}</FormError>)}
      {error !== null && Object.keys(fieldErrors).length === 0 && <FormError>{errorMessage(error)}</FormError>}
      <div className="row">
        <button className="btn btn-honey" type="submit" disabled={busy || !username}>
          ส่งความเห็น
        </button>
      </div>
    </form>
  )
}
