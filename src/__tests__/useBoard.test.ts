import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'

vi.mock('y-partykit/provider', () => {
  class MockYPartyKitProvider {
    awareness = {
      getStates: () => new Map([[1, {}]]),
      on: vi.fn(),
    }
    synced = true
    destroy = vi.fn()
    constructor() {}
    // Fire the initial-sync handler immediately so scope seeding runs.
    on(event: string, cb: (...args: any[]) => void) {
      if (event === 'synced') cb(true)
    }
  }
  return { default: MockYPartyKitProvider }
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

  it('reorders scopes', async () => {
    const roomId = ref('reorder-scope-room')
    const board = useBoard(roomId)
    await nextTick(); await nextTick()
    const ids = board.scopes.value.map(s => s.id)
    // Reverse the order
    const reversed = [...ids].reverse()
    board.reorderScopes(reversed)
    await nextTick()
    expect(board.scopes.value.map(s => s.id)).toEqual(reversed)
  })

  it('reorder preserves scope data', async () => {
    const roomId = ref('reorder-data-room')
    const board = useBoard(roomId)
    await nextTick(); await nextTick()
    const s0 = board.scopes.value[0].id
    board.renameScope(s0, 'First')
    board.toggleRisk(s0)
    await nextTick()
    // Move first scope to last
    const ids = board.scopes.value.map(s => s.id)
    const reordered = [...ids.slice(1), ids[0]]
    board.reorderScopes(reordered)
    await nextTick()
    const moved = board.scopes.value[board.scopes.value.length - 1]
    expect(moved.id).toBe(s0)
    expect(moved.name).toBe('First')
    expect(moved.risky).toBe(true)
  })

  it('auto-sorts scopes by risk and dependency priority', async () => {
    const roomId = ref('autosort-room')
    const board = useBoard(roomId)
    await nextTick(); await nextTick()
    // Setup: s0 blocks s1 (risky), s2 is risky, s3 blocks s4 and s5
    const s0 = board.scopes.value[0].id
    const s1 = board.scopes.value[1].id
    const s2 = board.scopes.value[2].id
    const s3 = board.scopes.value[3].id
    const s4 = board.scopes.value[4].id
    const s5 = board.scopes.value[5].id
    board.toggleRisk(s1) // s1 is risky
    board.toggleRisk(s2) // s2 is risky
    board.addBlocker(s1, s0) // s1 blocked by s0 → s0 blocks a risky scope
    board.addBlocker(s4, s3) // s4 blocked by s3
    board.addBlocker(s5, s3) // s5 blocked by s3 → s3 has 2 dependents
    await nextTick()
    board.autoSortScopes()
    await nextTick()
    const sorted = board.scopes.value.map(s => s.id)
    // s0 should be first (blocks risky s1)
    expect(sorted[0]).toBe(s0)
    // s1 and s2 are risky — should come next (order between them by dependents then index)
    expect(sorted.indexOf(s1)).toBeLessThan(sorted.indexOf(s3))
    expect(sorted.indexOf(s2)).toBeLessThan(sorted.indexOf(s3))
    // s3 has 2 dependents but no risk — should come after risky scopes
    expect(sorted.indexOf(s3)).toBeLessThan(sorted.indexOf(s4))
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
