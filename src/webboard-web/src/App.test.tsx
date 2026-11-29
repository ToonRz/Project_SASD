import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { CommentDto, CreateCommentRequest, CreateTopicRequest } from './api/types'
import { problem, requestedPaths, server, topicDetail, topicSummary } from './test/server'
import { renderApp } from './test/render'

describe('without a username', () => {
  it('shows the new-topic form with a hint and a disabled submit', async () => {
    renderApp('/')
    await screen.findByText('Hello board')
    expect(screen.getByLabelText('หัวข้อกระทู้')).toBeInTheDocument()
    expect(screen.getByText(/ตั้งชื่อผู้ใช้ด้านบนก่อนตั้งกระทู้/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ตั้งกระทู้' })).toBeDisabled()
  })

  it('shows the comment form with a hint and a disabled submit', async () => {
    renderApp('/topics/1')
    await screen.findByText('First post')
    expect(screen.getByLabelText('ความเห็น')).toBeInTheDocument()
    expect(screen.getByText(/ตั้งชื่อผู้ใช้ด้านบนก่อนแสดงความเห็น/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ส่งความเห็น' })).toBeDisabled()
  })

  it('has no login or register pages any more', async () => {
    renderApp('/login')
    expect(await screen.findByText('ไม่พบหน้านี้')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'เข้าสู่ระบบ' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'สมัครสมาชิก' })).not.toBeInTheDocument()
  })
})

describe('with a username', () => {
  it('sends the trimmed username as authorName when creating a topic, without a token', async () => {
    let sent: CreateTopicRequest | null = null
    let authHeader: string | null = 'unset'
    server.use(
      http.post('/api/topics', async ({ request }) => {
        authHeader = request.headers.get('Authorization')
        sent = (await request.json()) as CreateTopicRequest
        return HttpResponse.json(topicSummary({ id: 2, title: sent.title, authorName: sent.authorName }), { status: 201 })
      }),
    )
    renderApp('/')
    const ue = userEvent.setup()
    await ue.type(screen.getByLabelText('ชื่อผู้ใช้'), '  Ton  ')
    await ue.type(await screen.findByLabelText('หัวข้อกระทู้'), 'New one')
    await ue.type(screen.getByLabelText('เนื้อหา'), 'Body')
    expect(screen.queryByText(/ตั้งชื่อผู้ใช้ด้านบน/)).not.toBeInTheDocument()
    await ue.click(screen.getByRole('button', { name: 'ตั้งกระทู้' }))
    await waitFor(() => expect(sent).toEqual({ authorName: 'Ton', title: 'New one', body: 'Body' }))
    expect(authHeader).toBeNull()
  })

  it('keeps the username across a remount via localStorage', async () => {
    const first = renderApp('/')
    const ue = userEvent.setup()
    await ue.type(screen.getByLabelText('ชื่อผู้ใช้'), 'Ton')
    first.unmount()

    renderApp('/')
    expect(screen.getByLabelText('ชื่อผู้ใช้')).toHaveValue('Ton')
    await screen.findByText('Hello board')
    expect(screen.getByRole('button', { name: 'ตั้งกระทู้' })).toBeEnabled()
  })

  it('caps the username at 30 characters', async () => {
    renderApp('/')
    const ue = userEvent.setup()
    await ue.type(screen.getByLabelText('ชื่อผู้ใช้'), 'x'.repeat(40))
    expect(screen.getByLabelText('ชื่อผู้ใช้')).toHaveValue('x'.repeat(30))
  })

  it('posts a comment with authorName and shows it', async () => {
    let sent: CreateCommentRequest | null = null
    let comments: CommentDto[] = []
    server.use(
      http.get('/api/topics/1', () => HttpResponse.json(topicDetail({ comments }))),
      http.post('/api/topics/1/comments', async ({ request }) => {
        sent = (await request.json()) as CreateCommentRequest
        const comment: CommentDto = {
          id: 9,
          topicId: 1,
          parentCommentId: null,
          authorName: sent.authorName,
          body: sent.body,
          createdAt: '2026-10-31T09:00:00Z',
        }
        comments = [comment]
        return HttpResponse.json(comment, { status: 201 })
      }),
    )
    renderApp('/topics/1')
    const ue = userEvent.setup()
    await ue.type(screen.getByLabelText('ชื่อผู้ใช้'), 'Mai')
    await ue.type(await screen.findByLabelText('ความเห็น'), 'Nice')
    await ue.click(screen.getByRole('button', { name: 'ส่งความเห็น' }))
    expect(await screen.findByText('Nice')).toBeInTheDocument()
    expect(screen.getByText('Mai')).toBeInTheDocument()
    expect(sent).toEqual({ authorName: 'Mai', body: 'Nice' })
  })
})

describe('rendering of API data', () => {
  it('renders a <script> title as text, not markup', async () => {
    const evil = '<script>alert(1)</script>'
    server.use(
      http.get('/api/topics', () => HttpResponse.json([topicSummary({ title: evil })])),
      http.get('/api/topics/1', () => HttpResponse.json(topicDetail({ title: evil, body: evil }))),
    )
    const first = renderApp('/')
    expect(await screen.findByText(evil)).toBeInTheDocument()
    expect(first.container.querySelector('script')).toBeNull()
    first.unmount()
    const second = renderApp('/topics/1')
    expect(await screen.findByRole('heading', { name: evil })).toBeInTheDocument()
    expect(second.container.querySelector('script')).toBeNull()
  })

  it('shows createdAt (UTC) in local time', async () => {
    renderApp('/')
    const row = (await screen.findByText('Hello board')).closest('li')!
    // setup.ts pins TZ=Asia/Bangkok (UTC+7): 08:00Z -> 15:00
    expect(within(row).getByText(/15:00/)).toBeInTheDocument()
  })

  it('only calls URLs under /api/', async () => {
    renderApp('/')
    await screen.findByText('Hello board')
    expect(requestedPaths.length).toBeGreaterThan(0)
    expect(requestedPaths.every((u) => u.startsWith('/api/'))).toBe(true)
  })

  it('shows the API message for a missing topic', async () => {
    server.use(http.get('/api/topics/99', () => problem(404, 'Topic not found.')))
    renderApp('/topics/99')
    expect(await screen.findByText('Topic not found.')).toBeInTheDocument()
  })
})

describe('theme toggle', () => {
  it('switches the page between light and dark', async () => {
    renderApp('/')
    const ue = userEvent.setup()
    const toggle = await screen.findByRole('button', { name: /ธีม/ })
    await ue.click(toggle)
    const first = document.documentElement.dataset.theme
    expect(['light', 'dark']).toContain(first)
    await ue.click(toggle)
    expect(document.documentElement.dataset.theme).not.toBe(first)
  })
})
