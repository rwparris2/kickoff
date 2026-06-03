# Kickoff

A real-time collaborative web tool for [Shape Up](https://basecamp.com/shapeup) kick-off exercises. Teams use it to break down shaped work into scopes by dumping tasks, grouping them into scope boxes, flagging risks, and drawing dependency arrows -- all with live collaboration.

The Vue app deploys as a static site (Netlify). Real-time sync runs on a small [PartyKit](https://www.partykit.io/) server deployed to Cloudflare -- see [Deployment](#deployment).

## Features

- **Task dumping** -- Rapidly add unorganized tasks to a dump column
- **Scope boxes** -- Group tasks into named scopes with drag-and-drop
- **Nested tasks** -- Organize tasks hierarchically with collapse/expand
- **Dependency arrows** -- Draw directed arrows between scopes to map dependencies
- **Real-time collaboration** -- Live sync via Yjs over a PartyKit WebSocket server
- **Live cursors** -- See collaborators' cursors in real time
- **Scope reordering** -- Drag-and-drop and auto-sort scopes
- **Markdown editing** -- Rich text task details powered by ProseMark
- **Offline persistence** -- Board state persists to localStorage (and server-side via PartyKit)

## Getting Started

Run the Vite app and the local PartyKit sync server side by side (two terminals):

```bash
npm install

npm run party:dev   # terminal 1 -- sync server on localhost:1999
npm run dev         # terminal 2 -- Vite dev server
```

With no `VITE_PARTYKIT_HOST` set, the app connects to `localhost:1999` automatically, so local dev needs no extra config.

Open the app and share the URL with your team. Each unique path (e.g. `/abc123`) is a separate room -- anyone with the same URL joins the same board.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run party:dev` | Start the local PartyKit sync server (`localhost:1999`) |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Lint with ESLint |
| `npm run test` | Run tests with Vitest |
| `npm run party:deploy` | Deploy the PartyKit sync server to Cloudflare |

## Deployment

The frontend and the realtime sync server deploy separately, because Netlify cannot host the persistent WebSocket connection that live sync needs.

### Sync server (PartyKit → Cloudflare)

The server lives in [`party/server.ts`](party/server.ts) and is configured by [`partykit.json`](partykit.json). Deploy it with:

```bash
npm run party:deploy
```

The current production deployment is hosted at:

```
kickoff.rwparris2.partykit.dev
```

### Frontend (Netlify)

Netlify builds and serves the static app. It needs one **build-time** environment variable so the client knows where the sync server is:

| Variable | Value |
|----------|-------|
| `VITE_PARTYKIT_HOST` | `kickoff.rwparris2.partykit.dev` |

Set it under **Site configuration → Environment variables**, then trigger a redeploy (Vite inlines env vars at build time, so a rebuild is required for changes to take effect). The value is the host only -- no `https://` or `wss://` prefix; the provider adds the protocol.

See [`.env.example`](.env.example) for local overrides.

## Tech Stack

- **Vue 3** -- Composition API + `<script setup>` + TypeScript
- **Yjs** -- CRDT for conflict-free real-time sync
- **y-partykit** -- Yjs provider syncing over a PartyKit WebSocket server (Cloudflare)
- **ProseMark** -- Markdown editing with collaborative support
- **Vite** -- Dev server and build tooling
- **Vitest** -- Unit testing with happy-dom

## Architecture

All board state lives in a Yjs Doc with two shared arrays: `tasks` and `scopes`. Dependencies are stored as a `blockedBy: string[]` on each scope (not a separate array). State syncs through the PartyKit server and persists to localStorage as base64-encoded binary Yjs state, plus server-side via PartyKit's snapshot persistence.

```
src/
  composables/
    useBoard.ts       # Core state manager -- Yjs Doc, PartyKit provider, CRUD operations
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
party/
  server.ts           # PartyKit Yjs sync server (deployed to Cloudflare)
```

## Authors

Co-authored by [Claude](https://claude.ai)

## License

Private
