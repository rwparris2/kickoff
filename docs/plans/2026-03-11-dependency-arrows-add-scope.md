# Dependency Arrows & Add Scope Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers-extended-cc:executing-plans to implement this plan task-by-task.

**Goal:** Add dependency arrow drawing between scopes and an "Add scope" button to the Kickoff board.

**Architecture:** Dependency arrows are stored in a Yjs Y.Array (like tasks/scopes), rendered as an SVG overlay using Bezier curves. Arrow drawing uses click-to-draw: click arrow button on source scope, then click target scope. Each scope gets a Catppuccin accent color for its outgoing arrows. Add-scope appends a new scope to the Yjs array.

**Tech Stack:** Vue 3 Composition API, Yjs, TypeScript, CSS

---

### Task 1: Add Dependency type and useBoard CRUD

**Files:**
- Modify: `src/types.ts`
- Modify: `src/composables/useBoard.ts`
- Modify: `src/__tests__/useBoard.test.ts`

**Step 1: Add Dependency type to types.ts**

```typescript
// Add after Board interface
export interface Dependency {
  id: string
  fromScopeId: string
  toScopeId: string
}
```

**Step 2: Add dependencies Y.Array, addDependency, removeDependency, addScope to useBoard.ts**

Add to state:
```typescript
const dependencies = ref<Dependency[]>([])
let yDeps: Y.Array<any> | null = null
```

In `syncFromYjs`, add:
```typescript
dependencies.value = yDeps!.toArray()
```

In `init`, add after yScopes setup:
```typescript
yDeps = ydoc.getArray('dependencies')
yDeps.observe(syncFromYjs)
```

In `cleanup`, add:
```typescript
yDeps = null
```

Add functions:
```typescript
function addDependency(fromScopeId: string, toScopeId: string) {
  if (!yDeps || !ydoc) return
  if (fromScopeId === toScopeId) return
  // Prevent duplicates
  const existing = yDeps.toArray()
  if (existing.some(d => d.fromScopeId === fromScopeId && d.toScopeId === toScopeId)) return
  const dep: Dependency = { id: uid(), fromScopeId, toScopeId }
  yDeps.push([dep])
}

function removeDependency(depId: string) {
  if (!yDeps || !ydoc) return
  ydoc.transact(() => {
    for (let i = 0; i < yDeps!.length; i++) {
      if (yDeps!.get(i).id === depId) {
        yDeps!.delete(i, 1)
        break
      }
    }
  })
}

function addScope() {
  if (!yScopes || !ydoc) return
  yScopes.push([{ id: uid(), name: '', risky: false }])
}
```

Also update `deleteScope` to cascade-delete dependencies referencing that scope:
```typescript
// Inside deleteScope transact, after removing the scope:
if (yDeps) {
  for (let i = yDeps.length - 1; i >= 0; i--) {
    const d = yDeps.get(i)
    if (d.fromScopeId === scopeId || d.toScopeId === scopeId) {
      yDeps.delete(i, 1)
    }
  }
}
```

Return `dependencies`, `addDependency`, `removeDependency`, `addScope` from composable.

**Step 3: Write tests for new functions**

Add to `src/__tests__/useBoard.test.ts`:

```typescript
it('adds a dependency between scopes', async () => {
  const roomId = ref('dep-add-room')
  const board = useBoard(roomId)
  await nextTick(); await nextTick()

  const s0 = board.scopes.value[0].id
  const s1 = board.scopes.value[1].id
  board.addDependency(s0, s1)
  await nextTick()
  expect(board.dependencies.value).toHaveLength(1)
  expect(board.dependencies.value[0].fromScopeId).toBe(s0)
  expect(board.dependencies.value[0].toScopeId).toBe(s1)
})

it('prevents duplicate dependencies', async () => {
  const roomId = ref('dep-dup-room')
  const board = useBoard(roomId)
  await nextTick(); await nextTick()

  const s0 = board.scopes.value[0].id
  const s1 = board.scopes.value[1].id
  board.addDependency(s0, s1)
  board.addDependency(s0, s1)
  await nextTick()
  expect(board.dependencies.value).toHaveLength(1)
})

it('prevents self-referencing dependencies', async () => {
  const roomId = ref('dep-self-room')
  const board = useBoard(roomId)
  await nextTick(); await nextTick()

  const s0 = board.scopes.value[0].id
  board.addDependency(s0, s0)
  await nextTick()
  expect(board.dependencies.value).toHaveLength(0)
})

it('removes a dependency', async () => {
  const roomId = ref('dep-del-room')
  const board = useBoard(roomId)
  await nextTick(); await nextTick()

  const s0 = board.scopes.value[0].id
  const s1 = board.scopes.value[1].id
  board.addDependency(s0, s1)
  await nextTick()
  const depId = board.dependencies.value[0].id
  board.removeDependency(depId)
  await nextTick()
  expect(board.dependencies.value).toHaveLength(0)
})

it('deleting a scope removes its dependencies', async () => {
  const roomId = ref('dep-cascade-room')
  const board = useBoard(roomId)
  await nextTick(); await nextTick()

  const s0 = board.scopes.value[0].id
  const s1 = board.scopes.value[1].id
  const s2 = board.scopes.value[2].id
  board.addDependency(s0, s1)
  board.addDependency(s2, s0)
  await nextTick()
  expect(board.dependencies.value).toHaveLength(2)

  board.deleteScope(s0)
  await nextTick()
  expect(board.dependencies.value).toHaveLength(0)
})

it('adds a new scope beyond initial 10', async () => {
  const roomId = ref('add-scope-room')
  const board = useBoard(roomId)
  await nextTick(); await nextTick()
  expect(board.scopes.value).toHaveLength(10)

  board.addScope()
  await nextTick()
  expect(board.scopes.value).toHaveLength(11)
  expect(board.scopes.value[10].name).toBe('')
  expect(board.scopes.value[10].risky).toBe(false)
})
```

