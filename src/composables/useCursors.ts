import { ref, onMounted, onUnmounted } from 'vue'
import type YPartyKitProvider from 'y-partykit/provider'

export interface RemoteCursor {
  clientId: number
  x: number
  y: number
  name: string
  color: string
}

const COLORS = [
  '#e06c75', '#61afef', '#98c379', '#d19a66',
  '#c678dd', '#56b6c2', '#e5c07b', '#be5046',
]

function pickColor(clientId: number): string {
  return COLORS[clientId % COLORS.length]
}

function pickName(clientId: number): string {
  return `User ${clientId % 1000}`
}

export function useCursors(getProvider: () => YPartyKitProvider | null) {
  const remoteCursors = ref<RemoteCursor[]>([])
  let animFrame = 0

  function handleMouseMove(e: MouseEvent) {
    const provider = getProvider()
    if (!provider) return
    provider.awareness.setLocalStateField('cursor', {
      x: e.clientX / window.innerWidth,
      y: e.clientY / window.innerHeight,
    })
  }

  function handleMouseLeave() {
    const provider = getProvider()
    if (!provider) return
    provider.awareness.setLocalStateField('cursor', null)
  }

  function syncCursors() {
    const provider = getProvider()
    if (!provider) {
      remoteCursors.value = []
      return
    }

    const states = provider.awareness.getStates()
    const localId = provider.awareness.clientID
    const cursors: RemoteCursor[] = []

    states.forEach((state: Record<string, any>, clientId: number) => {
      if (clientId === localId) return
      if (!state.cursor) return
      cursors.push({
        clientId,
        x: state.cursor.x * window.innerWidth,
        y: state.cursor.y * window.innerHeight,
        name: state.user?.name ?? pickName(clientId),
        color: state.user?.color ?? pickColor(clientId),
      })
    })

    remoteCursors.value = cursors
  }

  function onAwarenessChange() {
    cancelAnimationFrame(animFrame)
    animFrame = requestAnimationFrame(syncCursors)
  }

  onMounted(() => {
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseleave', handleMouseLeave)

    // Awareness listener gets attached once provider is ready
    const check = setInterval(() => {
      const provider = getProvider()
      if (provider) {
        provider.awareness.on('change', onAwarenessChange)
        clearInterval(check)
      }
    }, 100)

    // Safety cleanup for the interval
    setTimeout(() => clearInterval(check), 10000)
  })

  onUnmounted(() => {
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseleave', handleMouseLeave)
    cancelAnimationFrame(animFrame)
    const provider = getProvider()
    if (provider) {
      provider.awareness.off('change', onAwarenessChange)
    }
  })

  return { remoteCursors }
}
