<script setup lang="ts">
import { ref } from 'vue'
import type { Task } from '@/types'

const props = defineProps<{
  task: Task
  children: Task[]
  allTasks: Task[]
  depth?: number
}>()

const emit = defineEmits<{
  updateText: [taskId: string, text: string]
  delete: [taskId: string]
  dragstart: [taskId: string]
  nest: [taskId: string, parentId: string | null]
  reorder: [draggedTaskId: string, targetTaskId: string, position: 'before' | 'after']
  openDetail: [taskId: string]
}>()

const collapsed = ref(false)
const dropIndicator = ref<'before' | 'after' | 'nest' | null>(null)

function onBlur(e: Event) {
  const el = e.target as HTMLElement
  const text = el.innerText.replace(/\n$/, '') || ''
  if (text !== props.task.text) {
    emit('updateText', props.task.id, text)
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    ;(e.target as HTMLElement).blur()
  }
}

function onDragStart(e: DragEvent) {
  e.dataTransfer!.setData('text/plain', props.task.id)
  e.dataTransfer!.effectAllowed = 'move'
  emit('dragstart', props.task.id)
}

function onDragOver(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  e.dataTransfer!.dropEffect = 'move'
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const third = rect.height / 3
  const y = e.clientY - rect.top
  if (y < third) {
    dropIndicator.value = 'before'
  } else if (y > third * 2) {
    dropIndicator.value = 'after'
  } else {
    dropIndicator.value = 'nest'
  }
}

function onDragLeave() {
  dropIndicator.value = null
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  const taskId = e.dataTransfer!.getData('text/plain')
  if (taskId && taskId !== props.task.id && dropIndicator.value) {
    if (dropIndicator.value === 'nest') {
      emit('nest', taskId, props.task.id)
    } else {
      emit('reorder', taskId, props.task.id, dropIndicator.value)
    }
  }
  dropIndicator.value = null
}

function getChildren(taskId: string): Task[] {
  return props.allTasks.filter(t => t.parentId === taskId)
}
</script>

<template>
  <div
    class="task-item"
    :class="{
      'drop-before': dropIndicator === 'before',
      'drop-after': dropIndicator === 'after',
      'drop-nest': dropIndicator === 'nest',
    }"
    :style="{ paddingLeft: (depth || 0) * 16 + 'px' }"
    draggable="true"
    @dragstart.stop="onDragStart"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <div class="task-row">
      <button
        v-if="children.length > 0"
        class="collapse-btn"
        @click.stop="collapsed = !collapsed"
        :title="collapsed ? 'Expand' : 'Collapse'"
      >{{ collapsed ? '▸' : '▾' }}</button>
      <span v-else class="collapse-spacer"></span>
      <span class="drag-handle">⠿</span>
      <span
        class="task-text"
        contenteditable="true"
        @blur="onBlur"
        @keydown="onKeydown"
        v-text="task.text"
      />
      <button v-if="task.parentId" class="unnest-btn" @click.stop="emit('nest', task.id, null)" title="Unnest">←</button>
      <button class="detail-btn" @click.stop="emit('openDetail', task.id)" title="Details">☰</button>
      <button class="task-delete" @click.stop="emit('delete', task.id)" title="Delete">×</button>
    </div>
    <template v-if="!collapsed">
      <TaskItem
        v-for="child in children"
        :key="child.id"
        :task="child"
        :children="getChildren(child.id)"
        :all-tasks="allTasks"
        :depth="(depth || 0) + 1"
        @update-text="(id, text) => emit('updateText', id, text)"
        @delete="(id) => emit('delete', id)"
        @dragstart="(id) => emit('dragstart', id)"
        @nest="(id, pid) => emit('nest', id, pid)"
        @reorder="(did, tid, pos) => emit('reorder', did, tid, pos)"
        @open-detail="(id) => emit('openDetail', id)"
      />
    </template>
  </div>
</template>

<style scoped>
.task-item {
  user-select: none;
}
.task-row {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  padding: 4px 6px;
  border: 1px solid var(--border-light);
  border-radius: 3px;
  margin-bottom: 3px;
  background: var(--bg-primary);
  color: var(--text-primary);
  cursor: grab;
}
.task-row:hover {
  border-color: var(--text-muted);
}
.drag-handle {
  color: var(--text-placeholder);
  font-size: 12px;
  cursor: grab;
  flex-shrink: 0;
}
.task-text {
  flex: 1;
  outline: none;
  min-width: 0;
  font-size: 13px;
  line-height: 1.4;
  padding: 1px 2px;
  border-radius: 2px;
  white-space: pre-wrap;
  word-break: break-word;
}
.task-text:focus {
  background: var(--bg-accent);
}
.task-delete {
  border: none;
  background: none;
  color: var(--text-placeholder);
  cursor: pointer;
  font-size: 16px;
  padding: 0 2px;
  line-height: 1;
  flex-shrink: 0;
}
.task-delete:hover {
  color: var(--danger);
}
.collapse-btn {
  border: none;
  background: none;
  cursor: pointer;
  font-size: 10px;
  padding: 0 2px;
  color: var(--text-muted);
  flex-shrink: 0;
  width: 14px;
  text-align: center;
}
.collapse-btn:hover {
  color: var(--text-primary);
}
.collapse-spacer {
  width: 14px;
  flex-shrink: 0;
}
.unnest-btn {
  border: none;
  background: none;
  color: var(--text-placeholder);
  cursor: pointer;
  font-size: 12px;
  padding: 0 2px;
  line-height: 1;
  flex-shrink: 0;
}
.unnest-btn:hover {
  color: var(--accent);
}
.detail-btn {
  border: none;
  background: none;
  color: var(--text-placeholder);
  cursor: pointer;
  font-size: 12px;
  padding: 0 2px;
  line-height: 1;
  flex-shrink: 0;
}
.detail-btn:hover {
  color: var(--accent);
}
.task-item.drop-before {
  border-top: 2px solid var(--accent);
}
.task-item.drop-after {
  border-bottom: 2px solid var(--accent);
}
.task-item.drop-nest > .task-row {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
  background: var(--bg-accent);
}
</style>
