# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Kickoff is a real-time collaborative web tool for Shape Up kick-off exercises. Teams use it to break down shaped work into scopes by dumping tasks, grouping them into scope boxes, flagging risks, and drawing dependency arrows — all with live collaboration via Yjs synced through a PartyKit server (Cloudflare). The Vue app deploys as a static site (Netlify); the realtime sync server deploys separately to Cloudflare via PartyKit.

## Commands

- `npm run dev` — Start Vite dev server (SPA history fallback enabled)
- `npm run party:dev` — Start the local PartyKit sync server on `localhost:1999` (run alongside `npm run dev`)
- `npm run build` — Type-check with vue-tsc then build with Vite
- `npm run lint` — ESLint on `src/`
- `npm run test` — Run all tests with Vitest
- `npm run party:deploy` — Deploy the PartyKit sync server to Cloudflare (needs `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`)
- `npx vitest run src/__tests__/useBoard.test.ts` — Run a single test file

## Tech Stack

- **Vue 3** with Composition API + `<script setup>` + TypeScript (strict mode)
- **Yjs** CRDT synced via **y-partykit** over WebSocket. Sync server lives in `party/server.ts`, configured by `partykit.json`, and runs on Cloudflare. Client host comes from the `VITE_PARTYKIT_HOST` env var (defaults to `localhost:1999` for local dev). Netlify can't host WebSockets, which is why sync is a separate Cloudflare/PartyKit deploy.
- **ProseMark** (`@prosemark/core`) for markdown editing in task details, with Yjs for collaboration
- **Vite** for dev/build, **Vitest** with happy-dom for testing
- **`@` path alias** maps to `src/` (configured in both vite.config.ts and tsconfig.json)
- **@formkit/drag-and-drop** for scope box reordering (uses `useDragAndDrop` composable with `dragHandle` config)

## Architecture

### Data Flow

All board state lives in a **Yjs Doc** with two Y.Arrays: `tasks` and `scopes`. Dependencies are stored as `blockedBy: string[]` on each Scope (not a separate array). State syncs through the PartyKit server (`y-partykit/provider`) and persists both to localStorage as binary Yjs state (base64-encoded) and server-side via PartyKit's `persist: { mode: 'snapshot' }`. Vue reactivity is bridged by observing Y.Array changes and copying to `ref<T[]>()`. The 10 scope dropzones are seeded **after** the provider's `synced` event (not synchronously on init) — seeding before sync would let a second peer create its own 10 scopes and merge to 20; an offline-fallback timer seeds a brand-new board if the server is unreachable.

### Composables (src/composables/)

- **useBoard(roomId)** — Core state manager. Creates Yjs Doc, the PartyKit provider, and exposes all CRUD operations for tasks, scopes, and dependencies. Mutations use `ydoc.transact()` with delete-then-insert pattern (Y.Array items are plain objects, not Y.Maps).
- **useRoom()** — Extracts room ID from URL pathname (`/abc123`), generates one if missing. Room ID drives useBoard initialization.
- **useCursors(getProvider)** — Shares mouse position via Yjs awareness protocol. Broadcasts normalized (0-1) coordinates, renders remote cursors.
- **usePhase(getYDoc)** — Manages the 5-phase workflow (dump → group → name → flag → sequence) stored in Yjs Doc. Each phase adjusts the UI to guide teams through the kick-off process.
- **useTheme()** — Dark/light theme toggle using Catppuccin palette. Persists preference to localStorage.

### Components (src/components/)

- **DumpColumn** — Left sidebar for rapid unorganized task entry
- **ScopeBox** — Named dropzone for grouped tasks (board initializes with exactly 10)
- **TaskItem** — Recursive component supporting nesting, inline editing, collapse/expand, drag-and-drop
- **DependencyArrows** — SVG overlay rendering directed arrows between scope boxes
- **CursorOverlay** — Renders remote user cursors from awareness state
- **PhaseBar** — Top bar showing current phase with contextual hints and auto-sort button (sequence phase)
- **PhaseStepper** — Phase navigation controls for advancing/reversing through the workflow
- **ScopeTargets** — Drop targets overlay shown during dump phase for quick task-to-scope assignment
- **DetailDrawer** — Side drawer for editing task details with ProseMark markdown editor
- **ThemeToggle** — Dark/light mode toggle button

### Key Patterns

- Tasks use a flat array with `parentId` for nesting (not nested objects)
- Scopes are capped at `MAX_SCOPES = 10`, pre-created on board init; additional scopes can be added via `addScope`
- Scopes track `risky` flag and `blockedBy` array for dependency/sequencing
- Task deletion cascades to all descendants
- Task drag-and-drop uses native HTML5 drag API; scope reordering uses `@formkit/drag-and-drop`
- Auto-sort orders scopes by: blocks-risky → is-risky → dependent-count → original-index
- Markdown export (`src/lib/exportMarkdown.ts`) is a pure function — App.vue injects a `getDetail` callback that reads each task's rich detail from `ydoc.getText('task-detail-<id>')`. Topbar has Export (download `.md`) and Copy MD (clipboard) buttons. Empty starter scopes (no name, no tasks) are omitted; dump tasks become an `## Unsorted` section.

## Self Evolving

Update this file with important architectural decisions and new features as the codebase develops.

<!-- ooo:START -->
<!-- ooo:VERSION:0.14.0 -->

# Ouroboros — Specification-First AI Development

> Before telling AI what to build, define what should be built.
> As Socrates asked 2,500 years ago — "What do you truly know?"
> Ouroboros turns that question into an evolutionary AI workflow engine.

Most AI coding fails at the input, not the output. Ouroboros fixes this by
**exposing hidden assumptions before any code is written**.

1. **Socratic Clarity** — Question until ambiguity ≤ 0.2
2. **Ontological Precision** — Solve the root problem, not symptoms
3. **Evolutionary Loops** — Each evaluation cycle feeds back into better specs

```
Interview → Seed → Execute → Evaluate
    ↑                           ↓
    └─── Evolutionary Loop ─────┘
```

## ooo Commands

Each command loads its agent/MCP on-demand. Details in each skill file.

| Command         | Loads                            |
| --------------- | -------------------------------- |
| `ooo`           | —                                |
| `ooo interview` | `ouroboros:socratic-interviewer` |
| `ooo seed`      | `ouroboros:seed-architect`       |
| `ooo run`       | MCP required                     |
| `ooo evolve`    | MCP: `evolve_step`               |
| `ooo evaluate`  | `ouroboros:evaluator`            |
| `ooo unstuck`   | `ouroboros:{persona}`            |
| `ooo status`    | MCP: `session_status`            |
| `ooo setup`     | —                                |
| `ooo help`      | —                                |

## Agents

Loaded on-demand — not preloaded.

**Core**: socratic-interviewer, ontologist, seed-architect, evaluator,
wonder, reflect, advocate, contrarian, judge
**Support**: hacker, simplifier, researcher, architect

<!-- ooo:END -->