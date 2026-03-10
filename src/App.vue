<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoom } from '@/composables/useRoom'
import { useBoard } from '@/composables/useBoard'
import { useCursors } from '@/composables/useCursors'
import DumpColumn from '@/components/DumpColumn.vue'
import ScopeBox from '@/components/ScopeBox.vue'
import DependencyArrows from '@/components/DependencyArrows.vue'
import CursorOverlay from '@/components/CursorOverlay.vue'

const { roomId, shareUrl } = useRoom()
const {
  tasks,
  scopes,
  dependencies,
  peerCount,
  getProvider,
  addTask,
  updateTaskText,
  moveTask,
  reorderTask,
  deleteTask,
  nestTask,
  addScope,
  renameScope,
  toggleRisk,
  deleteScope,
  addDependency,
  removeDependency,
} = useBoard(roomId)

const { remoteCursors } = useCursors(getProvider)

const arrowSource = ref<string | null>(null)
const copied = ref(false)

const dumpTasks = computed(() =>
  tasks.value.filter(t => t.scopeId === null && t.parentId === null)
)

function scopeTasks(scopeId: string) {
  return tasks.value.filter(t => t.scopeId === scopeId && t.parentId === null)
}

function onAddTask(text: string) {
  addTask(text, null)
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
  // If we already have a source and this is a different scope, complete the arrow
  if (arrowSource.value && arrowSource.value !== scopeId) {
    addDependency(arrowSource.value, scopeId)
    arrowSource.value = null
    return
  }
  // Toggle source selection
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

function copyShareUrl() {
  navigator.clipboard.writeText(shareUrl())
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}

const canAddScope = computed(() => scopes.value.length < 10)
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
      </div>
    </header>
    <div class="board">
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
            @update-text="updateTaskText"
            @delete-task="deleteTask"
            @dragstart-task="() => {}"
            @nest-task="nestTask"
            @reorder-task="(did: string, tid: string, pos: 'before' | 'after') => onReorderScope(scope.id, did, tid, pos)"
            @arrow-start="onArrowStart"
            @arrow-end="onArrowEnd"
          />
          <button
            v-if="canAddScope"
            class="add-scope-btn"
            @click="addScope"
          >
            + Add scope
          </button>
          <div
            v-if="!canAddScope"
            class="scope-limit"
          >
            Max 10 scopes reached
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #fafafa;
  color: #333;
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
  background: #fff;
  border-bottom: 1px solid #e0e0e0;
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
  color: #888;
  background: #f0f0f0;
  padding: 3px 8px;
  border-radius: 10px;
}
.share-btn {
  font-size: 13px;
  padding: 5px 12px;
  border: 1px solid #ccc;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
}
.share-btn:hover {
  background: #f0f0f0;
}
.board {
  flex: 1;
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 16px;
  padding: 16px;
  overflow: hidden;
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
.add-scope-btn {
  border: 2px dashed #ccc;
  border-radius: 6px;
  background: none;
  color: #999;
  font-size: 13px;
  padding: 24px;
  cursor: pointer;
  min-height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.add-scope-btn:hover {
  border-color: #999;
  color: #666;
}
.scope-limit {
  border: 2px dashed #eee;
  border-radius: 6px;
  color: #bbb;
  font-size: 12px;
  padding: 24px;
  text-align: center;
  min-height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
