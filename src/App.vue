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
:root,
[data-theme="light"] {
  --bg-page: #fafafa;
  --bg-primary: #fff;
  --bg-secondary: #f8f8f8;
  --bg-hover: #f0f0f0;
  --bg-input: #fafafa;
  --bg-input-focus: #fff;
  --bg-accent: #f0f4ff;
  --text-primary: #333;
  --text-secondary: #666;
  --text-muted: #888;
  --text-placeholder: #bbb;
  --border: #e0e0e0;
  --border-light: #ddd;
  --border-input: #ccc;
  --border-focus: #4a90d9;
  --accent: #4a90d9;
  --accent-bg: rgba(74, 144, 217, 0.15);
  --danger: #e44;
  --danger-bg: rgba(228, 68, 68, 0.15);
  --arrow: #f0a030;
  --arrow-bg: #fef5e0;
  --badge-bg: #ddd;
  --badge-text: #666;
  --shadow-drawer: rgba(0, 0, 0, 0.08);
  --arrow-remove-bg: #fff;
}

[data-theme="dark"] {
  --bg-page: #1a1a2e;
  --bg-primary: #16213e;
  --bg-secondary: #1a1a2e;
  --bg-hover: #1f2b47;
  --bg-input: #1a1a2e;
  --bg-input-focus: #16213e;
  --bg-accent: #1a2744;
  --text-primary: #e0e0e0;
  --text-secondary: #a0a0b0;
  --text-muted: #707080;
  --text-placeholder: #505060;
  --border: #2a2a4a;
  --border-light: #2a2a4a;
  --border-input: #3a3a5a;
  --border-focus: #4a90d9;
  --accent: #5a9fea;
  --accent-bg: rgba(90, 159, 234, 0.15);
  --danger: #f06060;
  --danger-bg: rgba(240, 96, 96, 0.15);
  --arrow: #f0a030;
  --arrow-bg: #3a2e10;
  --badge-bg: #2a2a4a;
  --badge-text: #a0a0b0;
  --shadow-drawer: rgba(0, 0, 0, 0.3);
  --arrow-remove-bg: #16213e;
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
