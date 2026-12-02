import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { apiRequest } from './api/client'
import type { RoomDto, TagDto } from './api/types'

interface BoardContextValue {
  rooms: RoomDto[]
  tags: TagDto[]
  refresh: () => void
}

const BoardContext = createContext<BoardContextValue | null>(null)

export function BoardProvider({ children }: { children: ReactNode }) {
  const [rooms, setRooms] = useState<RoomDto[]>([])
  const [tags, setTags] = useState<TagDto[]>([])

  const refresh = useCallback(() => {
    void apiRequest<RoomDto[]>('/api/rooms')
      .then(setRooms)
      .catch(() => {
        /* individual pages surface network errors */
      })
    void apiRequest<TagDto[]>('/api/tags')
      .then(setTags)
      .catch(() => {
        /* individual pages surface network errors */
      })
  }, [])

  useEffect(refresh, [refresh])

  return <BoardContext.Provider value={{ rooms, tags, refresh }}>{children}</BoardContext.Provider>
}

export function useBoard(): BoardContextValue {
  const ctx = useContext(BoardContext)
  if (!ctx) throw new Error('useBoard must be used within BoardProvider')
  return ctx
}
