import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { ApiError, apiRequest } from './client'
import { problem, server } from '../test/server'

describe('apiRequest', () => {
  it('parses JSON and sends no Authorization header', async () => {
    server.use(
      http.get('/api/topics', ({ request }) => HttpResponse.json({ header: request.headers.get('Authorization') })),
    )
    await expect(apiRequest('/api/topics')).resolves.toEqual({ header: null })
  })

  it('throws ApiError with the Problem Details message', async () => {
    server.use(http.get('/api/topics/99', () => problem(404, 'Topic not found.')))
    await expect(apiRequest('/api/topics/99')).rejects.toMatchObject({ status: 404, message: 'Topic not found.' })
  })

  it('turns validation Problem Details into field errors', async () => {
    server.use(
      http.post('/api/topics', () =>
        HttpResponse.json(
          { status: 400, title: 'One or more validation errors occurred.', errors: { Title: ['too long'] } },
          { status: 400 },
        ),
      ),
    )
    const err = await apiRequest('/api/topics', { method: 'POST', body: {} }).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).fieldErrors).toEqual({ Title: ['too long'] })
  })
})
