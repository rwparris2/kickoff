# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Kickoff is a real-time collaborative web tool for Shape Up kick-off exercises. Teams use it to break down shaped work into scopes by dumping tasks, grouping them into scope boxes, flagging risks, and drawing dependency arrows — all with live P2P collaboration via Yjs/WebRTC. No backend server required; deploys as a static site.

## Commands

- `npm run dev` — Start Vite dev server (SPA history fallback enabled)
- `npm run build` — Type-check with vue-tsc then build with Vite
- `npm run lint` — ESLint on `src/`
- `npm run test` — Run all tests with Vitest
- `npx vitest run src/__tests__/useBoard.test.ts` — Run a single test file

## Tech Stack

- **Vue 3** with Composition API + `<script setup>` + TypeScript (strict mode)
- **Yjs** CRDT with **y-webrtc** for P2P real-time sync (signaling via `wss://signaling.yjs.dev`)
- **ProseMark** (`@prosemark/core`) for markdown editing in task details, with Yjs for collaboration
- **Vite** for dev/build, **Vitest** with happy-dom for testing
- **`@` path alias** maps to `src/` (configured in both vite.config.ts and tsconfig.json)

## Architecture

### Data Flow

All board state lives in a **Yjs Doc** with three Y.Arrays: `tasks`, `scopes`, `dependencies`. State syncs P2P via WebRTC and persists to localStorage as binary Yjs state (base64-encoded). Vue reactivity is bridged by observing Y.Array changes and copying to `ref<T[]>()`.

### Composables (src/composables/)

- **useBoard(roomId)** — Core state manager. Creates Yjs Doc, WebRTC provider, and exposes all CRUD operations for tasks, scopes, and dependencies. Mutations use `ydoc.transact()` with delete-then-insert pattern (Y.Array items are plain objects, not Y.Maps).
- **useRoom()** — Extracts room ID from URL pathname (`/abc123`), generates one if missing. Room ID drives useBoard initialization.
- **useCursors(getProvider)** — Shares mouse position via Yjs awareness protocol. Broadcasts normalized (0-1) coordinates, renders remote cursors.

### Components (src/components/)

- **DumpColumn** — Left sidebar for rapid unorganized task entry
- **ScopeBox** — Named dropzone for grouped tasks (board initializes with exactly 10)
- **TaskItem** — Recursive component supporting nesting, inline editing, collapse/expand, drag-and-drop
- **DependencyArrows** — SVG overlay rendering directed arrows between scope boxes
- **CursorOverlay** — Renders remote user cursors from awareness state

### Key Patterns

- Tasks use a flat array with `parentId` for nesting (not nested objects)
- Scopes are capped at `MAX_SCOPES = 10`, pre-created on board init
- Task deletion cascades to all descendants
- Drag-and-drop uses native HTML5 drag API with custom reorder logic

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