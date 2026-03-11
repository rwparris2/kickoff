import { ref, onUnmounted } from 'vue'
import type * as Y from 'yjs'
import type { Phase } from '@/types'
import { PHASES } from '@/types'

function isPhase(value: unknown): value is Phase {
  return typeof value === 'string' && PHASES.includes(value as Phase)
}

function readPhaseFromURL(): Phase {
  const params = new URLSearchParams(window.location.search)
  const raw = params.get('phase')
  return isPhase(raw) ? raw : 'dump'
}

function writePhaseToURL(phase: Phase) {
  const url = new URL(window.location.href)
  url.searchParams.set('phase', phase)
  window.history.replaceState({}, '', url.toString())
}

export function usePhase(getYDoc: () => Y.Doc | null) {
  const phase = ref<Phase>(readPhaseFromURL())

  let metaMap: Y.Map<string> | null = null
  let observer: ((event: Y.YMapEvent<string>) => void) | null = null

  function setPhase(next: Phase) {
    if (!isPhase(next)) return
    phase.value = next
    writePhaseToURL(next)
    if (metaMap) {
      metaMap.set('phase', next)
    }
  }

  function onPopState() {
    const urlPhase = readPhaseFromURL()
    if (urlPhase !== phase.value) {
      phase.value = urlPhase
      if (metaMap) {
        metaMap.set('phase', urlPhase)
      }
    }
  }

  window.addEventListener('popstate', onPopState)

  function init() {
    const ydoc = getYDoc()
    if (!ydoc) return

    metaMap = ydoc.getMap<string>('meta')

    // If Yjs already has a phase (set by another peer), use it
    const existingPhase = metaMap.get('phase')
    if (isPhase(existingPhase)) {
      phase.value = existingPhase
      writePhaseToURL(existingPhase)
    } else {
      // Otherwise push the local phase (from URL or default) into Yjs
      metaMap.set('phase', phase.value)
    }

    observer = (event: Y.YMapEvent<string>) => {
      for (const key of event.keysChanged) {
        if (key === 'phase') {
          const newPhase = metaMap!.get('phase')
          if (isPhase(newPhase) && newPhase !== phase.value) {
            phase.value = newPhase
            writePhaseToURL(newPhase)
          }
        }
      }
    }

    metaMap.observe(observer)
  }

  onUnmounted(() => {
    window.removeEventListener('popstate', onPopState)
    if (metaMap && observer) {
      metaMap.unobserve(observer)
    }
  })

  return { phase, setPhase, init }
}
