import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'

vi.mock('y-webrtc', () => {
  class MockWebrtcProvider {
    awareness = {
      getStates: () => new Map([[1, {}]]),
      on: vi.fn(),
    }
    connected = true
    destroy = vi.fn()
    constructor() {}
  }
  return { WebrtcProvider: MockWebrtcProvider }
})

const storage: Record<string, string> = {}
vi.stubGlobal('localStorage', {
  getItem: (key: string) => storage[key] ?? null,
  setItem: (key: string, val: string) => { storage[key] = val },
  removeItem: (key: string) => { delete storage[key] },
})

vi.stubGlobal('btoa', (s: string) => Buffer.from(s, 'binary').toString('base64'))
vi.stubGlobal('atob', (s: string) => Buffer.from(s, 'base64').toString('binary'))

import { useBoard } from '@/composables/useBoard'

describe('useBoard', () => {
  beforeEach(() => {
    for (const key of Object.keys(storage)) delete storage[key]
  })

  it('starts with empty state when no roomId', () => {
    const roomId = ref('')
    const board = useBoard(roomId)
    expect(board.tasks.value).toEqual([])
    expect(board.scopes.value).toEqual([])
  })

  it('initializes 10 scopes when roomId is set', async () => {
    const roomId = ref('init-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()
    expect(board.tasks.value).toEqual([])
    expect(board.scopes.value).toHaveLength(10)
    expect(board.scopes.value.every(s => s.name === '')).toBe(true)
    expect(board.scopes.value.every(s => s.risky === false)).toBe(true)
  })

  it('adds tasks to the dump', async () => {
    const roomId = ref('add-task-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    board.addTask('First task')
    await nextTick()
    expect(board.tasks.value).toHaveLength(1)
    expect(board.tasks.value[0].text).toBe('First task')
    expect(board.tasks.value[0].scopeId).toBeNull()
  })

  it('moves tasks between dump and scopes', async () => {
    const roomId = ref('move-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    board.addTask('Task A')
    await nextTick()
    const taskId = board.tasks.value[0].id

    const scopeId = board.scopes.value[0].id
    board.moveTask(taskId, scopeId)
    await nextTick()
    expect(board.tasks.value[0].scopeId).toBe(scopeId)

    board.moveTask(taskId, null)
    await nextTick()
    expect(board.tasks.value[0].scopeId).toBeNull()
  })

  it('toggles risk flag on scopes', async () => {
    const roomId = ref('risk-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    const scopeId = board.scopes.value[0].id
    expect(board.scopes.value[0].risky).toBe(false)

    board.toggleRisk(scopeId)
    await nextTick()
    expect(board.scopes.value[0].risky).toBe(true)

    board.toggleRisk(scopeId)
    await nextTick()
    expect(board.scopes.value[0].risky).toBe(false)
  })

  it('renames scopes', async () => {
    const roomId = ref('rename-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    const scopeId = board.scopes.value[0].id
    expect(board.scopes.value[0].name).toBe('')

    board.renameScope(scopeId, 'Auth Flow')
    await nextTick()
    expect(board.scopes.value[0].name).toBe('Auth Flow')
  })

  it('deletes a task', async () => {
    const roomId = ref('delete-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    board.addTask('Task to delete')
    await nextTick()
    expect(board.tasks.value).toHaveLength(1)

    board.deleteTask(board.tasks.value[0].id)
    await nextTick()
    expect(board.tasks.value).toHaveLength(0)
  })

  it('deleting a scope moves tasks back to dump', async () => {
    const roomId = ref('del-scope-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    board.addTask('Task in scope')
    await nextTick()
    const taskId = board.tasks.value[0].id

    const scopeId = board.scopes.value[0].id
    board.moveTask(taskId, scopeId)
    await nextTick()
    expect(board.tasks.value[0].scopeId).toBe(scopeId)

    board.deleteScope(scopeId)
    await nextTick()
    expect(board.scopes.value).toHaveLength(9)
    expect(board.tasks.value[0].scopeId).toBeNull()
  })

  it('adds tasks directly to a scope', async () => {
    const roomId = ref('scope-add-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    const scopeId = board.scopes.value[0].id
    board.addTask('Scoped task', scopeId)
    await nextTick()
    expect(board.tasks.value).toHaveLength(1)
    expect(board.tasks.value[0].scopeId).toBe(scopeId)
    expect(board.tasks.value[0].text).toBe('Scoped task')
  })

  it('persists Yjs state to localStorage', async () => {
    const roomId = ref('persist-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    board.addTask('Persistent task')
    await nextTick()

    const saved = storage['kickoff-persist-room']
    expect(saved).toBeDefined()
    expect(typeof saved).toBe('string')
    expect(saved.length).toBeGreaterThan(0)
  })

  it('adds a blocker to a scope', async () => {
    const roomId = ref('blocker-add-room')
    const board = useBoard(roomId)
    await nextTick(); await nextTick()
    const s0 = board.scopes.value[0].id
    const s1 = board.scopes.value[1].id
    board.addBlocker(s1, s0) // s1 is blocked by s0
    await nextTick()
    expect(board.scopes.value[1].blockedBy).toEqual([s0])
  })

  it('prevents duplicate blockers', async () => {
    const roomId = ref('blocker-dup-room')
    const board = useBoard(roomId)
    await nextTick(); await nextTick()
    const s0 = board.scopes.value[0].id
    const s1 = board.scopes.value[1].id
    board.addBlocker(s1, s0)
    board.addBlocker(s1, s0)
    await nextTick()
    expect(board.scopes.value[1].blockedBy).toEqual([s0])
  })

  it('prevents self-blocking', async () => {
    const roomId = ref('blocker-self-room')
    const board = useBoard(roomId)
    await nextTick(); await nextTick()
    const s0 = board.scopes.value[0].id
    board.addBlocker(s0, s0)
    await nextTick()
    expect(board.scopes.value[0].blockedBy).toEqual([])
  })

  it('removes a blocker from a scope', async () => {
    const roomId = ref('blocker-del-room')
    const board = useBoard(roomId)
    await nextTick(); await nextTick()
    const s0 = board.scopes.value[0].id
    const s1 = board.scopes.value[1].id
    board.addBlocker(s1, s0)
    await nextTick()
    board.removeBlocker(s1, s0)
    await nextTick()
    expect(board.scopes.value[1].blockedBy).toEqual([])
  })

  it('deleting a scope removes it from other scopes blockedBy', async () => {
    const roomId = ref('blocker-cascade-room')
    const board = useBoard(roomId)
    await nextTick(); await nextTick()
    const s0 = board.scopes.value[0].id
    const s1 = board.scopes.value[1].id
    const s2 = board.scopes.value[2].id
    board.addBlocker(s1, s0) // s1 blocked by s0
    board.addBlocker(s2, s0) // s2 blocked by s0
    await nextTick()
    expect(board.scopes.value[1].blockedBy).toEqual([s0])
    expect(board.scopes.value[2].blockedBy).toEqual([s0])
    board.deleteScope(s0)
    await nextTick()
    // s0 is gone, s1 and s2 shifted — find them by id
    const s1scope = board.scopes.value.find(s => s.id === s1)
    const s2scope = board.scopes.value.find(s => s.id === s2)
    expect(s1scope?.blockedBy).toEqual([])
    expect(s2scope?.blockedBy).toEqual([])
  })

  it('adds a new scope beyond initial 10', async () => {
    const roomId = ref('add-scope-room')
    const board = useBoard(roomId)
    await nextTick(); await nextTick()
    expect(board.scopes.value).toHaveLength(10)
    board.addScope()
    await nextTick()
    expect(board.scopes.value).toHaveLength(11)
    expect(board.scopes.value[10].name).toBe('')
    expect(board.scopes.value[10].risky).toBe(false)
    expect(board.scopes.value[10].blockedBy).toEqual([])
  })

  it('exposes getYDoc function', async () => {
    const roomId = ref('ydoc-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    const doc = board.getYDoc()
    expect(doc).not.toBeNull()
  })
})
