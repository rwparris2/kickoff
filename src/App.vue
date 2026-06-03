<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoom } from '@/composables/useRoom'
import { useBoard } from '@/composables/useBoard'
import { useCursors } from '@/composables/useCursors'
import { useTheme } from '@/composables/useTheme'
import { usePhase } from '@/composables/usePhase'
import { useDragAndDrop } from '@formkit/drag-and-drop/vue'
import { animations, insert } from '@formkit/drag-and-drop'
import { exportToMarkdown } from '@/lib/exportMarkdown'
import type { Scope } from '@/types'
import DumpColumn from '@/components/DumpColumn.vue'
import ScopeBox from '@/components/ScopeBox.vue'
import ScopeTargets from '@/components/ScopeTargets.vue'
import CursorOverlay from '@/components/CursorOverlay.vue'
import DetailDrawer from '@/components/DetailDrawer.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import PhaseStepper from '@/components/PhaseStepper.vue'
import PhaseBar from '@/components/PhaseBar.vue'
import DependencyArrows from '@/components/DependencyArrows.vue'

const { roomId, shareUrl } = useRoom()
const {
  tasks,
  scopes,
  peerCount,
  getProvider,
  getYDoc,
  addTask,
  updateTaskText,
  reorderTasks,
  deleteTask,
  renameScope,
  toggleRisk,
  deleteScope,
  addBlocker,
  removeBlocker,
  addScope,
  reorderScopes,
  autoSortScopes,
  seedDemo,
} = useBoard(roomId)

const { remoteCursors } = useCursors(getProvider)
useTheme()

const [scopesGridRef, scopeList] = useDragAndDrop<Scope>(scopes.value, {
  plugins: [
    animations(),
    insert({
      insertPoint: () => {
        const el = document.createElement('div')
        el.style.height = '2px'
        el.style.background = 'var(--accent)'
        el.style.borderRadius = '1px'
        el.style.margin = '2px 0'
        el.style.gridColumn = '1 / -1'
        return el
      },
    }),
  ],
  dragHandle: '.scope-drag-handle',
  onSort() {
    reorderScopes(scopeList.value.map(s => s.id))
  },
})

// Sync scopes from Yjs → FormKit drag list
watch(scopes, (newScopes) => {
  const currentIds = scopeList.value.map(s => s.id).join(',')
  const newIds = newScopes.map(s => s.id).join(',')
  if (currentIds !== newIds) {
    scopeList.value = [...newScopes]
  }
}, { deep: true })

const { phase, setPhase, init: initPhase } = usePhase(getYDoc)
watch(() => getYDoc(), (doc) => {
  if (doc) initPhase()
}, { immediate: true })

const copied = ref(false)
const selectedTaskId = ref<string | null>(null)

const dumpTasks = computed(() =>
  tasks.value.filter(t => t.scopeId === null)
)

const selectedTask = computed(() =>
  selectedTaskId.value ? tasks.value.find(t => t.id === selectedTaskId.value) ?? null : null
)

function scopeTasks(scopeId: string) {
  return tasks.value.filter(t => t.scopeId === scopeId)
}

function onAddTask(text: string) {
  addTask(text, null)
}

function onAddTaskToScope(text: string, scopeId: string) {
  addTask(text, scopeId)
}

function onReorderDump(orderedIds: string[]) {
  reorderTasks(null, orderedIds)
}

function onReorderScope(scopeId: string, orderedIds: string[]) {
  reorderTasks(scopeId, orderedIds)
}

function onOpenDetail(taskId: string) {
  selectedTaskId.value = taskId
}

function copyShareUrl() {
  navigator.clipboard.writeText(shareUrl())
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}

// --- Markdown export ---
const exported = ref(false)

function buildMarkdown(): string {
  const getDetail = (taskId: string) =>
    getYDoc()?.getText(`task-detail-${taskId}`).toString() ?? ''
  return exportToMarkdown(tasks.value, scopes.value, getDetail)
}

function downloadMarkdown() {
  const blob = new Blob([buildMarkdown()], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `kickoff-${roomId.value || 'board'}.md`
  a.click()
  URL.revokeObjectURL(url)
}

function copyMarkdown() {
  navigator.clipboard.writeText(buildMarkdown())
  exported.value = true
  setTimeout(() => { exported.value = false }, 2000)
}

// --- Arrow drawing mode ---
const drawingArrowFrom = ref<string | null>(null)
const hoveredScopeId = ref<string | null>(null)
const scopesAreaRef = ref<HTMLElement | null>(null)

function onStartArrow(scopeId: string) {
  drawingArrowFrom.value = drawingArrowFrom.value === scopeId ? null : scopeId
}

function onCompleteArrow(targetScopeId: string) {
  if (drawingArrowFrom.value && drawingArrowFrom.value !== targetScopeId) {
    addBlocker(targetScopeId, drawingArrowFrom.value)
  }
  drawingArrowFrom.value = null
}

function onArrowKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') drawingArrowFrom.value = null
}

onMounted(() => document.addEventListener('keydown', onArrowKeydown))
onUnmounted(() => document.removeEventListener('keydown', onArrowKeydown))
</script>

