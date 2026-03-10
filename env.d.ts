/// <reference types="vite/client" />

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

declare module 'y-webrtc' {
  import { Doc } from 'yjs'
  export class WebrtcProvider {
    constructor(roomName: string, ydoc: Doc, opts?: {
      signaling?: string[]
      password?: string | null
      awareness?: any
      maxConns?: number
      filterBcConns?: boolean
      peerOpts?: any
    })
    awareness: any
    connected: boolean
    roomName: string
    destroy(): void
    connect(): void
    disconnect(): void
    on(event: string, cb: (...args: any[]) => void): void
    off(event: string, cb: (...args: any[]) => void): void
  }
}
