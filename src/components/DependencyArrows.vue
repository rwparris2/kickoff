<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import type { Scope, Phase } from '@/types'

const SCOPE_ACCENT_KEYS = ['blue','red','peach','mauve','teal','pink','yellow','flamingo','sapphire','green']

const props = defineProps<{
  scopes: Scope[]
  hoveredScopeId: string | null
  phase: Phase
  containerRef: HTMLElement | null
}>()

const emit = defineEmits<{
  removeBlocker: [scopeId: string, blockerScopeId: string]
}>()

interface ScopeRect {
  x: number
  y: number
  width: number
  height: number
}

const scopePositions = ref<Map<string, ScopeRect>>(new Map())
const hoveredArrowId = ref<string | null>(null)
const animating = ref(false)

let resizeObserver: ResizeObserver | null = null
let rafId: number | null = null

function recalcPositions() {
  if (rafId !== null) cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(() => {
    rafId = null
    const container = props.containerRef
    if (!container) return
    const containerRect = container.getBoundingClientRect()
    const map = new Map<string, ScopeRect>()
    const els = container.querySelectorAll<HTMLElement>('[data-scope-id]')
    els.forEach((el) => {
      const id = el.dataset.scopeId
      if (!id) return
      const rect = el.getBoundingClientRect()
      map.set(id, {
        x: rect.left - containerRect.left,
        y: rect.top - containerRect.top,
        width: rect.width,
        height: rect.height,
      })
    })
    scopePositions.value = map
  })
}

function setupObserver() {
  cleanupObserver()
  const container = props.containerRef
  if (!container) return
  resizeObserver = new ResizeObserver(() => recalcPositions())
  resizeObserver.observe(container)
  recalcPositions()
}