**Step 4: Run tests**

Run: `npx vitest run src/__tests__/useBoard.test.ts`
Expected: All tests pass

**Step 5: Commit**

```bash
git add src/types.ts src/composables/useBoard.ts src/__tests__/useBoard.test.ts
git commit -m "feat: add dependency CRUD and addScope to useBoard"
```

---

### Task 2: Create DependencyArrows component

**Files:**
- Create: `src/components/DependencyArrows.vue`

**Step 1: Create the component**

Props:
- `dependencies: Dependency[]` — all dependencies
- `scopes: Scope[]` — all scopes (for index-to-color mapping)
- `hoveredScopeId: string | null` — for hover-to-isolate
- `phase: Phase` — for staggered animation trigger

The component:
- Uses a `ref<HTMLElement>` for the scopes container (passed as prop `scopesContainerRef`)
- On mount + ResizeObserver, reads `[data-scope-id]` elements' bounding rects
- Computes SVG path data for each dependency arrow
- Renders SVG overlay with Bezier curves
- Shows delete button (x) at midpoint on hover
- Staggered draw-in animation when entering sequence phase

Key implementation details:
- SVG is `position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;`
- Each arrow path has an invisible wider "hit area" path (stroke-width 20, opacity 0) with `pointer-events: stroke` for hover detection
- Delete button is an SVG `<foreignObject>` at the midpoint with `pointer-events: auto`
- Colors from `SCOPE_ACCENT_KEYS` array indexed by source scope position
- Marker definitions per source scope color for arrowheads

**Step 2: Commit**

```bash
git add src/components/DependencyArrows.vue
git commit -m "feat: add DependencyArrows SVG overlay component"
```

---

### Task 3: Add arrow button to ScopeBox

**Files:**
- Modify: `src/components/ScopeBox.vue`

**Step 1: Add arrow drawing props and emits**

Add props:
```typescript
arrowDrawingFrom: string | null  // scope ID currently in drawing mode
```

Add emits:
```typescript
startArrow: [scopeId: string]
completeArrow: [targetScopeId: string]
```

**Step 2: Add arrow button to scope header actions**

Add before the risk button:
```html
<button
  class="arrow-btn"
  :class="{ active: arrowDrawingFrom === scope.id }"
  @click.stop="emit('startArrow', scope.id)"
  title="Draw dependency arrow from this scope"
>→</button>
```

**Step 3: Handle click-to-complete when another scope is in drawing mode**

Add click handler on the scope-box root element:
```html
@click="arrowDrawingFrom && arrowDrawingFrom !== scope.id ? emit('completeArrow', scope.id) : undefined"
```

Add visual feedback when scope is a valid target (arrowDrawingFrom is set and not this scope):
```html
:class="{ 'risky': scope.risky, 'arrow-target': arrowDrawingFrom && arrowDrawingFrom !== scope.id, 'arrow-source': arrowDrawingFrom === scope.id }"
```

**Step 4: Add styles**

```css
.arrow-btn.active {
  color: var(--accent) !important;
  background: var(--accent-bg);
}
.scope-box.arrow-target {
  border-color: var(--accent);
  cursor: crosshair;
}
.scope-box.arrow-source {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-bg);
}
```

**Step 5: Commit**

