<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Task, Scope, Phase } from '@/types'
import { useDragAndDrop } from '@formkit/drag-and-drop/vue'
import { animations, insert } from '@formkit/drag-and-drop'
import TaskItem from './TaskItem.vue'

const props = defineProps<{
  scope: Scope
  tasks: Task[]
  scopeIndex: number
  phase: Phase
  drawingArrowFrom: string | null
}>()

const emit = defineEmits<{
  rename: [scopeId: string, name: string]
  toggleRisk: [scopeId: string]
  delete: [scopeId: string]
  addTask: [text: string, scopeId: string]
  updateText: [taskId: string, text: string]
  deleteTask: [taskId: string]
  openDetail: [taskId: string]
  reorder: [scopeId: string, orderedIds: string[]]
  startArrow: [scopeId: string]
  completeArrow: [targetScopeId: string]
}>()

const SCOPE_ACCENT_KEYS = ['blue','red','peach','mauve','teal','pink','yellow','flamingo','sapphire','green']
const accentKey = computed(() => SCOPE_ACCENT_KEYS[props.scopeIndex] || 'blue')

const [parentRef, taskList] = useDragAndDrop<Task>(props.tasks, {
  group: 'tasks',
  plugins: [
    animations(),
    insert({
      insertPoint: () => {
        const el = document.createElement('div')
        el.style.height = '2px'
        el.style.background = 'var(--accent)'
        el.style.borderRadius = '1px'
        el.style.margin = '2px 0'
        return el
      },
    }),
  ],
  dragHandle: '.drag-handle',
  onSort() {
    emit('reorder', props.scope.id, taskList.value.map(t => t.id))
  },
  onTransfer() {
    emit('reorder', props.scope.id, taskList.value.map(t => t.id))
  },
})

// Sync props → FormKit when Yjs pushes updates
watch(() => props.tasks, (newTasks) => {
  const currentIds = taskList.value.map(t => t.id).join(',')
  const newIds = newTasks.map(t => t.id).join(',')
  if (currentIds !== newIds) {
    taskList.value = [...newTasks]
  }
}, { deep: true })

const nameEditing = ref(false)

function onNameBlur(e: Event) {
  nameEditing.value = false
  const name = (e.target as HTMLElement).textContent?.trim() || ''
  emit('rename', props.scope.id, name)
}

function onNameKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    ;(e.target as HTMLElement).blur()
  }
}

const newTaskText = ref('')
const scopeInputRef = ref<HTMLTextAreaElement | null>(null)

function onAddTask() {
  const text = newTaskText.value.trim()
  if (!text) return
  emit('addTask', text, props.scope.id)
  newTaskText.value = ''
  if (scopeInputRef.value) {
    scopeInputRef.value.style.height = 'auto'
  }
}

function onScopeInputKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    onAddTask()
  }
}

function autoResize(e: Event) {
  const el = e.target as HTMLTextAreaElement
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + 'px'
}

const displayName = computed(() => props.scope.name || '')
</script>

<template>
  <div
    class="scope-box"
    :class="{
      'risky': scope.risky,
      'arrow-target': drawingArrowFrom && drawingArrowFrom !== scope.id,
      'arrow-source': drawingArrowFrom === scope.id,
    }"
    :data-scope-id="scope.id"
    @click="drawingArrowFrom && drawingArrowFrom !== scope.id ? emit('completeArrow', scope.id) : undefined"
  >
    <div class="scope-header">
      <span class="scope-number scope-drag-handle">{{ scopeIndex + 1 }}</span>
      <span
        class="scope-name"
        :class="{ 'scope-name-prompt': !scope.name }"
        contenteditable="true"
        placeholder="Name this scope..."
        @focus="nameEditing = true"
        @blur="onNameBlur"
        @keydown="onNameKeydown"
        v-text="displayName"
      />
      <div class="scope-actions">
        <span class="scope-color-dot" :style="{ background: `var(--${accentKey})` }" />
        <button
          class="arrow-btn"
          :class="{ active: drawingArrowFrom === scope.id }"
          @click.stop="emit('startArrow', scope.id)"
          title="Draw dependency arrow from this scope"
        >→</button>
        <button
          class="risk-btn"
          :class="{ active: scope.risky }"
          @click="emit('toggleRisk', scope.id)"
          title="Toggle risk flag"
        >⚠</button>
        <button
          class="delete-btn"
          @click="emit('delete', scope.id)"
          title="Delete scope"
        >×</button>
      </div>
    </div>
    <div ref="parentRef" class="scope-tasks">
      <TaskItem
        v-for="task in taskList"
        :key="task.id"
        :task="task"
        @update-text="(id, text) => emit('updateText', id, text)"
        @delete="(id) => emit('deleteTask', id)"
        @open-detail="(id) => emit('openDetail', id)"
      />
    </div>
    <div v-if="taskList.length === 0 && !newTaskText" class="scope-empty">
      Drop tasks here
    </div>
    <div class="scope-input-row">
      <textarea
        ref="scopeInputRef"
        v-model="newTaskText"
        @keydown="onScopeInputKeydown"
        @input="autoResize"
        placeholder="Add task..."
        class="scope-input"
        rows="1"
      />
    </div>
  </div>
