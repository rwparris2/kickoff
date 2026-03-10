import { describe, it, expect, vi, beforeEach } from 'vitest'

const locationMock = {
  pathname: '/',
  origin: 'http://localhost:5173',
  hash: '',
}
const historyMock = {
  replaceState: vi.fn(),
}
vi.stubGlobal('location', locationMock)
vi.stubGlobal('history', historyMock)

import { useRoom } from '@/composables/useRoom'

describe('useRoom', () => {
  beforeEach(() => {
    locationMock.pathname = '/'
    historyMock.replaceState.mockClear()
  })

  it('exports roomId and shareUrl', () => {
    const { roomId, shareUrl } = useRoom()
    expect(roomId.value).toBe('')
    expect(typeof shareUrl).toBe('function')
  })

  it('shareUrl returns a properly formed URL', () => {
    const { roomId, shareUrl } = useRoom()
    roomId.value = 'abc123'
    expect(shareUrl()).toBe('http://localhost:5173/abc123')
  })
})