function cleanupObserver() {
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

watch(() => props.containerRef, () => setupObserver())
watch(() => props.scopes, () => recalcPositions(), { deep: true })

watch(() => props.phase, (newPhase) => {
  if (newPhase === 'sequence') {
    animating.value = true
    const arrowCount = arrows.value.length
    const totalTime = (arrowCount * 100) + 500
    setTimeout(() => { animating.value = false }, totalTime)
  }
})

onMounted(() => {
  nextTick(() => setupObserver())
})

onUnmounted(() => cleanupObserver())

// Scope index lookup
const scopeIndexMap = computed(() => {
  const map = new Map<string, number>()
  props.scopes.forEach((s, i) => map.set(s.id, i))
  return map
})

interface ArrowData {
  fromScopeId: string
  toScopeId: string
  fromX: number
  fromY: number
  toX: number
  toY: number
  cx1: number
  cy1: number
  cx2: number
  cy2: number
  path: string
  midX: number
  midY: number
  accentKey: string
  key: string
}

const arrows = computed<ArrowData[]>(() => {
  const positions = scopePositions.value
  const result: ArrowData[] = []
  for (const scope of props.scopes) {
    if (!scope.blockedBy?.length) continue
    for (const blockerId of scope.blockedBy) {
      if (!positions.has(blockerId) || !positions.has(scope.id)) continue
      const from = positions.get(blockerId)!
      const to = positions.get(scope.id)!

      // Pick connection edges based on relative position
      const fromCenterX = from.x + from.width / 2
      const fromCenterY = from.y + from.height / 2
      const toCenterX = to.x + to.width / 2
      const toCenterY = to.y + to.height / 2
      const rawDx = toCenterX - fromCenterX
      const rawDy = toCenterY - fromCenterY

      let fromX: number, fromY: number, toX: number, toY: number
      let cx1: number, cy1: number, cx2: number, cy2: number

      if (Math.abs(rawDx) > Math.abs(rawDy)) {
        // Horizontal: exit right/left edges
        if (rawDx > 0) {
          // Target is to the right
          fromX = from.x + from.width
          fromY = fromCenterY
          toX = to.x
          toY = toCenterY
        } else {
          // Target is to the left
          fromX = from.x
          fromY = fromCenterY
          toX = to.x + to.width
          toY = toCenterY
        }
        const dx = toX - fromX
        cx1 = fromX + 0.4 * dx
        cy1 = fromY
        cx2 = fromX + 0.6 * dx
        cy2 = toY
      } else {
        // Vertical: exit top/bottom edges
        if (rawDy > 0) {
          // Target is below
          fromX = fromCenterX
          fromY = from.y + from.height
          toX = toCenterX
          toY = to.y
        } else {
          // Target is above
          fromX = fromCenterX
          fromY = from.y
          toX = toCenterX
          toY = to.y + to.height
        }
        const dy = toY - fromY
        cx1 = fromX
        cy1 = fromY + 0.4 * dy
        cx2 = toX
        cy2 = fromY + 0.6 * dy
      }

      const path = `M ${fromX},${fromY} C ${cx1},${cy1} ${cx2},${cy2} ${toX},${toY}`

      const t = 0.5
      const mt = 1 - t
      const midX = mt*mt*mt*fromX + 3*mt*mt*t*cx1 + 3*mt*t*t*cx2 + t*t*t*toX
      const midY = mt*mt*mt*fromY + 3*mt*mt*t*cy1 + 3*mt*t*t*cy2 + t*t*t*toY

      const sourceIndex = scopeIndexMap.value.get(blockerId) ?? 0
      const accentKey = SCOPE_ACCENT_KEYS[sourceIndex % SCOPE_ACCENT_KEYS.length] || 'blue'

      result.push({
        fromScopeId: blockerId,
        toScopeId: scope.id,
        fromX, fromY, toX, toY, cx1, cy1, cx2, cy2, path, midX, midY, accentKey,
        key: `${blockerId}-${scope.id}`,
      })
    }
  }
  return result
})

// Unique accent keys for marker definitions
const uniqueAccentKeys = computed(() => {
  const keys = new Set<string>()
  arrows.value.forEach((a) => keys.add(a.accentKey))
  return [...keys]
})

function arrowStyle(arrow: ArrowData) {
  const hovered = props.hoveredScopeId
  const isConnected = hovered && (arrow.fromScopeId === hovered || arrow.toScopeId === hovered)

  if (hovered) {
    if (isConnected) {
      return {
        opacity: 1.0,
        strokeWidth: '2.5px',
        strokeDasharray: 'none',
      }
    }
    return {
      opacity: 0.15,
      strokeWidth: '2px',
      strokeDasharray: '6,4',
    }
  }

  return {
    opacity: 0.65,
    strokeWidth: '2px',
    strokeDasharray: '6,4',
  }
}

function animationStyle(index: number) {
  if (!animating.value) return {}
  return {
    animationDelay: `${index * 0.1}s`,
    animationDuration: '0.5s',
  }
}
</script>

<template>
  <svg class="dependency-arrows" v-if="arrows.length > 0">
    <defs>
      <marker
        v-for="key in uniqueAccentKeys"
        :key="key"
        :id="`arrow-marker-${key}`"
        viewBox="0 0 10 7"
        refX="10"
        refY="3.5"
        markerWidth="10"
        markerHeight="7"
        orient="auto-start-reverse"
      >
        <polygon points="0 0, 10 3.5, 0 7" :fill="`var(--${key})`" />
      </marker>
    </defs>
    <g
      v-for="(arrow, idx) in arrows"
      :key="arrow.key"
    >
      <!-- Invisible hit area -->
      <path
        :d="arrow.path"
        fill="none"
        stroke="transparent"
        stroke-width="20"
        style="pointer-events: stroke; opacity: 0;"
        @mouseenter="hoveredArrowId = arrow.key"
        @mouseleave="hoveredArrowId = null"
      />
      <!-- Visible arrow -->
      <path
        :d="arrow.path"
        fill="none"
        :stroke="`var(--${arrow.accentKey})`"
        :stroke-width="arrowStyle(arrow).strokeWidth"
        :stroke-dasharray="arrowStyle(arrow).strokeDasharray"
        :opacity="arrowStyle(arrow).opacity"
        :marker-end="`url(#arrow-marker-${arrow.accentKey})`"
        :class="{ 'arrow-draw-in': animating }"
        :style="animationStyle(idx)"
        class="arrow-path"
      />
      <!-- Delete button at midpoint -->
      <foreignObject
        v-if="hoveredArrowId === arrow.key"
        :x="arrow.midX - 6"
        :y="arrow.midY - 6"
        width="12"
        height="12"
        style="pointer-events: auto; overflow: visible;"
      >
        <button
          class="arrow-delete-btn"
          @click="emit('removeBlocker', arrow.toScopeId, arrow.fromScopeId)"
          title="Remove dependency"
        >&times;</button>
      </foreignObject>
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
  overflow: visible;
}

.arrow-path {
  transition: opacity 0.2s, stroke-width 0.2s;
}

.arrow-draw-in {
  animation-name: drawIn;
  animation-timing-function: ease-out;
  animation-fill-mode: forwards;
  stroke-dasharray: 1000;
  stroke-dashoffset: 1000;
}

@keyframes drawIn {
  to {
    stroke-dashoffset: 0;
  }
}

.arrow-delete-btn {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: none;
  background: var(--surface0);
  color: var(--text);
  font-size: 10px;
  line-height: 12px;
  padding: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}

.arrow-delete-btn:hover {
  background: var(--red);
  color: var(--base);
}
</style>
