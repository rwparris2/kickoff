# Dependency Arrows & Add Scope — Design

## Features

1. **Dependency Arrows** — SVG overlay with Bezier curves, color-by-source, hover-to-isolate, click-to-draw UX
2. **Add Scope** — button to create scopes beyond the initial 10

## Data Model

### useBoard.ts additions

- `dependencies` Y.Array stores `{ id, fromScopeId, toScopeId }` objects
- `addDependency(fromScopeId, toScopeId)` — prevents duplicates and self-references
- `removeDependency(id)` — deletes by id
- `addScope()` — creates new scope with incrementing ID
- All synced via Yjs like existing tasks/scopes

### App.vue local state

- `arrowSource: ref<string | null>` — scope ID when drawing mode is active
- `hoveredScopeId: ref<string | null>` — for hover-to-isolate in sequence phase

## DependencyArrows Component

- SVG overlay (position absolute, pointer-events none) covering scope grid
- Reads scope box positions via getBoundingClientRect on ResizeObserver
- Bezier paths: `M fromX,fromY C cx1,cy1 cx2,cy2 toX,toY`
  - cx1 = fromX + 0.3 * dx, cy1 = fromY
  - cx2 = fromX + 0.7 * dx, cy2 = toY
- Each source scope gets unique Catppuccin accent color (same SCOPE_ACCENT_KEYS array)
- Default: dashed (stroke-dasharray 6,4), 0.65 opacity, 2px stroke
- Hover-to-isolate: connected arrows go solid+bright (1.0 opacity, 2.5px, no dash), others fade to 0.15
- Staggered draw-in animation on entering sequence phase (0.5s per arrow, 0.1s stagger)
- Delete button (x) at arrow midpoint, visible on hover (pointer-events auto)

## Arrow Drawing UX

- Arrow button in ScopeBox header, visible in all phases
- Click arrow button -> enters drawing mode (source scope highlighted blue)
- Click target scope -> creates dependency, exits drawing mode
- Click same scope or Escape -> cancels drawing mode

## Add Scope

- "+ Add scope" button after last scope box in grid
- Styled as dashed outline box matching grid cell size
- Calls addScope() in useBoard
