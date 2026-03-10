<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import type { Dependency } from '@/types'

const props = defineProps<{
  dependencies: Dependency[]
}>()

const emit = defineEmits<{
  removeDependency: [fromScopeId: string, toScopeId: string]
}>()

const svgRef = ref<SVGSVGElement | null>(null)

interface Line {
  x1: number
  y1: number
  x2: number
  y2: number
  midX: number
  midY: number
  fromScopeId: string
  toScopeId: string
}

const lines = ref<Line[]>([])

function updateLines() {
  if (!svgRef.value) return

  const container = svgRef.value.parentElement
  if (!container) return
  const containerRect = container.getBoundingClientRect()

  lines.value = props.dependencies.map(dep => {
    const fromEl = container.querySelector(`[data-scope-id="${dep.fromScopeId}"]`)
    const toEl = container.querySelector(`[data-scope-id="${dep.toScopeId}"]`)
    if (!fromEl || !toEl) return null

    const fromRect = fromEl.getBoundingClientRect()
    const toRect = toEl.getBoundingClientRect()

    const x1 = fromRect.left + fromRect.width / 2 - containerRect.left
    const y1 = fromRect.top + fromRect.height / 2 - containerRect.top
    const x2 = toRect.left + toRect.width / 2 - containerRect.left
    const y2 = toRect.top + toRect.height / 2 - containerRect.top

    return {
      x1, y1, x2, y2,
      midX: (x1 + x2) / 2,
      midY: (y1 + y2) / 2,
      fromScopeId: dep.fromScopeId,
      toScopeId: dep.toScopeId,
    }
  }).filter(Boolean) as Line[]
}

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  nextTick(updateLines)
  resizeObserver = new ResizeObserver(updateLines)
  if (svgRef.value?.parentElement) {
    resizeObserver.observe(svgRef.value.parentElement)
  }
  window.addEventListener('resize', updateLines)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', updateLines)
})

watch(() => props.dependencies, () => nextTick(updateLines), { deep: true })
</script>

<template>
  <svg ref="svgRef" class="dependency-arrows">
    <defs>
      <marker
        id="arrowhead"
        markerWidth="8"
        markerHeight="6"
        refX="8"
        refY="3"
        orient="auto"
      >
        <polygon points="0 0, 8 3, 0 6" fill="var(--arrow, #f0a030)" />
      </marker>
    </defs>
    <g v-for="(line, i) in lines" :key="i">
      <line
        :x1="line.x1"
        :y1="line.y1"
        :x2="line.x2"
        :y2="line.y2"
        stroke="var(--arrow, #f0a030)"
        stroke-width="2"
        marker-end="url(#arrowhead)"
      />
      <circle
        :cx="line.midX"
        :cy="line.midY"
        r="8"
        fill="var(--arrow-remove-bg, #fff)"
        stroke="var(--arrow, #f0a030)"
        stroke-width="1.5"
        class="remove-btn"
        @click="emit('removeDependency', line.fromScopeId, line.toScopeId)"
      />
      <text
        :x="line.midX"
        :y="line.midY + 4"
        text-anchor="middle"
        font-size="11"
        fill="var(--arrow, #f0a030)"
        class="remove-btn"
        @click="emit('removeDependency', line.fromScopeId, line.toScopeId)"
      >×</text>
    </g>
  </svg>
</template>

<style scoped>
.dependency-arrows {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 10;
}
.remove-btn {
  pointer-events: all;
  cursor: pointer;
}
.remove-btn:hover {
  fill: var(--danger, #e44);
}
</style>
