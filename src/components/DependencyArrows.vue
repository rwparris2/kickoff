<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import type { Scope, Phase } from "@/types";

const SCOPE_ACCENT_KEYS = [
  "blue",
  "red",
  "peach",
  "mauve",
  "teal",
  "pink",
  "yellow",
  "flamingo",
  "sapphire",
  "green",
];

const props = defineProps<{
  scopes: Scope[];
  hoveredScopeId: string | null;
  phase: Phase;
  containerRef: HTMLElement | null;
}>();

const emit = defineEmits<{
  removeBlocker: [scopeId: string, blockerScopeId: string];
}>();

interface ScopeRect {
  x: number;
  y: number;
  width: number;
  height: number;
  arrowBtnX: number;
  arrowBtnY: number;
  scopeNumX: number;
  scopeNumY: number;
}

const scopePositions = ref<Map<string, ScopeRect>>(new Map());
const hoveredArrowId = ref<string | null>(null);
const animating = ref(false);
let hoverTimeout: ReturnType<typeof setTimeout> | null = null;

function onArrowEnter(key: string) {
  if (hoverTimeout) { clearTimeout(hoverTimeout); hoverTimeout = null; }
  hoveredArrowId.value = key;
}

function onArrowLeave() {
  if (hoverTimeout) clearTimeout(hoverTimeout);
  hoverTimeout = setTimeout(() => {
    hoveredArrowId.value = null;
  }, 300);
}

let resizeObserver: ResizeObserver | null = null;
let rafId: number | null = null;

function recalcPositions() {
  if (rafId !== null) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(() => {
    rafId = null;
    const container = props.containerRef;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const map = new Map<string, ScopeRect>();
    const els = container.querySelectorAll<HTMLElement>("[data-scope-id]");
    els.forEach((el) => {
      const id = el.dataset.scopeId;
      if (!id) return;
      const rect = el.getBoundingClientRect();
      // Find the arrow button inside this scope for origin point
      const arrowBtn = el.querySelector<HTMLElement>(".arrow-btn");
      const btnRect = arrowBtn?.getBoundingClientRect();
      const btnCenterX = btnRect
        ? btnRect.left + btnRect.width / 2 - containerRect.left
        : rect.left + rect.width - containerRect.left;
      const btnCenterY = btnRect
        ? btnRect.top + btnRect.height / 2 - containerRect.top
        : rect.top + rect.height / 2 - containerRect.top;
      // Find the scope number element for arrow target point
      const scopeNum = el.querySelector<HTMLElement>(".scope-number");
      const numRect = scopeNum?.getBoundingClientRect();
      const numCenterX = numRect
        ? numRect.left + numRect.width / 2 - containerRect.left
        : rect.left - containerRect.left;
      const numCenterY = numRect
        ? numRect.top + numRect.height / 2 - containerRect.top
        : rect.top + rect.height / 2 - containerRect.top;
      map.set(id, {
        x: rect.left - containerRect.left,
        y: rect.top - containerRect.top,
        width: rect.width,
        height: rect.height,
        arrowBtnX: btnCenterX,
        arrowBtnY: btnCenterY,
        scopeNumX: numCenterX,
        scopeNumY: numCenterY,
      });
    });
    scopePositions.value = map;
  });
}

function setupObserver() {
  cleanupObserver();
  const container = props.containerRef;
  if (!container) return;
  resizeObserver = new ResizeObserver(() => recalcPositions());
  resizeObserver.observe(container);
  recalcPositions();
}

