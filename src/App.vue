<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoom } from '@/composables/useRoom'
import { useBoard } from '@/composables/useBoard'
import { useCursors } from '@/composables/useCursors'
import { useTheme } from '@/composables/useTheme'
import DumpColumn from '@/components/DumpColumn.vue'
import ScopeBox from '@/components/ScopeBox.vue'
import DependencyArrows from '@/components/DependencyArrows.vue'
import CursorOverlay from '@/components/CursorOverlay.vue'
import DetailDrawer from '@/components/DetailDrawer.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'

const { roomId, shareUrl } = useRoom()
const {
  tasks,
  scopes,
  dependencies,
  peerCount,
  getProvider,
  getYDoc,
  addTask,
  updateTaskText,
  moveTask,
  reorderTask,
  deleteTask,
  nestTask,
  renameScope,
  toggleRisk,
  deleteScope,
  addDependency,
  removeDependency,
  seedDemo,
} = useBoard(roomId)

const { remoteCursors } = useCursors(getProvider)
useTheme()

const arrowSource = ref<string | null>(null)
const copied = ref(false)
const selectedTaskId = ref<string | null>(null)

const dumpTasks = computed(() =>
  tasks.value.filter(t => t.scopeId === null && t.parentId === null)
)

const selectedTask = computed(() =>
  selectedTaskId.value ? tasks.value.find(t => t.id === selectedTaskId.value) ?? null : null
)

function scopeTasks(scopeId: string) {
  return tasks.value.filter(t => t.scopeId === scopeId && t.parentId === null)
}

function onAddTask(text: string) {
  addTask(text, null)
}

function onAddTaskToScope(text: string, scopeId: string) {
  addTask(text, scopeId)
}

function onDropToDump(taskId: string) {
  moveTask(taskId, null)
}

function onDropToScope(taskId: string, scopeId: string) {
  moveTask(taskId, scopeId)
}

function onReorderDump(draggedTaskId: string, targetTaskId: string, position: 'before' | 'after') {
  reorderTask(draggedTaskId, null, targetTaskId, position)
}

function onReorderScope(scopeId: string, draggedTaskId: string, targetTaskId: string, position: 'before' | 'after') {
  reorderTask(draggedTaskId, scopeId, targetTaskId, position)
}

function onArrowStart(scopeId: string) {
  if (arrowSource.value && arrowSource.value !== scopeId) {
    addDependency(arrowSource.value, scopeId)
    arrowSource.value = null
    return
  }
  if (arrowSource.value === scopeId) {
    arrowSource.value = null
  } else {
    arrowSource.value = scopeId
  }
}

function onArrowEnd(scopeId: string) {
  if (arrowSource.value && arrowSource.value !== scopeId) {
    addDependency(arrowSource.value, scopeId)
    arrowSource.value = null
  }
}

function onOpenDetail(taskId: string) {
  selectedTaskId.value = taskId
}

function copyShareUrl() {
  navigator.clipboard.writeText(shareUrl())
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}
</script>

<template>
  <div class="app">
    <CursorOverlay :cursors="remoteCursors" />
    <header class="topbar">
      <h1>Kickoff</h1>
      <div class="topbar-right">
        <span class="peer-count" :title="peerCount + ' connected'">
          {{ peerCount }} peer{{ peerCount !== 1 ? 's' : '' }}
        </span>
        <button class="share-btn" @click="seedDemo" title="Load demo data (motorcycle build)">
          Demo
        </button>
        <button class="share-btn" @click="copyShareUrl">
          {{ copied ? 'Copied!' : 'Share' }}
        </button>
        <ThemeToggle />
      </div>
    </header>
    <div class="board" :class="{ 'drawer-open': selectedTask }">
      <DumpColumn
        :tasks="dumpTasks"
        :all-tasks="tasks"
        @add-task="onAddTask"
        @update-text="updateTaskText"
        @delete="deleteTask"
        @dragstart="() => {}"
        @drop="onDropToDump"
        @nest="nestTask"
        @reorder="onReorderDump"
        @open-detail="onOpenDetail"
      />
      <div class="scopes-area" style="position: relative;">
        <DependencyArrows
          :dependencies="dependencies"
          @remove-dependency="removeDependency"
        />
        <div class="scopes-grid">
          <ScopeBox
            v-for="scope in scopes"
            :key="scope.id"
            :scope="scope"
            :tasks="scopeTasks(scope.id)"
            :all-tasks="tasks"
            :is-arrow-source="arrowSource === scope.id"
            @rename="renameScope"
            @toggle-risk="toggleRisk"
            @delete="deleteScope"
            @drop-task="onDropToScope"
            @add-task="onAddTaskToScope"
            @update-text="updateTaskText"
            @delete-task="deleteTask"
            @dragstart-task="() => {}"
            @nest-task="nestTask"
            @reorder-task="(did: string, tid: string, pos: 'before' | 'after') => onReorderScope(scope.id, did, tid, pos)"
            @arrow-start="onArrowStart"
            @arrow-end="onArrowEnd"
            @open-detail="onOpenDetail"
          />
        </div>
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
/*
 * Catppuccin Theme — https://github.com/catppuccin/palette
 * Style guide: https://github.com/catppuccin/catppuccin/blob/main/docs/style-guide.md
 *
 * Layering: Base (primary bg) → Mantle/Crust (secondary panes) → Surface 0-2 (depth)
 * Typography: Text (body) → Subtext 0-1 (labels) → Overlay 1 (subtle)
 * Semantic: Blue (links/accent) → Red (error) → Green (success) → Yellow (warning)
 * Cursor: Rosewater
 * Text on accent bg: Base
 */

