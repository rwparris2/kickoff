export interface Task {
  id: string
  text: string
  scopeId: string | null // null = in dump
}

export interface Scope {
  id: string
  name: string
  risky: boolean
}

export interface Dependency {
  id: string
  fromScopeId: string
  toScopeId: string
}

export interface Board {
  tasks: Task[]
  scopes: Scope[]
  dependencies: Dependency[]
}

export type Phase = 'dump' | 'group' | 'name' | 'flag' | 'sequence'

export const PHASES: Phase[] = ['dump', 'group', 'name', 'flag', 'sequence']

export const PHASE_META: Record<Phase, { icon: string; label: string; description: string }> = {
  dump: { icon: '↓', label: 'Dump', description: 'Get everything out of your head' },
  group: { icon: '◫', label: 'Group', description: 'Drag tasks into unnamed boxes' },
  name: { icon: 'Aa', label: 'Name', description: 'Name the scopes you created' },
  flag: { icon: '⚑', label: 'Flag', description: 'Which scopes have unknowns?' },
  sequence: { icon: '→', label: 'Sequence', description: 'Pick a starting point, order the work' },
}
