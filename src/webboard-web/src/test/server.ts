import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { CommentDto, CreateCommentRequest, CreateTopicRequest, TopicDetailDto, TopicSummaryDto } from '../api/types'

export const topicSummary = (over: Partial<TopicSummaryDto> = {}): TopicSummaryDto => ({
  id: 1,
  title: 'Hello board',
  authorName: 'Ton',
  createdAt: '2026-10-31T08:00:00Z',
  commentCount: 0,
  ...over,
})

export const topicDetail = (over: Partial<TopicDetailDto> = {}): TopicDetailDto => ({
  id: 1,
  title: 'Hello board',
  body: 'First post',
  authorName: 'Ton',
  createdAt: '2026-10-31T08:00:00Z',
  comments: [],
  ...over,
})

export const problem = (status: number, detail: string) =>
  HttpResponse.json(
    { status, detail, title: detail },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )

export const handlers = [
  http.get('/api/topics', () => HttpResponse.json([topicSummary()])),
  http.get('/api/topics/:id', () => HttpResponse.json(topicDetail())),
  // POSTs echo the authorName they were sent, as the API stores it as the Author.
  http.post('/api/topics', async ({ request }) => {
    const body = (await request.json()) as CreateTopicRequest
    return HttpResponse.json(topicSummary({ id: 2, title: body.title, authorName: body.authorName }), { status: 201 })
  }),
  http.post('/api/topics/:id/comments', async ({ request, params }) => {
    const body = (await request.json()) as CreateCommentRequest
    const comment: CommentDto = {
      id: 9,
      topicId: Number(params.id),
      parentCommentId: body.parentCommentId ?? null,
      authorName: body.authorName,
      body: body.body,
      createdAt: '2026-10-31T09:00:00Z',
    }
    return HttpResponse.json(comment, { status: 201 })
  }),
]

export const requestedPaths: string[] = []

export const server = setupServer(...handlers)