function cleanupObserver() {
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

watch(
  () => props.containerRef,
  () => setupObserver(),
);
watch(
  () => props.scopes,
  () => recalcPositions(),
  { deep: true },
);

watch(
  () => props.phase,
  (newPhase) => {
    if (newPhase === "sequence") {
      animating.value = true;
      const arrowCount = arrows.value.length;
      const totalTime = arrowCount * 100 + 500;
      setTimeout(() => {
        animating.value = false;
      }, totalTime);
    }
  },
);

onMounted(() => {
  nextTick(() => setupObserver());
});

onUnmounted(() => cleanupObserver());

// Scope index lookup
const scopeIndexMap = computed(() => {
  const map = new Map<string, number>();
  props.scopes.forEach((s, i) => map.set(s.id, i));
  return map;
});

interface ArrowData {
  fromScopeId: string;
  toScopeId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  cx1: number;
  cy1: number;
  cx2: number;
  cy2: number;
  path: string;
  midX: number;
  midY: number;
  accentKey: string;
  key: string;
}

const arrows = computed<ArrowData[]>(() => {
  const positions = scopePositions.value;
  const result: ArrowData[] = [];
  for (const scope of props.scopes) {
    if (!scope.blockedBy?.length) continue;
    for (const blockerId of scope.blockedBy) {
      if (!positions.has(blockerId) || !positions.has(scope.id)) continue;
      const from = positions.get(blockerId)!;
      const to = positions.get(scope.id)!;

      // Arrow originates from the arrow button (→) of the source scope
      const fromX = from.arrowBtnX;
      const fromY = from.arrowBtnY;

      // Arrow points toward the scope number, with some padding
      const rawToX = to.scopeNumX;
      const rawToY = to.scopeNumY;
      const rawDx = rawToX - fromX;
      const rawDy = rawToY - fromY;
      const dist = Math.sqrt(rawDx * rawDx + rawDy * rawDy);
      const pad = dist > 8 ? 8 : 0;
      const toX = rawToX - (rawDx / dist) * pad;
      const toY = rawToY - (rawDy / dist) * pad;
      const dx = toX - fromX;
      const dy = toY - fromY;

      let cx1: number, cy1: number, cx2: number, cy2: number;
      if (Math.abs(dx) > Math.abs(dy)) {
        cx1 = fromX + 0.4 * dx;
        cy1 = fromY;
        cx2 = fromX + 0.6 * dx;
        cy2 = toY;
      } else {
        cx1 = fromX;
        cy1 = fromY + 0.4 * dy;
        cx2 = toX;
        cy2 = fromY + 0.6 * dy;
      }

      const path = `M ${fromX},${fromY} C ${cx1},${cy1} ${cx2},${cy2} ${toX},${toY}`;

      const t = 0.5;
      const mt = 1 - t;
      const midX =
        mt * mt * mt * fromX +
        3 * mt * mt * t * cx1 +
        3 * mt * t * t * cx2 +
        t * t * t * toX;
      const midY =
        mt * mt * mt * fromY +
        3 * mt * mt * t * cy1 +
        3 * mt * t * t * cy2 +
        t * t * t * toY;

      const sourceIndex = scopeIndexMap.value.get(blockerId) ?? 0;
      const accentKey =
        SCOPE_ACCENT_KEYS[sourceIndex % SCOPE_ACCENT_KEYS.length] || "blue";

      result.push({
        fromScopeId: blockerId,
        toScopeId: scope.id,
        fromX,
        fromY,
        toX,
        toY,
        cx1,
        cy1,
        cx2,
        cy2,
        path,
        midX,
        midY,
        accentKey,
        key: `${blockerId}-${scope.id}`,
      });
    }
  }
  return result;
});

// Unique accent keys for marker definitions
const uniqueAccentKeys = computed(() => {
  const keys = new Set<string>();
  arrows.value.forEach((a) => keys.add(a.accentKey));
  return [...keys];
});

function arrowStyle(arrow: ArrowData) {
  const hovered = props.hoveredScopeId;
  const isConnected =
    hovered && (arrow.fromScopeId === hovered || arrow.toScopeId === hovered);

  if (hovered) {
    if (isConnected) {
      return {
        opacity: 1.0,
        strokeWidth: "2.5px",
        strokeDasharray: "none",
      };
    }
    return {
      opacity: 0.15,
      strokeWidth: "2px",
      strokeDasharray: "6,4",
    };
  }

  return {
    opacity: 0.65,
    strokeWidth: "2px",
    strokeDasharray: "6,4",
  };
}

function animationStyle(index: number) {
  if (!animating.value) return {};
  return {
    animationDelay: `${index * 0.1}s`,
    animationDuration: "0.5s",
  };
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
    <g v-for="(arrow, idx) in arrows" :key="arrow.key">
      <!-- Invisible hit area -->
      <path
        :d="arrow.path"
        fill="none"
        stroke="transparent"
        stroke-width="20"
        style="pointer-events: stroke; opacity: 0"
        @mouseenter="onArrowEnter(arrow.key)"
        @mouseleave="onArrowLeave()"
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
        :x="arrow.midX - 14"
        :y="arrow.midY - 14"
        width="28"
        height="28"
        style="pointer-events: auto; overflow: visible"
        @mouseenter="onArrowEnter(arrow.key)"
        @mouseleave="onArrowLeave()"
      >
        <button
          class="arrow-delete-btn"
          @click="emit('removeBlocker', arrow.toScopeId, arrow.fromScopeId)"
          title="Remove dependency"
        >
          &times;
        </button>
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
  z-index: 5;
}

.arrow-path {
  transition:
    opacity 0.2s,
    stroke-width 0.2s;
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
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid var(--border-light);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 16px;
  line-height: 28px;
  padding: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
  box-shadow: 0 1px 4px rgba(0,0,0,0.15);
}

.arrow-delete-btn:hover {
  background: var(--danger);
  color: var(--text-on-accent);
}
</style>
