import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type {
  CommentDto,
  CreateCommentRequest,
  CreateTopicRequest,
  RoomDto,
  TagDto,
  TopicDetailDto,
  TopicSummaryDto,
} from '../api/types'

export const defaultRooms: RoomDto[] = [
  { id: 1, name: 'ทั่วไป', description: 'คุยเรื่องทั่วไป', color: 'caramel', icon: 'i-chat', sticker: 'คุยเล่นได้', topicCount: 1 },
  { id: 3, name: 'เทคโนโลยี', description: 'โค้ดและฐานข้อมูล', color: 'honey', icon: 'i-code', sticker: 'ถามได้ทุกบั๊ก', topicCount: 0 },
]

export const defaultTags: TagDto[] = [{ name: 'dotnet', topicCount: 1 }]

export const topicSummary = (over: Partial<TopicSummaryDto> = {}): TopicSummaryDto => ({
  id: 1,
  roomId: 1,
  roomName: 'ทั่วไป',
  roomColor: 'caramel',
  title: 'Hello board',
  bodyExcerpt: 'First post',
  authorName: 'Ton',
  createdAt: '2026-10-31T08:00:00Z',
  commentCount: 0,
  tags: ['dotnet'],
  ...over,
})

export const topicDetail = (over: Partial<TopicDetailDto> = {}): TopicDetailDto => ({
  id: 1,
  roomId: 1,
  roomName: 'ทั่วไป',
  roomColor: 'caramel',
  title: 'Hello board',
  body: 'First post',
  authorName: 'Ton',
  createdAt: '2026-10-31T08:00:00Z',
  tags: ['dotnet'],
  comments: [],
  ...over,
})

export const problem = (status: number, detail: string) =>
  HttpResponse.json(
    { status, detail, title: detail },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )

export const handlers = [
  http.get('/api/rooms', () => HttpResponse.json(defaultRooms)),
  http.get('/api/tags', () => HttpResponse.json(defaultTags)),
  http.get('/api/topics', () => HttpResponse.json([topicSummary()])),
  http.get('/api/topics/:id', () => HttpResponse.json(topicDetail())),
  http.post('/api/topics', async ({ request }) => {
    const body = (await request.json()) as CreateTopicRequest
    return HttpResponse.json(
      topicSummary({ id: 2, roomId: body.roomId, title: body.title, authorName: body.authorName, tags: body.tags ?? [] }),
      { status: 201 },
    )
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