```bash
git add src/components/ScopeBox.vue
git commit -m "feat: add arrow drawing button and target states to ScopeBox"
```

---

### Task 4: Wire everything in App.vue

**Files:**
- Modify: `src/App.vue`

**Step 1: Import and destructure new functions**

Add to useBoard destructure: `dependencies`, `addDependency`, `removeDependency`, `addScope`

Import DependencyArrows component.

**Step 2: Add local state for arrow drawing**

```typescript
const arrowSource = ref<string | null>(null)
const hoveredScopeId = ref<string | null>(null)
const scopesAreaRef = ref<HTMLElement | null>(null)
```

**Step 3: Add arrow drawing handlers**

```typescript
function onStartArrow(scopeId: string) {
  arrowSource.value = arrowSource.value === scopeId ? null : scopeId
}

function onCompleteArrow(targetScopeId: string) {
  if (arrowSource.value && arrowSource.value !== targetScopeId) {
    addDependency(arrowSource.value, targetScopeId)
  }
  arrowSource.value = null
}

function onRemoveDependency(depId: string) {
  removeDependency(depId)
}
```

Add Escape key handler to cancel drawing mode:
```typescript
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') arrowSource.value = null
}
```

Use `onMounted`/`onUnmounted` to add/remove the keydown listener on `document`.

**Step 4: Update template**

Add `ref="scopesAreaRef"` to the `.scopes-area` div.

Pass new props/events to ScopeBox:
```html
:arrow-drawing-from="arrowSource"
@start-arrow="onStartArrow"
@complete-arrow="onCompleteArrow"
@mouseenter="hoveredScopeId = scope.id"
@mouseleave="hoveredScopeId = null"
```

Add DependencyArrows after the scopes-grid div (inside scopes-area):
```html
<DependencyArrows
  :dependencies="dependencies"
  :scopes="scopes"
  :hovered-scope-id="hoveredScopeId"
  :phase="phase"
  :container-ref="scopesAreaRef"
  @remove="onRemoveDependency"
/>
```

Add the "+ Add scope" button after the last ScopeBox in the scopes-grid:
```html
<button class="add-scope-btn" @click="addScope">+ Add scope</button>
```

**Step 5: Add styles for add-scope button**

```css
.add-scope-btn {
  min-height: 120px;
  border: 2px dashed var(--border);
  border-radius: 6px;
  background: none;
  color: var(--text-placeholder);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.add-scope-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}
```

**Step 6: Commit**

```bash
git add src/App.vue
git commit -m "feat: wire dependency arrows and add-scope button into App"
```

---

### Task 5: Add demo dependencies to seedDemo

**Files:**
- Modify: `src/composables/useBoard.ts`

**Step 1: Add dependency seeding at the end of seedDemo**

After the dump tasks, add:
```typescript
// === Dependencies (sequencing) ===
if (yDeps) {
  yDeps.delete(0, yDeps.length)
  const dep = (from: number, to: number) => {
    yDeps!.push([{ id: uid(), fromScopeId: scopeIds[from], toScopeId: scopeIds[to] }])
  }
  dep(0, 1) // Frame -> Engine
  dep(0, 4) // Frame -> Suspension
  dep(1, 2) // Engine -> Fuel
  dep(1, 6) // Engine -> Drivetrain
  dep(3, 8) // Electrical -> Final Assembly
  dep(5, 8) // Brakes -> Final Assembly
  dep(7, 8) // Body -> Final Assembly
  dep(8, 9) // Final Assembly -> Testing
}
```

**Step 2: Run tests to verify nothing broke**

Run: `npx vitest run src/__tests__/useBoard.test.ts`
Expected: All tests pass

**Step 3: Commit**

```bash
git add src/composables/useBoard.ts
git commit -m "feat: add demo dependencies to seedDemo"
```

---

### Task 6: Build verification

**Step 1: Run full test suite**

Run: `npm run test`
Expected: All tests pass

**Step 2: Run build**

Run: `npm run build`
Expected: Build succeeds with no TypeScript errors

**Step 3: Manual smoke test**

Run: `npm run dev`
Verify:
- Phase stepper works, layout changes on phase switch
- Click Demo to load data with arrows visible
- Click arrow button (→) on a scope, then click another scope — arrow appears
- Hover over an arrow — delete (×) button appears at midpoint, clicking removes it
- Hover a scope in sequence phase — connected arrows brighten, others fade
- Click "+ Add scope" — new scope appears at end of grid
- Build passes: `npm run build`

**Step 4: Final commit**

```bash
git add -A
git commit -m "feat: dependency arrows and add-scope complete"
```
