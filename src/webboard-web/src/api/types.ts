// DTOs from task-plans/spec/spec-webboard-mvp.md §3 (JSON is camelCase).
// `authorName` on create requests is the name the viewer typed; there are no accounts.

export interface TopicSummaryDto {
  id: number
  title: string
  authorName: string
  createdAt: string
  commentCount: number
}

export interface CommentDto {
  id: number
  topicId: number
  parentCommentId: number | null
  authorName: string
  body: string
  createdAt: string
}

export interface TopicDetailDto {
  id: number
  title: string
  body: string
  authorName: string
  createdAt: string
  comments: CommentDto[]
}

export interface CreateTopicRequest {
  authorName: string
  title: string
  body: string
}

export interface CreateCommentRequest {
  authorName: string
  body: string
  parentCommentId?: number | null
}
