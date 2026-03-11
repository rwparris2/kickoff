<script setup lang="ts">
import { computed } from 'vue'
import type { Phase } from '@/types'
import { PHASE_META } from '@/types'

const props = defineProps<{
  currentPhase: Phase
  dumpTaskCount: number
}>()

const meta = computed(() => PHASE_META[props.currentPhase])

const hint = computed(() => {
  switch (props.currentPhase) {
    case 'dump':
      return props.dumpTaskCount > 0 ? `${props.dumpTaskCount} tasks dumped` : ''
    case 'flag':
      return 'Click ⚑ on scopes with unknowns'
    case 'sequence':
      return 'Hover a scope to trace its connections'
    default:
      return ''
  }
})

const hintClass = computed(() => {
  switch (props.currentPhase) {
    case 'dump':
      return 'hint-dump'
    case 'flag':
      return 'hint-flag'
    case 'sequence':
      return 'hint-sequence'
    default:
      return ''
  }
})
</script>

<template>
  <div class="phase-bar">
    <div class="phase-info">
      <span class="phase-label">{{ meta.label }}</span>
      <span class="phase-separator"> &mdash; </span>
      <span class="phase-description">{{ meta.description }}</span>
    </div>
    <div v-if="hint" :class="['phase-hint', hintClass]">
      {{ hint }}
    </div>
  </div>
</template>

<style scoped>
.phase-bar {
  display: flex;
  align-items: center;
  padding: 8px 20px;
  background: var(--accent-bg);
  border-bottom: 1px solid var(--border-light);
}

.phase-info {
  display: flex;
  align-items: baseline;
}

.phase-label {
  font-weight: 700;
  font-size: 13px;
  color: var(--accent);
}

.phase-separator {
  font-size: 12px;
  color: var(--text-muted);
}

.phase-description {
  font-size: 12px;
  color: var(--text-muted);
}

.phase-hint {
  margin-left: auto;
  font-size: 11px;
}

.hint-dump {
  color: var(--text-placeholder);
}

.hint-flag {
  color: var(--danger);
}

.hint-sequence {
  color: var(--text-muted);
}
</style>
