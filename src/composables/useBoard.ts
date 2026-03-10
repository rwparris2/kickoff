import { ref, watch, onUnmounted, type Ref } from 'vue'
import * as Y from 'yjs'
import { WebrtcProvider } from 'y-webrtc'
import type { Task, Scope, Dependency } from '@/types'

const MAX_SCOPES = 10

function uid(): string {
  return Math.random().toString(36).substring(2, 10)
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function fromBase64(str: string): Uint8Array {
  const binary = atob(str)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function useBoard(roomId: Ref<string>) {
  const tasks = ref<Task[]>([])
  const scopes = ref<Scope[]>([])
  const dependencies = ref<Dependency[]>([])
  const peerCount = ref(0)

  let ydoc: Y.Doc | null = null
  let provider: WebrtcProvider | null = null
  let yTasks: Y.Array<any> | null = null
  let yScopes: Y.Array<any> | null = null
  let yDeps: Y.Array<any> | null = null

  const STORAGE_KEY = () => `kickoff-${roomId.value}`

  function syncFromYjs() {
    if (!yTasks || !yScopes || !yDeps || !ydoc) return
    tasks.value = yTasks.toArray()
    scopes.value = yScopes.toArray()
    dependencies.value = yDeps.toArray()
    // Persist Yjs binary state (preserves internal IDs for proper CRDT merge)
    if (roomId.value) {
      const state = Y.encodeStateAsUpdate(ydoc)
      localStorage.setItem(STORAGE_KEY(), toBase64(state))
    }
  }

  function init() {
    if (!roomId.value) return
    cleanup()

    ydoc = new Y.Doc()
    yTasks = ydoc.getArray('tasks')
    yScopes = ydoc.getArray('scopes')
    yDeps = ydoc.getArray('dependencies')

    // Restore Yjs binary state from localStorage (preserves CRDT IDs)
    const saved = localStorage.getItem(STORAGE_KEY())
    if (saved) {
      try {
        const state = fromBase64(saved)
        Y.applyUpdate(ydoc, state)
      } catch { /* corrupt data, start fresh */ }
    }

    yTasks.observe(syncFromYjs)
    yScopes.observe(syncFromYjs)
    yDeps.observe(syncFromYjs)
    syncFromYjs()

    // Ensure exactly 10 scope dropzones exist
    if (yScopes.length === 0) {
      ydoc.transact(() => {
        for (let i = 0; i < MAX_SCOPES; i++) {
          yScopes!.push([{ id: uid(), name: '', risky: false }])
        }
      })
    }

    provider = new WebrtcProvider(`kickoff-${roomId.value}`, ydoc, {
      signaling: ['wss://signaling.yjs.dev'],
    })

    provider.awareness.on('change', () => {
      peerCount.value = provider!.awareness.getStates().size
    })
    peerCount.value = provider.awareness.getStates().size
  }

  function cleanup() {
    provider?.destroy()
    ydoc?.destroy()
    provider = null
    ydoc = null
    yTasks = null
    yScopes = null
    yDeps = null
  }

  watch(roomId, (val) => {
    if (val) init()
  }, { immediate: true })

  onUnmounted(cleanup)

  // --- Task operations ---

  function addTask(text: string, scopeId: string | null = null, parentId: string | null = null) {
    if (!yTasks) return
    const task: Task = { id: uid(), text, parentId, scopeId }
    yTasks.push([task])
  }

  function updateTaskText(taskId: string, text: string) {
    if (!yTasks || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yTasks!.length; i++) {
        const t = yTasks!.get(i)
        if (t.id === taskId) {
          yTasks!.delete(i, 1)
          yTasks!.insert(i, [{ ...t, text }])
          break
        }
      }
    })
  }

  function moveTask(taskId: string, toScopeId: string | null) {
    if (!yTasks || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yTasks!.length; i++) {
        const t = yTasks!.get(i)
        if (t.id === taskId) {
          yTasks!.delete(i, 1)
          yTasks!.insert(i, [{ ...t, scopeId: toScopeId }])
          break
        }
      }
    })
  }

  function deleteTask(taskId: string) {
    if (!yTasks || !ydoc) return
    ydoc.transact(() => {
      const toDelete = new Set<string>([taskId])
      let changed = true
      while (changed) {
        changed = false
        for (let i = 0; i < yTasks!.length; i++) {
          const t = yTasks!.get(i)
          if (t.parentId && toDelete.has(t.parentId) && !toDelete.has(t.id)) {
            toDelete.add(t.id)
            changed = true
          }
        }
      }
      for (let i = yTasks!.length - 1; i >= 0; i--) {
        if (toDelete.has(yTasks!.get(i).id)) {
          yTasks!.delete(i, 1)
        }
      }
    })
  }

  function nestTask(taskId: string, parentId: string | null) {
    if (!yTasks || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yTasks!.length; i++) {
        const t = yTasks!.get(i)
        if (t.id === taskId) {
          yTasks!.delete(i, 1)
          yTasks!.insert(i, [{ ...t, parentId }])
          break
        }
      }
    })
  }

  // --- Scope operations ---

  function renameScope(scopeId: string, name: string) {
    if (!yScopes || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yScopes!.length; i++) {
        const s = yScopes!.get(i)
        if (s.id === scopeId) {
          yScopes!.delete(i, 1)
          yScopes!.insert(i, [{ ...s, name }])
          break
        }
      }
    })
  }

  function toggleRisk(scopeId: string) {
    if (!yScopes || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yScopes!.length; i++) {
        const s = yScopes!.get(i)
        if (s.id === scopeId) {
          yScopes!.delete(i, 1)
          yScopes!.insert(i, [{ ...s, risky: !s.risky }])
          break
        }
      }
    })
  }

  function deleteScope(scopeId: string) {
    if (!yScopes || !yTasks || !yDeps || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yTasks!.length; i++) {
        const t = yTasks!.get(i)
        if (t.scopeId === scopeId) {
          yTasks!.delete(i, 1)
          yTasks!.insert(i, [{ ...t, scopeId: null }])
        }
      }
      for (let i = 0; i < yScopes!.length; i++) {
        if (yScopes!.get(i).id === scopeId) {
          yScopes!.delete(i, 1)
          break
        }
      }
      for (let i = yDeps!.length - 1; i >= 0; i--) {
        const d = yDeps!.get(i)
        if (d.fromScopeId === scopeId || d.toScopeId === scopeId) {
          yDeps!.delete(i, 1)
        }
      }
    })
  }

  // --- Dependency operations ---

  function addDependency(fromScopeId: string, toScopeId: string) {
    if (!yDeps || !ydoc) return
    if (fromScopeId === toScopeId) return
    for (let i = 0; i < yDeps.length; i++) {
      const d = yDeps.get(i)
      if (d.fromScopeId === fromScopeId && d.toScopeId === toScopeId) return
    }
    yDeps.push([{ fromScopeId, toScopeId }])
  }

  function removeDependency(fromScopeId: string, toScopeId: string) {
    if (!yDeps || !ydoc) return
    ydoc.transact(() => {
      for (let i = yDeps!.length - 1; i >= 0; i--) {
        const d = yDeps!.get(i)
        if (d.fromScopeId === fromScopeId && d.toScopeId === toScopeId) {
          yDeps!.delete(i, 1)
        }
      }
    })
  }

  function reorderTask(taskId: string, scopeId: string | null, targetTaskId: string, position: 'before' | 'after') {
    if (!yTasks || !ydoc) return
    if (taskId === targetTaskId) return
    ydoc.transact(() => {
      let task: Task | null = null
      for (let i = 0; i < yTasks!.length; i++) {
        if (yTasks!.get(i).id === taskId) {
          task = { ...yTasks!.get(i), scopeId }
          yTasks!.delete(i, 1)
          break
        }
      }
      if (!task) return

      for (let i = 0; i < yTasks!.length; i++) {
        if (yTasks!.get(i).id === targetTaskId) {
          const insertAt = position === 'before' ? i : i + 1
          yTasks!.insert(insertAt, [task])
          return
        }
      }
      yTasks!.push([task])
    })
  }

  function getProvider() {
    return provider
  }

  function getYDoc() {
    return ydoc
  }

  return {
    tasks,
    scopes,
    dependencies,
    peerCount,
    getProvider,
    getYDoc,
    addTask,
    updateTaskText,
    moveTask,
    reorderTask,
    deleteTask,
    nestTask,
    renameScope,
    toggleRisk,
    deleteScope,
    addDependency,
    removeDependency,
  }
}