/* Catppuccin Latte (light) */
:root,
[data-theme="light"] {
  /* Backgrounds — Base > Mantle > Crust layering */
  --bg-page: #eff1f5;       /* Base — primary background */
  --bg-primary: #e6e9ef;    /* Mantle — cards, panels, topbar */
  --bg-secondary: #dce0e8;  /* Crust — secondary panels */
  --bg-hover: #ccd0da;      /* Surface0 — hover states */
  --bg-input: #e6e9ef;      /* Mantle */
  --bg-input-focus: #eff1f5; /* Base */
  --bg-accent: #dce4f9;     /* Blue tint — selection highlight */
  /* Typography — Text > Subtext1 > Subtext0 > Overlay */
  --text-primary: #4c4f69;  /* Text — body copy, headlines */
  --text-secondary: #5c5f77; /* Subtext1 — sub-headlines, labels */
  --text-muted: #6c6f85;    /* Subtext0 */
  --text-placeholder: #8c8fa1; /* Overlay1 — subtle/placeholder text */
  --text-on-accent: #eff1f5; /* Base — text on colored backgrounds */
  /* Borders — Surface layers */
  --border: #bcc0cc;        /* Surface1 */
  --border-light: #ccd0da;  /* Surface0 */
  --border-input: #acb0be;  /* Surface2 */
  --border-focus: #1e66f5;  /* Blue */
  /* Semantic accent — Blue for links, tags, focus */
  --accent: #1e66f5;        /* Blue */
  --accent-bg: rgba(30, 102, 245, 0.12);
  /* Semantic danger — Red for errors, destructive actions */
  --danger: #d20f39;        /* Red */
  --danger-bg: rgba(210, 15, 57, 0.12);
  /* Dependency arrows — Peach */
  --arrow: #fe640b;         /* Peach */
  --arrow-bg: #fce5d4;
  /* UI elements */
  --badge-bg: #bcc0cc;      /* Surface1 */
  --badge-text: #5c5f77;    /* Subtext1 */
  --shadow-drawer: rgba(76, 79, 105, 0.1);
  --arrow-remove-bg: #e6e9ef; /* Mantle */
  --cursor-color: #dc8a78;  /* Rosewater — cursor */
  /* Extended palette */
  --green: #40a02b;         /* Green — success */
  --yellow: #df8e1d;        /* Yellow — warning */
  --mauve: #8839ef;         /* Mauve */
  --pink: #ea76cb;          /* Pink */
  --teal: #179299;          /* Teal */
  --lavender: #7287fd;      /* Lavender */
  --rosewater: #dc8a78;     /* Rosewater */
  --flamingo: #dd7878;      /* Flamingo */
  --peach: #fe640b;         /* Peach */
  --sapphire: #209fb5;      /* Sapphire */
  --sky: #04a5e5;           /* Sky */
  --maroon: #e64553;        /* Maroon */
}

/* Catppuccin Frappé (dark) */
[data-theme="dark"] {
  /* Backgrounds — Base > Mantle > Crust layering */
  --bg-page: #303446;       /* Base — primary background */
  --bg-primary: #292c3c;    /* Mantle — cards, panels, topbar */
  --bg-secondary: #232634;  /* Crust — secondary panels */
  --bg-hover: #414559;      /* Surface0 — hover states */
  --bg-input: #292c3c;      /* Mantle */
  --bg-input-focus: #303446; /* Base */
  --bg-accent: #2a3250;     /* Blue tint — selection highlight */
  /* Typography — Text > Subtext1 > Subtext0 > Overlay */
  --text-primary: #c6d0f5;  /* Text — body copy, headlines */
  --text-secondary: #b5bfe2; /* Subtext1 — sub-headlines, labels */
  --text-muted: #a5adce;    /* Subtext0 */
  --text-placeholder: #838ba7; /* Overlay1 — subtle/placeholder text */
  --text-on-accent: #232634; /* Crust — text on colored backgrounds */
  /* Borders — Surface layers */
  --border: #51576d;        /* Surface1 */
  --border-light: #414559;  /* Surface0 */
  --border-input: #626880;  /* Surface2 */
  --border-focus: #8caaee;  /* Blue */
  /* Semantic accent — Blue */
  --accent: #8caaee;        /* Blue */
  --accent-bg: rgba(140, 170, 238, 0.15);
  /* Semantic danger — Red */
  --danger: #e78284;        /* Red */
  --danger-bg: rgba(231, 130, 132, 0.15);
  /* Dependency arrows — Peach */
  --arrow: #ef9f76;         /* Peach */
  --arrow-bg: #3d3226;
  /* UI elements */
  --badge-bg: #51576d;      /* Surface1 */
  --badge-text: #b5bfe2;    /* Subtext1 */
  --shadow-drawer: rgba(35, 38, 52, 0.4);
  --arrow-remove-bg: #292c3c; /* Mantle */
  --cursor-color: #f2d5cf;  /* Rosewater — cursor */
  /* Extended palette */
  --green: #a6d189;         /* Green — success */
  --yellow: #e5c890;        /* Yellow — warning */
  --mauve: #ca9ee6;         /* Mauve */
  --pink: #f4b8e4;          /* Pink */
  --teal: #81c8be;          /* Teal */
  --lavender: #babbf1;      /* Lavender */
  --rosewater: #f2d5cf;     /* Rosewater */
  --flamingo: #eebebe;      /* Flamingo */
  --peach: #ef9f76;         /* Peach */
  --sapphire: #85c1dc;      /* Sapphire */
  --sky: #99d1db;           /* Sky */
  --maroon: #ea999c;        /* Maroon */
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
  grid-template-columns: 280px 1fr;
  gap: 16px;
  padding: 16px;
  overflow: hidden;
  transition: padding-right 0.2s ease;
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
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px;
  align-content: start;
}
</style>
