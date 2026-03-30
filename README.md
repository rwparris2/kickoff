# Kickoff

A real-time collaborative web tool for [Shape Up](https://basecamp.com/shapeup) kick-off exercises. Teams use it to break down shaped work into scopes by dumping tasks, grouping them into scope boxes, flagging risks, and drawing dependency arrows -- all with live peer-to-peer collaboration.

No backend server required. Deploys as a static site.

## Features

- **Task dumping** -- Rapidly add unorganized tasks to a dump column
- **Scope boxes** -- Group tasks into named scopes with drag-and-drop
- **Nested tasks** -- Organize tasks hierarchically with collapse/expand
- **Dependency arrows** -- Draw directed arrows between scopes to map dependencies
- **Real-time collaboration** -- P2P sync via Yjs and WebRTC, no server needed
- **Live cursors** -- See collaborators' cursors in real time
- **Scope reordering** -- Drag-and-drop and auto-sort scopes
- **Markdown editing** -- Rich text task details powered by ProseMark
- **Offline persistence** -- Board state persists to localStorage

## Getting Started

```bash
npm install
npm run dev
```

Open the app and share the URL with your team. Each unique path (e.g. `/abc123`) is a separate room -- anyone with the same URL joins the same board.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Lint with ESLint |
| `npm run test` | Run tests with Vitest |

## Tech Stack

- **Vue 3** -- Composition API + `<script setup>` + TypeScript
- **Yjs** -- CRDT for conflict-free real-time sync
- **y-webrtc** -- Peer-to-peer transport (signaling via `wss://signaling.yjs.dev`)
- **ProseMark** -- Markdown editing with collaborative support
- **Vite** -- Dev server and build tooling
- **Vitest** -- Unit testing with happy-dom

## Architecture

All board state lives in a Yjs Doc with three shared arrays: `tasks`, `scopes`, and `dependencies`. State syncs peer-to-peer via WebRTC and persists to localStorage as base64-encoded binary Yjs state.

```
src/
  composables/
    useBoard.ts       # Core state manager -- Yjs Doc, CRUD operations
    useRoom.ts        # Room ID from URL path
    useCursors.ts     # Shared mouse positions via Yjs awareness
    usePhase.ts       # Phase/step management
    useTheme.ts       # Theme toggling
  components/
    DumpColumn.vue    # Left sidebar for rapid task entry
    ScopeBox.vue      # Named dropzone for grouped tasks
    TaskItem.vue      # Recursive task component with nesting
    DependencyArrows.vue  # SVG arrow overlay between scopes
    CursorOverlay.vue     # Remote cursor rendering
    DetailDrawer.vue      # Task detail panel with markdown editor
    PhaseBar.vue          # Phase navigation
    ThemeToggle.vue       # Light/dark theme switch
```

## Authors

Co-authored by [Claude](https://claude.ai)

## License

Private
