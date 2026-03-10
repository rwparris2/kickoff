import { ref, computed, watchEffect, onUnmounted } from 'vue'

export type ThemeMode = 'light' | 'dark' | 'auto'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'kickoff-theme'

const mql = window.matchMedia('(prefers-color-scheme: dark)')

const theme = ref<ThemeMode>(loadTheme())
const osDark = ref(mql.matches)

function loadTheme(): ThemeMode {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === 'light' || stored === 'dark' || stored === 'auto') return stored
  return 'auto'
}

function onMediaChange(e: MediaQueryListEvent) {
  osDark.value = e.matches
}
mql.addEventListener('change', onMediaChange)

const resolvedTheme = computed<ResolvedTheme>(() => {
  if (theme.value === 'auto') return osDark.value ? 'dark' : 'light'
  return theme.value
})

export function useTheme() {
  watchEffect(() => {
    localStorage.setItem(STORAGE_KEY, theme.value)
    document.documentElement.dataset.theme = resolvedTheme.value
  })

  function setTheme(mode: ThemeMode) {
    theme.value = mode
  }

  function cycleTheme() {
    const order: ThemeMode[] = ['light', 'dark', 'auto']
    const idx = order.indexOf(theme.value)
    theme.value = order[(idx + 1) % order.length]
  }

  return {
    theme,
    resolvedTheme,
    setTheme,
    cycleTheme,
  }
}