<template>
  <div class="app">
    <CursorOverlay :cursors="remoteCursors" />
    <header class="topbar">
      <h1>Kickoff</h1>
      <PhaseStepper :current-phase="phase" @set-phase="setPhase" />
      <div class="topbar-right">
        <span class="peer-count" :title="peerCount + ' connected'">
          {{ peerCount }} peer{{ peerCount !== 1 ? 's' : '' }}
        </span>
        <button class="share-btn" @click="seedDemo" title="Load demo data (motorcycle build)">
          Demo
        </button>
        <button class="share-btn" @click="downloadMarkdown" title="Download board as a Markdown file">
          Export ⬇
        </button>
        <button class="share-btn" @click="copyMarkdown" title="Copy board as Markdown to clipboard">
          {{ exported ? 'Copied!' : 'Copy MD' }}
        </button>
        <button class="share-btn" @click="copyShareUrl">
          {{ copied ? 'Copied!' : 'Share' }}
        </button>
        <ThemeToggle />
      </div>
    </header>
    <PhaseBar :current-phase="phase" :dump-task-count="dumpTasks.length" @auto-sort="autoSortScopes" />
    <div class="board" :data-phase="phase" :class="{ 'drawer-open': selectedTask }">
      <DumpColumn
        :tasks="dumpTasks"
        @add-task="onAddTask"
        @update-text="updateTaskText"
        @delete="deleteTask"
        @reorder="onReorderDump"
        @open-detail="onOpenDetail"
      />
      <div class="scopes-area" ref="scopesAreaRef">
        <ScopeTargets v-if="phase === 'dump'" />
        <div class="scopes-grid" ref="scopesGridRef">
          <ScopeBox
            v-for="(scope, idx) in scopeList"
            :key="scope.id"
            :scope="scope"
            :tasks="scopeTasks(scope.id)"
            :scope-index="idx"
            :phase="phase"
            :drawing-arrow-from="drawingArrowFrom"
            @rename="renameScope"
            @toggle-risk="toggleRisk"
            @delete="deleteScope"
            @add-task="onAddTaskToScope"
            @update-text="updateTaskText"
            @delete-task="deleteTask"
            @reorder="onReorderScope"
            @open-detail="onOpenDetail"
            @start-arrow="onStartArrow"
            @complete-arrow="onCompleteArrow"
            @mouseenter="hoveredScopeId = scope.id"
            @mouseleave="hoveredScopeId = null"
          />
        </div>
        <button class="add-scope-btn" @click="addScope">+ Add scope</button>
        <DependencyArrows
          :scopes="scopes"
          :hovered-scope-id="hoveredScopeId"
          :phase="phase"
          :container-ref="scopesAreaRef"
          @remove-blocker="removeBlocker"
        />
      </div>
    </div>
    <DetailDrawer
      :task="selectedTask"
      :get-y-doc="getYDoc"
      :get-provider="getProvider"
      @close="selectedTaskId = null"
    />
  </div>
</template>

<style>
@import '@catppuccin/palette/css/catppuccin.css';

/* Catppuccin Latte (light) */
:root,
[data-theme="light"] {
  /* Backgrounds */
  --bg-page: var(--ctp-latte-base);
  --bg-primary: var(--ctp-latte-mantle);
  --bg-secondary: var(--ctp-latte-crust);
  --bg-hover: var(--ctp-latte-surface0);
  --bg-input: var(--ctp-latte-mantle);
  --bg-input-focus: var(--ctp-latte-base);
  --bg-accent: #dce4f9;
  /* Typography */
  --text-primary: var(--ctp-latte-text);
  --text-secondary: var(--ctp-latte-subtext1);
  --text-muted: var(--ctp-latte-subtext0);
  --text-placeholder: var(--ctp-latte-overlay1);
  --text-on-accent: var(--ctp-latte-base);
  /* Borders */
  --border: var(--ctp-latte-surface1);
  --border-light: var(--ctp-latte-surface0);
  --border-input: var(--ctp-latte-surface2);
  --border-focus: var(--ctp-latte-blue);
  /* Semantic */
  --accent: var(--ctp-latte-blue);
  --accent-bg: rgba(var(--ctp-latte-blue-rgb), 0.12);
  --danger: var(--ctp-latte-red);
  --danger-bg: rgba(var(--ctp-latte-red-rgb), 0.12);
  /* UI elements */
  --badge-bg: var(--ctp-latte-surface1);
  --badge-text: var(--ctp-latte-subtext1);
  --shadow-drawer: rgba(var(--ctp-latte-text-rgb), 0.1);
  --cursor-color: var(--ctp-latte-rosewater);
  /* Extended palette */
  --blue: var(--ctp-latte-blue);
  --red: var(--ctp-latte-red);
  --green: var(--ctp-latte-green);
  --yellow: var(--ctp-latte-yellow);
  --mauve: var(--ctp-latte-mauve);
  --pink: var(--ctp-latte-pink);
  --teal: var(--ctp-latte-teal);
  --lavender: var(--ctp-latte-lavender);
  --rosewater: var(--ctp-latte-rosewater);
  --flamingo: var(--ctp-latte-flamingo);
  --peach: var(--ctp-latte-peach);
  --sapphire: var(--ctp-latte-sapphire);
  --sky: var(--ctp-latte-sky);
  --maroon: var(--ctp-latte-maroon);
}

