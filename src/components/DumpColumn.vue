<script setup lang="ts">
import { ref } from 'vue'
import type { Task } from '@/types'
import TaskItem from './TaskItem.vue'

defineProps<{
  tasks: Task[]
  allTasks: Task[]
}>()

const emit = defineEmits<{
  addTask: [text: string]
  updateText: [taskId: string, text: string]
  delete: [taskId: string]
  dragstart: [taskId: string]
  drop: [taskId: string]
  nest: [taskId: string, parentId: string | null]
  reorder: [draggedTaskId: string, targetTaskId: string, position: 'before' | 'after']
  openDetail: [taskId: string]
}>()

const newTaskText = ref('')
const inputRef = ref<HTMLInputElement | null>(null)
const dragOver = ref(false)

function submit() {
  const text = newTaskText.value.trim()
  if (!text) return
  emit('addTask', text)
  newTaskText.value = ''
  inputRef.value?.focus()
}

function onDragOver(e: DragEvent) {
  e.preventDefault()
  e.dataTransfer!.dropEffect = 'move'
  dragOver.value = true
}

function onDragLeave() {
  dragOver.value = false
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  dragOver.value = false
  const taskId = e.dataTransfer!.getData('text/plain')
  if (taskId) {
    emit('drop', taskId)
  }
}

function getChildren(taskId: string, allTasks: Task[]): Task[] {
  return allTasks.filter(t => t.parentId === taskId)
}
</script>

<template>
  <div
    class="dump-column"
    :class="{ 'drag-over': dragOver }"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <div class="dump-header">
      <h2>Dump</h2>
      <span class="task-count">{{ tasks.length }}</span>
    </div>
    <div class="dump-input-row">
      <input
        ref="inputRef"
        v-model="newTaskText"
        @keydown.enter="submit"
        placeholder="Type a task and hit Enter..."
        class="dump-input"
        autofocus
      />
    </div>
    <div class="dump-tasks">
      <TaskItem
        v-for="task in tasks"
        :key="task.id"
        :task="task"
        :children="getChildren(task.id, allTasks)"
        :all-tasks="allTasks"
        @update-text="(id, text) => emit('updateText', id, text)"
        @delete="(id) => emit('delete', id)"
        @dragstart="(id) => emit('dragstart', id)"
        @nest="(id, pid) => emit('nest', id, pid)"
        @reorder="(did, tid, pos) => emit('reorder', did, tid, pos)"
        @open-detail="(id) => emit('openDetail', id)"
      />
    </div>
  </div>
</template>

<style scoped>
.dump-column {
  background: #f8f8f8;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  padding: 12px;
  min-height: 300px;
  display: flex;
  flex-direction: column;
  transition: border-color 0.15s;
}
.dump-column.drag-over {
  border-color: #4a90d9;
  background: #f0f4ff;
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
  color: #333;
}
.task-count {
  background: #ddd;
  color: #666;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 10px;
}
.dump-input {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 13px;
  outline: none;
  box-sizing: border-box;
}
.dump-input:focus {
  border-color: #4a90d9;
  box-shadow: 0 0 0 2px rgba(74, 144, 217, 0.15);
}
.dump-input-row {
  margin-bottom: 8px;
}
.dump-tasks {
  flex: 1;
  overflow-y: auto;
}
</style>
