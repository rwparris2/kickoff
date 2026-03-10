# Phase-Aware Layout Redesign

**Date:** 2026-03-10
**Status:** Approved
**Spec:** `ui-refactor/redisgn.md` (merge both halves, first wins ties)

## Goal

Add a 5-phase layout system (Dump → Group → Name → Flag → Sequence) that guides users through Singer's kick-off exercise. The board adapts its visual hierarchy per phase while remaining fully freeform (no gates).

## Architecture

### Phase State
- `usePhase` composable manages phase via Yjs `Y.Map('meta')` for cross-peer sync
- URL query param `?phase=dump` stays in sync (read on load, update on change)
- `data-phase` attribute on `.board` container drives all CSS layout shifts

### CSS-First Approach
- Dump column width: 45% in dump phase, 180px in others — CSS only via `[data-phase]` selectors
- Scope grid: `repeat(3, 1fr)`, responsive to `repeat(2, 1fr)` below 900px
- Transitions: 0.4s cubic-bezier(0.4, 0, 0.2, 1) on dump column width
- Components stay phase-agnostic except ScopeBox (progressive disclosure needs minimal awareness)

### New Components
- `PhaseStepper` — pill buttons with active/completed/future states, connector lines
- `PhaseBar` — thin description bar below topbar with phase label + hint
- `ScopeTargets` — dump-phase preview showing 10 numbered dashed squares

### Modified Components
- `App.vue` — phase stepper, phase bar, data-phase binding, scope hover tracking
- `DumpColumn` — coaching text for empty state
- `ScopeBox` — progressive disclosure (name field, flag, color dot), scope index, chip mode for empty scopes
- `DependencyArrows` — Bézier curves, per-source color coding, hover-to-isolate, draw-in animation

### Unchanged
- Data model (tasks, scopes, dependencies)
- Drag-and-drop, task CRUD, nesting, detail drawer
- Theme system, Demo button, Share button
- Yjs/WebRTC collaboration layer

## Interview Decisions

| Decision | Answer |
|----------|--------|
| Spec conflicts | First half wins ties |
| Phase storage | URL `?phase=` + Yjs-synced |
| Phase sync | Yjs shared state (all see same phase) |
| Phase styling | CSS-only via `data-phase` attribute |
| Detail drawer | Available in all phases |
| Empty scopes | Collapse to chips (not hidden) |
| Animations | All (slide-in, highlight, arrow draw-in, transitions) |
| Arrow hover | Full hover-to-isolate |
| Grid columns | Responsive 2-3 |
| Scope collapse | No |
| Arrow paths | Rewrite to spec Bézier |
| Color scheme | Preserve existing Catppuccin |

## Arrow Color Mapping

Scope index → Catppuccin accent (resolved via existing CSS vars):

| Index | Color | Light | Dark |
|-------|-------|-------|------|
| 0 | blue | #1e66f5 | #8caaee |
| 1 | red | #d20f39 | #e78284 |
| 2 | peach | #fe640b | #ef9f76 |
| 3 | mauve | #8839ef | #ca9ee6 |
| 4 | teal | #179299 | #81c8be |
| 5 | pink | #ea76cb | #f4b8e4 |
| 6 | yellow | #df8e1d | #e5c890 |
| 7 | flamingo | #dd7878 | #eebebe |
| 8 | sapphire | #209fb5 | #85c1dc |
| 9 | green | #40a02b | #a6d189 |
