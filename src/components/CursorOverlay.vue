<script setup lang="ts">
import type { RemoteCursor } from '@/composables/useCursors'

defineProps<{
  cursors: RemoteCursor[]
}>()
</script>

<template>
  <div class="cursor-overlay">
    <div
      v-for="cursor in cursors"
      :key="cursor.clientId"
      class="remote-cursor"
      :style="{
        transform: `translate(${cursor.x}px, ${cursor.y}px)`,
        '--cursor-color': cursor.color,
      }"
    >
      <svg width="16" height="20" viewBox="0 0 16 20" fill="none">
        <path
          d="M1 1L1 15.5L5.5 11.5L9.5 19L12 18L8 10.5L14 10.5L1 1Z"
          :fill="cursor.color"
          stroke="white"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
      </svg>
      <span class="cursor-label" :style="{ background: cursor.color }">
        {{ cursor.name }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.cursor-overlay {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9999;
  overflow: hidden;
}
.remote-cursor {
  position: absolute;
  top: 0;
  left: 0;
  transition: transform 80ms linear;
  will-change: transform;
}
.cursor-label {
  position: absolute;
  top: 18px;
  left: 10px;
  font-size: 11px;
  color: white;
  padding: 1px 6px;
  border-radius: 3px;
  white-space: nowrap;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
</style>
