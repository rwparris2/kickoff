<script setup lang="ts">
import { useTheme } from '@/composables/useTheme'

const { theme, cycleTheme } = useTheme()

const labels = { light: 'Light', dark: 'Dark', auto: 'Auto' } as const
const icons = { light: '\u2600', dark: '\u263E', auto: '\u25D0' } as const
</script>

<template>
  <button class="theme-toggle" @click="cycleTheme" :title="`Theme: ${labels[theme]}`">
    <span class="theme-icon">{{ icons[theme] }}</span>
    <span class="theme-label">{{ labels[theme] }}</span>
  </button>
</template>

<style scoped>
.theme-toggle {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  padding: 5px 10px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg-primary);
  color: var(--text-primary);
  cursor: pointer;
}
.theme-toggle:hover {
  background: var(--bg-hover);
}
.theme-icon {
  font-size: 14px;
}
.theme-label {
  font-size: 11px;
}
</style>
