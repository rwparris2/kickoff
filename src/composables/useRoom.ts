import { ref, onMounted } from 'vue'

function generateId(): string {
  return Math.random().toString(36).substring(2, 10)
}

export function useRoom() {
  const roomId = ref('')

  onMounted(() => {
    // Extract room ID from pathname: /abc123 -> abc123
    const path = window.location.pathname.replace(/^\//, '')
    if (path) {
      roomId.value = path
    } else {
      const id = generateId()
      roomId.value = id
      window.history.replaceState(null, '', `/${id}`)
    }
  })

  const shareUrl = () => {
    return `${window.location.origin}/${roomId.value}`
  }

  return { roomId, shareUrl }
}
