import { useCallback, useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { apiRequest } from '../api/client'
import type { CommentDto, CreateCommentRequest, TopicDetailDto } from '../api/types'
import { Field, FormError, errorMessage, fieldErrorsOf, formatDateTime, roomColorVar } from '../components'
import { useUsername } from '../identity/UsernameContext'

export default function TopicPage() {
  const { id } = useParams()
  const [topic, setTopic] = useState<TopicDetailDto | null>(null)
  const [error, setError] = useState('')
  const [replyingTo, setReplyingTo] = useState<number | null>(null)

  const load = useCallback(() => {
    apiRequest<TopicDetailDto>(`/api/topics/${encodeURIComponent(id ?? '')}`)
      .then((t) => {
        setTopic(t)
        setError('')
      })
      .catch((e: unknown) => setError(errorMessage(e)))
  }, [id])

  useEffect(load, [load])

  const childrenByParent = useMemo(() => {
    const map = new Map<number | null, CommentDto[]>()
    for (const c of topic?.comments ?? []) {
      const key = c.parentCommentId ?? null
      const list = map.get(key)
      if (list) list.push(c)
      else map.set(key, [c])
    }
    return map
  }, [topic])

  if (error) {
    return (
      <div className="narrow">
        <FormError>{error}</FormError>
      </div>
    )
  }
  if (!topic) return <div className="narrow">กำลังโหลด…</div>

  const topLevel = childrenByParent.get(null) ?? []

  return (
    <div className="narrow">
      <article className="post-full">
        <div className="pf-meta">
          <Link className="icon-btn solid back-btn" to="/" aria-label="กลับหน้าหลัก">
            ←
          </Link>
          <div className="who">
            <Link className="room" to={`/rooms/${topic.roomId}`}>
              <span className="r-dot" style={{ '--rc': roomColorVar(topic.roomColor) } as CSSProperties} />
              {topic.roomName}
            </Link>
            <span>
              โดย {topic.authorName} · <time dateTime={topic.createdAt}>{formatDateTime(topic.createdAt)}</time>
            </span>
          </div>
        </div>

        <h1 className="topic-title">{topic.title}</h1>

        {topic.tags.length > 0 && (
          <div className="flair">
            {topic.tags.map((tag) => (
              <Link key={tag} to={`/tags/${encodeURIComponent(tag)}`}>
                #{tag}
              </Link>
            ))}
          </div>
        )}

        <div className="prose">
          <p className="body">{topic.body}</p>
        </div>
      </article>

      <section className="comments" aria-label="รายการความเห็น">
        <div className="c-toolbar">
          <h2>ความเห็น</h2>
          <span className="c-count">{topic.comments.length}</span>
        </div>
        {topic.comments.length === 0 && <p className="empty">ยังไม่มีความเห็น</p>}
        {topLevel.map((c) => (
          <CommentNode
            key={c.id}
            comment={c}
            topicId={topic.id}
            depth={0}
            childrenByParent={childrenByParent}
            replyingTo={replyingTo}
            onToggleReply={(commentId) => setReplyingTo((prev) => (prev === commentId ? null : commentId))}
            onPosted={() => {
              setReplyingTo(null)
              load()
            }}
          />
        ))}
      </section>

      <CommentForm topicId={topic.id} parentCommentId={null} onPosted={load} />
    </div>
  )
}

function CommentNode({
  comment,
  topicId,
  depth,
  childrenByParent,
  replyingTo,
  onToggleReply,
  onPosted,
}: {
  comment: CommentDto
  topicId: number
  depth: number
  childrenByParent: Map<number | null, CommentDto[]>
  replyingTo: number | null
  onToggleReply: (commentId: number) => void
  onPosted: () => void
}) {
  const replies = childrenByParent.get(comment.id) ?? []
  const isReplying = replyingTo === comment.id

  return (
    <div className={depth > 0 ? 'comment reply' : 'comment'}>
      <div className="c-main">
        <div className="c-top">
          <span className="c-name">{comment.authorName}</span>
          <time dateTime={comment.createdAt}>{formatDateTime(comment.createdAt)}</time>
        </div>
        <div className="c-body">
          <p className="text">{comment.body}</p>
        </div>
        <div className="c-actions">
          <button className="link-btn" type="button" onClick={() => onToggleReply(comment.id)}>
            {isReplying ? 'ยกเลิก' : 'ตอบกลับ'}
          </button>
        </div>
        {isReplying && (
          <div className="reply-box">
            <CommentForm
              topicId={topicId}
              parentCommentId={comment.id}
              label={`ตอบกลับ ${comment.authorName}`}
              submitLabel="ส่งคำตอบกลับ"
              onPosted={onPosted}
            />
          </div>
        )}
      </div>

      {replies.length > 0 && (
        <div className={depth < 3 ? 'replies' : 'replies flat'}>
          {replies.map((r) => (
            <CommentNode
              key={r.id}
              comment={r}
              topicId={topicId}
              depth={depth + 1}
              childrenByParent={childrenByParent}
              replyingTo={replyingTo}
              onToggleReply={onToggleReply}
              onPosted={onPosted}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function CommentForm({
  topicId,
  parentCommentId,
  label = 'ความเห็น',
  submitLabel = 'ส่งความเห็น',
  onPosted,
}: {
  topicId: number
  parentCommentId: number | null
  label?: string
  submitLabel?: string
  onPosted: () => void
}) {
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
      const payload: CreateCommentRequest =
        parentCommentId === null
          ? { authorName: username, body }
          : { authorName: username, body, parentCommentId }
      await apiRequest<CommentDto>(`/api/topics/${topicId}/comments`, {
        method: 'POST',
        body: payload,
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
    <form className={parentCommentId === null ? 'card form-card' : 'reply-form'} onSubmit={submit}>
      {!username && <p className="gate">ตั้งชื่อผู้ใช้ด้านบนก่อนแสดงความเห็น</p>}
      <Field label={label} name="body" errorKey="Body" errors={fieldErrors} multiline value={body} onChange={setBody} />
      {fieldErrors.AuthorName?.map((m) => <FormError key={m}>{m}</FormError>)}
      {fieldErrors.ParentCommentId?.map((m) => <FormError key={m}>{m}</FormError>)}
      {error !== null && Object.keys(fieldErrors).length === 0 && <FormError>{errorMessage(error)}</FormError>}
      <div className="row">
        <button className="btn btn-honey btn-sm" type="submit" disabled={busy || !username}>
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
