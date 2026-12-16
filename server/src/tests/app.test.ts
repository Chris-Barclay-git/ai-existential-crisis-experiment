import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'

describe('createApp', () => {
  it('answers GET /api/health with status ok', async () => {
    // Arrange
    const app = createApp()

    // Act
    const response = await request(app).get('/api/health')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })

  it('sends the health answer as JSON', async () => {
    // Arrange
    const app = createApp()

    // Act
    const response = await request(app).get('/api/health')

    // Assert
    expect(response.headers['content-type']).toMatch(/application\/json/)
  })
})
