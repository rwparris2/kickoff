export interface Task {
  id: string
  text: string
  parentId: string | null
  scopeId: string | null // null = in dump
}

export interface Scope {
  id: string
  name: string
  risky: boolean
}

export interface Dependency {
  fromScopeId: string
  toScopeId: string
}

export interface Board {
  tasks: Task[]
  scopes: Scope[]
  dependencies: Dependency[]
}
