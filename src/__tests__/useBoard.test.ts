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

  it('starts with empty state', () => {
    const roomId = ref('')
    const board = useBoard(roomId)
    expect(board.tasks.value).toEqual([])
    expect(board.scopes.value).toEqual([])
    expect(board.dependencies.value).toEqual([])
  })

  it('initializes when roomId is set', async () => {
    const roomId = ref('init-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()
    expect(board.tasks.value).toEqual([])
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

  it('adds scopes up to max 10', async () => {
    const roomId = ref('max-scopes-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    for (let i = 0; i < 10; i++) {
      const scope = board.addScope()
      expect(scope).not.toBeNull()
    }
    await nextTick()
    expect(board.scopes.value).toHaveLength(10)

    const extra = board.addScope()
    expect(extra).toBeNull()
    expect(board.scopes.value).toHaveLength(10)
  })

  it('moves tasks between dump and scopes', async () => {
    const roomId = ref('move-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    board.addTask('Task A')
    await nextTick()
    const taskId = board.tasks.value[0].id

    const scope = board.addScope()!
    await nextTick()
    board.moveTask(taskId, scope.id)
    await nextTick()
    expect(board.tasks.value[0].scopeId).toBe(scope.id)

    board.moveTask(taskId, null)
    await nextTick()
    expect(board.tasks.value[0].scopeId).toBeNull()
  })

  it('toggles risk flag on scopes', async () => {
    const roomId = ref('risk-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    const scope = board.addScope()!
    await nextTick()
    expect(board.scopes.value[0].risky).toBe(false)

    board.toggleRisk(scope.id)
    await nextTick()
    expect(board.scopes.value[0].risky).toBe(true)

    board.toggleRisk(scope.id)
    await nextTick()
    expect(board.scopes.value[0].risky).toBe(false)
  })

  it('renames scopes', async () => {
    const roomId = ref('rename-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    const scope = board.addScope()!
    await nextTick()
    expect(board.scopes.value[0].name).toBe('')

    board.renameScope(scope.id, 'Auth Flow')
    await nextTick()
    expect(board.scopes.value[0].name).toBe('Auth Flow')
  })

  it('adds and removes dependencies', async () => {
    const roomId = ref('deps-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    const s1 = board.addScope()!
    const s2 = board.addScope()!
    await nextTick()

    board.addDependency(s1.id, s2.id)
    await nextTick()
    expect(board.dependencies.value).toHaveLength(1)

    // No duplicates
    board.addDependency(s1.id, s2.id)
    await nextTick()
    expect(board.dependencies.value).toHaveLength(1)

    // No self-dependency
    board.addDependency(s1.id, s1.id)
    await nextTick()
    expect(board.dependencies.value).toHaveLength(1)

    board.removeDependency(s1.id, s2.id)
    await nextTick()
    expect(board.dependencies.value).toHaveLength(0)
  })

  it('deletes tasks and children', async () => {
    const roomId = ref('delete-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    board.addTask('Parent')
    await nextTick()
    const parentId = board.tasks.value[0].id

    board.addTask('Child', null, parentId)
    await nextTick()
    expect(board.tasks.value).toHaveLength(2)

    board.deleteTask(parentId)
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

    const scope = board.addScope()!
    await nextTick()
    board.moveTask(taskId, scope.id)
    await nextTick()
    expect(board.tasks.value[0].scopeId).toBe(scope.id)

    board.deleteScope(scope.id)
    await nextTick()
    expect(board.scopes.value).toHaveLength(0)
    expect(board.tasks.value[0].scopeId).toBeNull()
  })

  it('persists Yjs state to localStorage', async () => {
    const roomId = ref('persist-room')
    const board = useBoard(roomId)
    await nextTick()
    await nextTick()

    board.addTask('Persistent task')
    await nextTick()

    // Should have saved binary Yjs state (base64 encoded)
    const saved = storage['kickoff-persist-room']
    expect(saved).toBeDefined()
    expect(typeof saved).toBe('string')
    expect(saved.length).toBeGreaterThan(0)
  })
})
