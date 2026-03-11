<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Task } from '@/types'
import { useDragAndDrop } from '@formkit/drag-and-drop/vue'
import { animations, insert } from '@formkit/drag-and-drop'
import TaskItem from './TaskItem.vue'

const props = defineProps<{
  tasks: Task[]
}>()

const emit = defineEmits<{
  addTask: [text: string]
  updateText: [taskId: string, text: string]
  delete: [taskId: string]
  openDetail: [taskId: string]
  reorder: [orderedIds: string[]]
}>()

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
    emit('reorder', taskList.value.map(t => t.id))
  },
  onTransfer() {
    emit('reorder', taskList.value.map(t => t.id))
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

const newTaskText = ref('')
const inputRef = ref<HTMLTextAreaElement | null>(null)

function submit() {
  const text = newTaskText.value.trim()
  if (!text) return
  emit('addTask', text)
  newTaskText.value = ''
  inputRef.value?.focus()
}

function onInputKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    submit()
  }
}

function autoResize(e: Event) {
  const el = e.target as HTMLTextAreaElement
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + 'px'
}
</script>

<template>
  <div class="dump-column">
    <div class="dump-header">
      <h2>Dump</h2>
      <span class="task-count">{{ taskList.length }}</span>
    </div>
    <div class="dump-input-row">
      <textarea
        ref="inputRef"
        v-model="newTaskText"
        @keydown="onInputKeydown"
        @input="autoResize"
        placeholder="Type a task and hit Enter..."
        class="dump-input"
        rows="1"
        autofocus
      />
    </div>
    <div v-if="taskList.length === 0" class="dump-coaching">
      <span class="dump-coaching-icon">↓</span>
      <p>Don't organize yet. Just get everything out of your head.</p>
    </div>
    <div ref="parentRef" class="dump-tasks">
      <TaskItem
        v-for="task in taskList"
        :key="task.id"
        :task="task"
        @update-text="(id, text) => emit('updateText', id, text)"
        @delete="(id) => emit('delete', id)"
        @open-detail="(id) => emit('openDetail', id)"
      />
    </div>
  </div>
</template>

<style scoped>
.dump-column {
  background: var(--bg-secondary);
  border: 2px solid var(--border);
  border-radius: 6px;
  padding: 12px;
  min-height: 300px;
  display: flex;
  flex-direction: column;
  transition: border-color 0.15s;
}
.dump-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.dump-header h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}
.task-count {
  background: var(--badge-bg);
  color: var(--badge-text);
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 10px;
}
.dump-input {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border-input);
  border-radius: 4px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
  background: var(--bg-primary);
  color: var(--text-primary);
  resize: none;
  overflow: hidden;
  line-height: 1.4;
}
.dump-input:focus {
  border-color: var(--border-focus);
  box-shadow: 0 0 0 2px var(--accent-bg);
}
.dump-input-row {
  margin-bottom: 8px;
}
.dump-tasks {
  flex: 1;
  overflow-y: auto;
  min-height: 40px;
}
.dump-coaching {
  text-align: center;
  padding: 20px 16px;
  color: var(--text-placeholder);
}
.dump-coaching-icon {
  font-size: 28px;
  opacity: 0.4;
  display: block;
  margin-bottom: 8px;
}
.dump-coaching p {
  font-size: 12px;
  line-height: 1.6;
}
</style>
