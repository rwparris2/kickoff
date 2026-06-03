import type { Task, Scope } from '@/types'

/**
 * Render the board as a Markdown document: scopes (numbered, with risk flags and
 * dependencies) and their tasks, rich per-task detail as blockquotes, and a final
 * Unsorted section for dump tasks. Pure function — `getDetail` supplies a task's
 * detail markdown (empty string when none).
 */
export function exportToMarkdown(
  tasks: Task[],
  scopes: Scope[],
  getDetail: (taskId: string) => string,
): string {
  const nameById = new Map(scopes.map((s) => [s.id, s.name.trim() || 'Untitled scope']))
  const tasksByScope = (scopeId: string | null) => tasks.filter((t) => t.scopeId === scopeId)

  const lines: string[] = ['# Kickoff', '']

  let n = 0
  for (const scope of scopes) {
    const scopeTasks = tasksByScope(scope.id)
    // Skip the blank starter boxes: no name and no tasks.
    if (!scope.name.trim() && scopeTasks.length === 0) continue

    n++
    const title = scope.name.trim() || 'Untitled scope'
    lines.push(`## ${n}. ${title}${scope.risky ? ' ⚑ *(risky)*' : ''}`)

    if (scope.blockedBy.length > 0) {
      const names = scope.blockedBy.map((id) => nameById.get(id) ?? 'Untitled scope')
      lines.push(`*Blocked by: ${names.join(', ')}*`)
    }
    lines.push('')

    for (const task of scopeTasks) {
      lines.push(...renderTask(task, getDetail))
    }
    lines.push('')
  }

  const dumpTasks = tasksByScope(null)
  if (dumpTasks.length > 0) {
    lines.push('## Unsorted', '')
    for (const task of dumpTasks) {
      lines.push(...renderTask(task, getDetail))
    }
    lines.push('')
  }

  return lines.join('\n')
}

function renderTask(task: Task, getDetail: (taskId: string) => string): string[] {
  const out = [`- [ ] ${task.text}`]
  const detail = getDetail(task.id).trim()
  if (detail) {
    for (const line of detail.split('\n')) {
      out.push(line ? `  > ${line}` : '  >')
    }
  }
  return out
}
