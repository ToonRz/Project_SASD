// DTOs matching Webboard.Api (JSON is camelCase).
// `authorName` on create requests is the name the viewer typed; there are no accounts.

export interface RoomDto {
  id: number
  name: string
  description: string
  color: string
  icon: string
  sticker: string | null
  topicCount: number
}

export interface TagDto {
  name: string
  topicCount: number
}

export interface TopicSummaryDto {
  id: number
  roomId: number
  roomName: string
  roomColor: string
  title: string
  bodyExcerpt: string
  authorName: string
  createdAt: string
  commentCount: number
  tags: string[]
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
  roomId: number
  roomName: string
  roomColor: string
  title: string
  body: string
  authorName: string
  createdAt: string
  tags: string[]
  comments: CommentDto[]
}

export interface CreateTopicRequest {
  authorName: string
  roomId: number
  title: string
  body: string
  tags?: string[]
}

export interface CreateCommentRequest {
  authorName: string
  body: string
  parentCommentId?: number | null
}
