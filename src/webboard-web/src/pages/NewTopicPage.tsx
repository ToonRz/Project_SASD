import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { apiRequest } from '../api/client'
import type { CreateTopicRequest, TopicSummaryDto } from '../api/types'
import { useBoard } from '../BoardContext'
import { Field, FormError, RoomIcon, errorMessage, fieldErrorsOf, normalizeTag } from '../components'
import { useUsername } from '../identity/UsernameContext'

const MAX_TAGS = 5
const MAX_TAG_LEN = 30

export default function NewTopicPage() {
  const { username } = useUsername()
  const { rooms, refresh } = useBoard()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const initialRoomId = Number(searchParams.get('roomId')) || 1
  const [roomId, setRoomId] = useState<number>(initialRoomId)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [tagDraft, setTagDraft] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  function addTag(raw: string) {
    const clean = normalizeTag(raw)
    if (!clean || clean.length > MAX_TAG_LEN) return
    if (tags.includes(clean) || tags.length >= MAX_TAGS) return
    setTags((prev) => [...prev, clean])
    setTagDraft('')
  }

  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(tagDraft)
    }
  }

  function removeTag(name: string) {
    setTags((prev) => prev.filter((t) => t !== name))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!username) return
    const finalTags = tagDraft.trim() ? [...new Set([...tags, normalizeTag(tagDraft)].filter(Boolean))] : tags
    setBusy(true)
    setError(null)
    try {
      const created = await apiRequest<TopicSummaryDto>('/api/topics', {
        method: 'POST',
        body: { authorName: username, roomId, title, body, tags: finalTags } satisfies CreateTopicRequest,
      })
      refresh()
      navigate(`/topics/${created.id}`)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  const fieldErrors = fieldErrorsOf(error)

  return (
    <div className="narrow">
      <div className="plain-head">
        <h1>ตั้งกระทู้ใหม่</h1>
        <p>เลือกห้อง ใส่หัวข้อและเนื้อหา พร้อมติดแท็กได้สูงสุด {MAX_TAGS} แท็ก</p>
      </div>

      <form className="card form-card" onSubmit={submit}>
        {!username && <p className="gate">ตั้งชื่อผู้ใช้ด้านบนก่อนตั้งกระทู้</p>}

        <div className="field">
          <label htmlFor="room-select">ห้อง</label>
          <div className="room-picker" role="radiogroup" aria-label="เลือกห้อง">
            {rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={roomId === r.id}
                className={roomId === r.id ? 'room-opt active' : 'room-opt'}
                onClick={() => setRoomId(r.id)}
              >
                <RoomIcon icon={r.icon} color={r.color} size="sm" />
                <span>{r.name}</span>
              </button>
            ))}
          </div>
          {fieldErrors.RoomId?.map((m) => <span className="err" key={m}>{m}</span>)}
        </div>

        <Field label="หัวข้อกระทู้" name="title" errorKey="Title" errors={fieldErrors} placeholder="ไม่เกิน 200 ตัวอักษร" maxLength={200} value={title} onChange={setTitle} />
        <Field label="เนื้อหา" name="body" errorKey="Body" errors={fieldErrors} multiline placeholder="เขียนรายละเอียดกระทู้..." value={body} onChange={setBody} />

        <div className="field">
          <label htmlFor="tag-input">แท็ก (ไม่บังคับ, สูงสุด {MAX_TAGS} แท็ก)</label>
          <div className="tag-input-row">
            <input
              id="tag-input"
              type="text"
              placeholder="พิมพ์ชื่อแท็กแล้วกด Enter เช่น dotnet, sasd"
              maxLength={MAX_TAG_LEN}
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={handleTagKeyDown}
              disabled={tags.length >= MAX_TAGS}
            />
            <button className="btn btn-white btn-sm" type="button" onClick={() => addTag(tagDraft)} disabled={!tagDraft.trim() || tags.length >= MAX_TAGS}>
              เพิ่มแท็ก
            </button>
          </div>
          {tags.length > 0 && (
            <div className="tag-cloud" style={{ marginTop: 8 }}>
              {tags.map((t) => (
                <span className="chip" key={t}>
                  #{t}
                  <button type="button" className="chip-x" aria-label={`ลบแท็ก ${t}`} onClick={() => removeTag(t)}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
          {fieldErrors.Tags?.map((m) => <span className="err" key={m}>{m}</span>)}
        </div>

        {fieldErrors.AuthorName?.map((m) => <FormError key={m}>{m}</FormError>)}
        {error !== null && Object.keys(fieldErrors).length === 0 && <FormError>{errorMessage(error)}</FormError>}

        <div className="row">
          <Link className="btn btn-ghost" to="/">
            ยกเลิก
          </Link>
          <button className="btn btn-honey" type="submit" disabled={busy || !username}>
            ตั้งกระทู้
          </button>
        </div>
      </form>
    </div>
  )
}
