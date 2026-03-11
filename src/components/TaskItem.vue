<script setup lang="ts">
import type { Task } from '@/types'

const props = defineProps<{
  task: Task
}>()

const emit = defineEmits<{
  updateText: [taskId: string, text: string]
  delete: [taskId: string]
  openDetail: [taskId: string]
}>()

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
</script>

<template>
  <div class="task-item" :data-id="task.id">
    <div class="task-row">
      <span class="drag-handle">⠿</span>
      <span
        class="task-text"
        contenteditable="true"
        @blur="onBlur"
        @keydown="onKeydown"
        v-text="task.text"
      />
      <button class="detail-btn" @click.stop="emit('openDetail', task.id)" title="Details">☰</button>
      <button class="task-delete" @click.stop="emit('delete', task.id)" title="Delete">×</button>
    </div>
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
</style>