/* Catppuccin Frappé (dark) */
[data-theme="dark"] {
  /* Backgrounds */
  --bg-page: var(--ctp-frappe-base);
  --bg-primary: var(--ctp-frappe-mantle);
  --bg-secondary: var(--ctp-frappe-crust);
  --bg-hover: var(--ctp-frappe-surface0);
  --bg-input: var(--ctp-frappe-mantle);
  --bg-input-focus: var(--ctp-frappe-base);
  --bg-accent: #2a3250;
  /* Typography */
  --text-primary: var(--ctp-frappe-text);
  --text-secondary: var(--ctp-frappe-subtext1);
  --text-muted: var(--ctp-frappe-subtext0);
  --text-placeholder: var(--ctp-frappe-overlay1);
  --text-on-accent: var(--ctp-frappe-crust);
  /* Borders */
  --border: var(--ctp-frappe-surface1);
  --border-light: var(--ctp-frappe-surface0);
  --border-input: var(--ctp-frappe-surface2);
  --border-focus: var(--ctp-frappe-blue);
  /* Semantic */
  --accent: var(--ctp-frappe-blue);
  --accent-bg: rgba(var(--ctp-frappe-blue-rgb), 0.15);
  --danger: var(--ctp-frappe-red);
  --danger-bg: rgba(var(--ctp-frappe-red-rgb), 0.15);
  /* UI elements */
  --badge-bg: var(--ctp-frappe-surface1);
  --badge-text: var(--ctp-frappe-subtext1);
  --shadow-drawer: rgba(var(--ctp-frappe-crust-rgb), 0.4);
  --cursor-color: var(--ctp-frappe-rosewater);
  /* Extended palette */
  --blue: var(--ctp-frappe-blue);
  --red: var(--ctp-frappe-red);
  --green: var(--ctp-frappe-green);
  --yellow: var(--ctp-frappe-yellow);
  --mauve: var(--ctp-frappe-mauve);
  --pink: var(--ctp-frappe-pink);
  --teal: var(--ctp-frappe-teal);
  --lavender: var(--ctp-frappe-lavender);
  --rosewater: var(--ctp-frappe-rosewater);
  --flamingo: var(--ctp-frappe-flamingo);
  --peach: var(--ctp-frappe-peach);
  --sapphire: var(--ctp-frappe-sapphire);
  --sky: var(--ctp-frappe-sky);
  --maroon: var(--ctp-frappe-maroon);
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: var(--bg-page);
  color: var(--text-primary);
}
.app {
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  background: var(--bg-primary);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.topbar h1 {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.5px;
}
.topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.peer-count {
  font-size: 12px;
  color: var(--text-muted);
  background: var(--bg-hover);
  padding: 3px 8px;
  border-radius: 10px;
}
.share-btn {
  font-size: 13px;
  padding: 5px 12px;
  border: 1px solid var(--border-input);
  border-radius: 4px;
  background: var(--bg-primary);
  color: var(--text-primary);
  cursor: pointer;
}
.share-btn:hover {
  background: var(--bg-hover);
}
.board {
  flex: 1;
  display: grid;
  gap: 16px;
  padding: 16px;
  overflow: hidden;
  transition: padding-right 0.2s ease;
  /* Default: non-dump phases */
  grid-template-columns: 280px 1fr;
}
/* Dump & Group phases: wide dump column */
.board[data-phase="dump"],
.board[data-phase="group"] {
  grid-template-columns: minmax(360px, 45%) 1fr;
}
.board.drawer-open {
  padding-right: 416px;
}
.scopes-area {
  overflow-y: auto;
  position: relative;
}
.scopes-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  align-content: start;
}
@media (max-width: 900px) {
  .scopes-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* Dump column transition */
.board > :first-child {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Dump tasks: reduced opacity in non-dump phases */
.board[data-phase="group"] .dump-column .task-row,
.board[data-phase="name"] .dump-column .task-row,
.board[data-phase="flag"] .dump-column .task-row,
.board[data-phase="sequence"] .dump-column .task-row {
  opacity: 0.7;
}

/* Dump input: relaxed border in non-dump phases */
.board[data-phase="group"] .dump-input,
.board[data-phase="name"] .dump-input,
.board[data-phase="flag"] .dump-input,
.board[data-phase="sequence"] .dump-input {
  border-color: var(--border);
}

/* Dump input: blue border emphasis in dump phase */
.board[data-phase="dump"] .dump-input {
  border-color: var(--accent);
}

/* Add scope button */
.add-scope-btn {
  min-height: 48px;
  margin-top: 12px;
  border: 2px dashed var(--border);
  border-radius: 6px;
  background: none;
  color: var(--text-placeholder);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
  width: 100%;
}
.add-scope-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}
</style>