</template>

<style scoped>
.scope-box {
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 6px;
  padding: 10px;
  min-height: 120px;
  display: flex;
  flex-direction: column;
  transition: border-color 0.15s, box-shadow 0.15s;
  position: relative;
}
.scope-box.risky {
  border-color: var(--danger);
  box-shadow: 0 0 0 2px var(--danger-bg);
}
.scope-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  gap: 4px;
}
.scope-name {
  font-weight: 600;
  font-size: 14px;
  color: var(--text-primary);
  outline: none;
  padding: 1px 4px;
  border-radius: 3px;
  min-width: 30px;
  flex: 1;
}
.scope-name:focus {
  background: var(--bg-accent);
}
.scope-name:empty::before {
  content: attr(placeholder);
  color: var(--accent);
  font-style: italic;
  opacity: 0.7;
  font-size: 12px;
}
.scope-name-prompt {
  color: var(--accent);
  font-style: italic;
  opacity: 0.7;
  font-size: 12px;
}
.scope-actions {
  display: flex;
  gap: 2px;
  flex-shrink: 0;
  align-items: center;
}
.scope-actions {
  position: relative;
  z-index: 10;
}
.scope-actions button {
  border: none;
  background: none;
  cursor: pointer;
  font-size: 14px;
  padding: 2px 4px;
  border-radius: 3px;
  color: var(--text-placeholder);
}
.scope-actions button:hover {
  background: var(--bg-hover);
  color: var(--text-secondary);
}
.risk-btn.active {
  color: var(--danger) !important;
}
.arrow-btn.active {
  color: var(--accent) !important;
  background: var(--bg-accent);
}
.delete-btn:hover {
  color: var(--danger) !important;
}
.scope-box.arrow-target {
  border-color: var(--accent);
  cursor: crosshair;
}
.scope-box.arrow-source {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-bg);
}
.scope-tasks {
  flex: 1;
  min-height: 20px;
}
.scope-empty {
  color: var(--text-placeholder);
  font-size: 12px;
  text-align: center;
  padding: 16px 0;
  font-style: italic;
}
.scope-input-row {
  margin-top: 4px;
}
.scope-input {
  width: 100%;
  padding: 4px 6px;
  border: 1px solid var(--border-light);
  border-radius: 3px;
  font-size: 12px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
  background: var(--bg-input);
  color: var(--text-primary);
  resize: none;
  overflow: hidden;
  line-height: 1.4;
}
.scope-input:focus {
  border-color: var(--border-focus);
  background: var(--bg-input-focus);
}
.scope-number {
  font-size: 10px;
  color: var(--text-placeholder);
  font-weight: 600;
  width: 16px;
  text-align: center;
  flex-shrink: 0;
}
.scope-drag-handle {
  cursor: grab;
}
.scope-drag-handle:active {
  cursor: grabbing;
}
.scope-color-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.scope-name:focus {
  animation: fadeHighlight 0.5s ease;
}
@keyframes fadeHighlight {
  from { background: var(--accent-bg); box-shadow: 0 0 0 3px var(--accent-bg); }
  to { background: var(--bg-accent); box-shadow: none; }
}
</style>
