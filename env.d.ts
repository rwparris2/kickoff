/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PARTYKIT_HOST?: string
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

declare module 'y-codemirror.next' {
  import type { Extension } from '@codemirror/state'
  import type { Text } from 'yjs'
  export function yCollab(yText: Text, awareness?: any, options?: { undoManager?: any }): Extension
}
