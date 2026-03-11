<script setup lang="ts">
import type { Phase } from '@/types'
import { PHASES, PHASE_META } from '@/types'

const props = defineProps<{
  currentPhase: Phase
}>()

const emit = defineEmits<{
  'set-phase': [phase: Phase]
}>()

function phaseState(phase: Phase): 'active' | 'completed' | 'future' {
  const currentIndex = PHASES.indexOf(props.currentPhase)
  const phaseIndex = PHASES.indexOf(phase)
  if (phaseIndex < currentIndex) return 'completed'
  if (phaseIndex === currentIndex) return 'active'
  return 'future'
}

function connectorCompleted(index: number): boolean {
  const currentIndex = PHASES.indexOf(props.currentPhase)
  return index < currentIndex
}
</script>

<template>
  <div class="phase-stepper">
    <template v-for="(phase, index) in PHASES" :key="phase">
      <button
        :class="['phase-btn', phaseState(phase)]"
        @click="emit('set-phase', phase)"
      >
        <span class="phase-icon">
          {{ phaseState(phase) === 'completed' ? '✓' : PHASE_META[phase].icon }}
        </span>
        <span class="phase-label">{{ PHASE_META[phase].label }}</span>
      </button>
      <div
        v-if="index < PHASES.length - 1"
        :class="['connector', { completed: connectorCompleted(index) }]"
      />
    </template>
  </div>
</template>

<style scoped>
.phase-stepper {
  display: flex;
  align-items: center;
}

.phase-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
  background: transparent;
  transition: all 0.2s ease;
  border-width: 1.5px;
  border-style: solid;
}

.phase-btn.active {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: var(--accent);
  font-weight: 700;
  opacity: 1;
}

.phase-btn.completed {
  border-color: var(--green);
  background: transparent;
  color: var(--green);
  opacity: 1;
}

.phase-btn.future {
  border-color: var(--border);
  background: transparent;
  color: var(--text-placeholder);
  opacity: 0.5;
}

.connector {
  width: 24px;
  height: 1.5px;
  margin: 0 2px;
  background: var(--border);
  flex-shrink: 0;
}

.connector.completed {
  background: var(--green);
}
</style>
