# Phase-Aware Layout Redesign — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers-extended-cc:executing-plans to implement this plan task-by-task.

**Goal:** Add a 5-phase layout system (Dump → Group → Name → Flag → Sequence) that adapts the board's visual hierarchy per phase while keeping all existing functionality intact.

**Architecture:** CSS-first approach using `data-phase` attribute on the board container. A new `usePhase` composable manages Yjs-synced phase state with URL query param sync. Components stay phase-agnostic — layout shifts are pure CSS. Only ScopeBox needs minimal phase awareness for progressive disclosure.

**Tech Stack:** Vue 3 + TypeScript, Yjs Y.Map for phase sync, CSS grid + transitions, SVG for arrows.

**Design doc:** `docs/plans/2026-03-10-phase-aware-redesign.md`
**Visual spec:** `ui-refactor/redisgn.md` + screenshots in `ui-refactor/`

---

## Task 1: usePhase composable

**Files:**
- Create: `src/composables/usePhase.ts`
- Modify: `src/types.ts` (add Phase type)

**Step 1: Add Phase type to types.ts**

Add at the bottom of `src/types.ts`:

```ts
export type Phase = 'dump' | 'group' | 'name' | 'flag' | 'sequence'

export const PHASES: Phase[] = ['dump', 'group', 'name', 'flag', 'sequence']

export const PHASE_META: Record<Phase, { icon: string; label: string; description: string }> = {
  dump: { icon: '↓', label: 'Dump', description: 'Get everything out of your head' },
  group: { icon: '◫', label: 'Group', description: 'Drag tasks into unnamed boxes' },
  name: { icon: 'Aa', label: 'Name', description: 'Name the scopes you created' },
  flag: { icon: '⚑', label: 'Flag', description: 'Which scopes have unknowns?' },
  sequence: { icon: '→', label: 'Sequence', description: 'Draw arrows, pick a starting point' },
}
```

**Step 2: Create usePhase composable**

Create `src/composables/usePhase.ts`:

```ts
import { ref, watch, onUnmounted } from 'vue'
import type * as Y from 'yjs'
import type { Phase } from '@/types'
import { PHASES } from '@/types'

function isValidPhase(value: unknown): value is Phase {
  return typeof value === 'string' && PHASES.includes(value as Phase)
}

function getPhaseFromUrl(): Phase | null {
  const params = new URLSearchParams(window.location.search)
  const p = params.get('phase')
  return isValidPhase(p) ? p : null
}

function setPhaseInUrl(phase: Phase) {
  const url = new URL(window.location.href)
  url.searchParams.set('phase', phase)
  window.history.replaceState(null, '', url.toString())
}

export function usePhase(getYDoc: () => Y.Doc | null) {
  const phase = ref<Phase>(getPhaseFromUrl() || 'dump')

  let yMeta: Y.Map<string> | null = null

  function syncFromYjs() {
    if (!yMeta) return
    const val = yMeta.get('phase')
    if (isValidPhase(val) && val !== phase.value) {
      phase.value = val
      setPhaseInUrl(val)
    }
  }

  function init() {
    const ydoc = getYDoc()
    if (!ydoc) return

    yMeta = ydoc.getMap('meta')

    // If Yjs already has a phase, use it (another peer set it)
    const existing = yMeta.get('phase')
    if (isValidPhase(existing)) {
      phase.value = existing
      setPhaseInUrl(existing)
    } else {
      // Set initial phase in Yjs from URL or default
      yMeta.set('phase', phase.value)
    }

    yMeta.observe(syncFromYjs)
  }

  function setPhase(newPhase: Phase) {
    phase.value = newPhase
    setPhaseInUrl(newPhase)
    if (yMeta) {
      yMeta.set('phase', newPhase)
    }
  }

  // Watch for external changes (e.g., browser back/forward)
  function onPopState() {
    const p = getPhaseFromUrl()
    if (p && p !== phase.value) {
      setPhase(p)
    }
  }
  window.addEventListener('popstate', onPopState)
  onUnmounted(() => window.removeEventListener('popstate', onPopState))

  return { phase, setPhase, init }
}
```

**Step 3: Run lint**

```bash
npm run lint
```

**Step 4: Commit**

```bash
git add src/types.ts src/composables/usePhase.ts
git commit -m "feat: add usePhase composable with Yjs sync and URL query param"
```

---

## Task 2: PhaseStepper component

**Files:**
- Create: `src/components/PhaseStepper.vue`

**Step 1: Create PhaseStepper.vue**

```vue
<script setup lang="ts">
import type { Phase } from '@/types'
import { PHASES, PHASE_META } from '@/types'

defineProps<{
  currentPhase: Phase
}>()

const emit = defineEmits<{
  'set-phase': [phase: Phase]
}>()

function phaseState(phase: Phase, current: Phase): 'active' | 'completed' | 'future' {
  const ci = PHASES.indexOf(current)
  const pi = PHASES.indexOf(phase)
  if (pi === ci) return 'active'
  if (pi < ci) return 'completed'
  return 'future'
}

function connectorDone(index: number, current: Phase): boolean {
  return PHASES.indexOf(current) > index
}
</script>

<template>
  <nav class="phase-stepper">
    <template v-for="(p, i) in PHASES" :key="p">
      <button
        class="phase-btn"
        :class="phaseState(p, currentPhase)"
        @click="emit('set-phase', p)"
        :title="PHASE_META[p].description"
      >
        <span class="phase-icon">{{ phaseState(p, currentPhase) === 'completed' ? '✓' : PHASE_META[p].icon }}</span>
        <span class="phase-label">{{ PHASE_META[p].label }}</span>
      </button>
      <span
        v-if="i < PHASES.length - 1"
        class="phase-connector"
        :class="{ done: connectorDone(i, currentPhase) }"
      />
    </template>
  </nav>
</template>

<style scoped>
.phase-stepper {
  display: flex;
  align-items: center;
  gap: 0;
}
.phase-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 20px;
  border: 1.5px solid var(--border);
  background: transparent;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--text-placeholder);
  opacity: 0.5;
  white-space: nowrap;
}
.phase-btn.active {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: var(--accent);
  font-weight: 700;
  opacity: 1;
}
.phase-btn.completed {
  border-color: var(--green);
  color: var(--green);
  opacity: 1;
}
.phase-btn.future {
  border-color: var(--border);
  color: var(--text-placeholder);
  opacity: 0.5;
}
.phase-btn:hover {
  opacity: 1;
}
.phase-icon {
  font-size: 13px;
}
.phase-label {
  font-size: 12px;
}
.phase-connector {
  display: block;
  width: 24px;
  height: 1.5px;
  background: var(--border);
  margin: 0 2px;
  flex-shrink: 0;
}
.phase-connector.done {
  background: var(--green);
}
</style>
```

**Step 2: Commit**

```bash
git add src/components/PhaseStepper.vue
git commit -m "feat: add PhaseStepper component with active/completed/future states"
```

---

## Task 3: PhaseBar component

**Files:**
- Create: `src/components/PhaseBar.vue`

**Step 1: Create PhaseBar.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue'
import type { Phase } from '@/types'
import { PHASE_META } from '@/types'

const props = defineProps<{
  currentPhase: Phase
  dumpTaskCount: number
}>()

const hint = computed(() => {
  switch (props.currentPhase) {
    case 'dump':
      return props.dumpTaskCount > 0 ? `${props.dumpTaskCount} tasks dumped` : ''
    case 'flag':
      return 'Click ⚑ on scopes with unknowns'
    case 'sequence':
      return 'Hover a scope to trace its connections'
    default:
      return ''
  }
})

const hintClass = computed(() => {
  if (props.currentPhase === 'flag') return 'hint-danger'
  return 'hint-muted'
})
</script>

<template>
  <div class="phase-bar">
    <span class="phase-bar-label">{{ PHASE_META[currentPhase].label }}</span>
    <span class="phase-bar-sep"> — </span>
    <span class="phase-bar-desc">{{ PHASE_META[currentPhase].description }}</span>
    <span v-if="hint" class="phase-bar-hint" :class="hintClass">{{ hint }}</span>
  </div>
</template>

<style scoped>
.phase-bar {
  padding: 8px 20px;
  background: var(--accent-bg);
  border-bottom: 1px solid var(--border-light);
  display: flex;
  align-items: center;
  font-size: 12px;
  flex-shrink: 0;
}
.phase-bar-label {
  font-weight: 700;
  color: var(--accent);
  font-size: 13px;
}
.phase-bar-sep {
  color: var(--text-muted);
  margin: 0 2px;
}
.phase-bar-desc {
  color: var(--text-muted);
}
.phase-bar-hint {
  margin-left: auto;
  font-size: 11px;
}
.hint-muted {
  color: var(--text-placeholder);
}
.hint-danger {
  color: var(--danger);
}
</style>
```

**Step 2: Commit**

```bash
git add src/components/PhaseBar.vue
git commit -m "feat: add PhaseBar description bar with contextual hints"
```

---

## Task 4: App.vue integration + phase CSS

**Files:**
- Modify: `src/App.vue`
- Modify: `src/composables/useBoard.ts` (expose getYDoc for usePhase init)

**Step 1: Wire usePhase into App.vue**

In `<script setup>`, add:

```ts
import { usePhase } from '@/composables/usePhase'
import PhaseStepper from '@/components/PhaseStepper.vue'
import PhaseBar from '@/components/PhaseBar.vue'
import type { Phase } from '@/types'
```

After the `useBoard()` call, add:

```ts
const { phase, setPhase, init: initPhase } = usePhase(getYDoc)

// Initialize phase after board is ready (Yjs doc exists)
watch(() => getYDoc(), (doc) => {
  if (doc) initPhase()
}, { immediate: true })

const hoveredScopeId = ref<string | null>(null)
```

**Step 2: Update template**

Replace the topbar to include PhaseStepper between title and right buttons. Add PhaseBar below topbar. Add `data-phase` to board container. Add scope hover tracking.

Key template changes:

```html
<header class="topbar">
  <h1>Kickoff</h1>
  <PhaseStepper :current-phase="phase" @set-phase="setPhase" />
  <div class="topbar-right">
    <!-- existing buttons -->
  </div>
</header>
<PhaseBar :current-phase="phase" :dump-task-count="dumpTasks.length" />
<div class="board" :data-phase="phase" :class="{ 'drawer-open': selectedTask }">
  <!-- existing content, but scope boxes get @mouseenter/@mouseleave -->
</div>
```

**Step 3: Add phase-aware CSS**

Replace the `.board` grid-template-columns and add phase-aware rules:

```css
.board {
  flex: 1;
  display: grid;
  gap: 16px;
  padding: 16px;
  overflow: hidden;
  transition: padding-right 0.2s ease;
}

/* Dump phase: wide dump column, scope targets area */
[data-phase="dump"] .dump-column {
  width: 45%;
  min-width: 360px;
  max-width: 600px;
}
.board[data-phase="dump"] {
  grid-template-columns: minmax(360px, 45%) 1fr;
}

/* Non-dump phases: narrow sidebar */
.board[data-phase="group"],
.board[data-phase="name"],
.board[data-phase="flag"],
.board[data-phase="sequence"] {
  grid-template-columns: 180px 1fr;
}

/* Dump column transition */
.dump-column {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Scope grid: 3 columns responsive */
.scopes-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  align-content: start;
}
@media (max-width: 900px) {
  .scopes-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* Hide scope grid in dump phase, show scope targets instead */
.board[data-phase="dump"] .scopes-grid {
  display: none;
}
.board[data-phase="dump"] .scope-targets {
  display: flex;
}
.scope-targets {
  display: none;
}
```

**Step 4: Run lint + existing tests**

```bash
npm run lint && npm run test
```

**Step 5: Commit**

```bash
git add src/App.vue src/composables/useBoard.ts
git commit -m "feat: integrate phase system into App.vue with CSS-driven layout"
```

---

## Task 5: DumpColumn phase-aware updates

**Files:**
- Modify: `src/components/DumpColumn.vue`
- Create: `src/components/ScopeTargets.vue`

**Step 1: Create ScopeTargets.vue**

Small component showing 10 numbered dashed squares during dump phase:

```vue
<script setup lang="ts">
</script>

<template>
  <div class="scope-targets">
    <div class="scope-targets-label">SCOPE TARGETS — YOU'LL USE THESE NEXT</div>
    <div class="scope-targets-grid">
      <div v-for="n in 10" :key="n" class="scope-target-box">
        {{ n }}
      </div>
    </div>
    <div class="scope-targets-hint">
      Finish dumping first. Then drag tasks into these boxes to group them.
    </div>
  </div>
</template>

<style scoped>
.scope-targets {
  flex-direction: column;
  align-items: flex-start;
  padding: 16px;
}
.scope-targets-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--text-placeholder);
  margin-bottom: 12px;
}
.scope-targets-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.scope-target-box {
  width: 56px;
  height: 56px;
  border: 1.5px dashed var(--border);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  color: var(--border-input);
  opacity: 0.5;
}
.scope-targets-hint {
  font-size: 11px;
  font-style: italic;
  color: var(--text-placeholder);
  margin-top: 16px;
}
</style>
```

**Step 2: Add coaching text to DumpColumn**

In `DumpColumn.vue`, add after the input row but before `dump-tasks`:

```html
<div v-if="tasks.length === 0" class="dump-coaching">
  <span class="dump-coaching-icon">↓</span>
  <p>Don't organize yet. Just get everything out of your head.</p>
</div>
```

With CSS:

```css
.dump-coaching {
  text-align: center;
  padding: 20px 16px;
  color: var(--text-placeholder);
}
.dump-coaching-icon {
  font-size: 28px;
  opacity: 0.4;
  display: block;
  margin-bottom: 8px;
}
.dump-coaching p {
  font-size: 12px;
  line-height: 1.6;
}
```

**Step 3: Commit**

```bash
git add src/components/ScopeTargets.vue src/components/DumpColumn.vue
git commit -m "feat: add ScopeTargets preview and dump coaching text"
```

---

## Task 6: ScopeBox progressive disclosure

**Files:**
- Modify: `src/components/ScopeBox.vue`
- Modify: `src/App.vue` (pass scopeIndex, hoveredScopeId, phase)

**Step 1: Add scopeIndex and phase props to ScopeBox**

Add to props:

```ts
const props = defineProps<{
  scope: Scope
  tasks: Task[]
  allTasks: Task[]
  isArrowSource: boolean
  scopeIndex: number
  phase: Phase
  isHovered: boolean
}>()
```

**Step 2: Implement progressive disclosure in template**

Key changes to ScopeBox template:

- **Scope number**: Always show `scopeIndex + 1` in header
- **Name field**: Only visible when `phase !== 'group'`. In `name` phase, unnamed scopes show "Name this scope..." in blue italic
- **Flag icon**: Only visible when `phase === 'flag' || phase === 'sequence'`
- **Arrow button**: Only visible when `phase === 'sequence'`
- **Color dot**: Only visible when `phase === 'sequence'` and scope has outgoing arrows
- **Chip mode**: When `tasks.length === 0` and `phase !== 'dump' && phase !== 'group'`, render as a small chip instead of full box

**Step 3: Add scope accent color CSS vars**

In the scope box, bind a CSS var for the scope's accent color:

```ts
const SCOPE_ACCENT_KEYS = ['blue','red','peach','mauve','teal','pink','yellow','flamingo','sapphire','green']

const accentKey = computed(() => SCOPE_ACCENT_KEYS[props.scopeIndex] || 'blue')
const accentVar = computed(() => `var(--${accentKey.value})`)
```

Use `accentVar` for the color dot and border tint during sequence phase.

**Step 4: Add chip mode styling**

```css
.scope-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border: 1px solid var(--border-light);
  border-radius: 12px;
  font-size: 11px;
  color: var(--text-placeholder);
  background: var(--bg-primary);
}
```

**Step 5: Update App.vue** to pass `scopeIndex`, `phase`, hover state to each ScopeBox.

**Step 6: Commit**

```bash
git add src/components/ScopeBox.vue src/App.vue
git commit -m "feat: add progressive disclosure to ScopeBox per phase"
```

---

## Task 7: DependencyArrows rewrite

**Files:**
- Modify: `src/components/DependencyArrows.vue`

**Step 1: Add scope color mapping and Bézier paths**

Replace the straight `<line>` elements with `<path>` elements using cubic Bézier curves:

```ts
const SCOPE_ACCENT_KEYS = ['blue','red','peach','mauve','teal','pink','yellow','flamingo','sapphire','green']

// In the line calculation, replace x1/y1/x2/y2 with a path:
function bezierPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1
  const cx1 = x1 + dx * 0.3
  const cy1 = y1
  const cx2 = x1 + dx * 0.7
  const cy2 = y2
  return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`
}
```

**Step 2: Add per-source SVG markers**

Generate a `<marker>` for each active source scope with the scope's accent color:

```html
<defs>
  <marker
    v-for="(color, idx) in SCOPE_ACCENT_KEYS"
    :key="idx"
    :id="`arrow-${idx}`"
    markerWidth="8"
    markerHeight="6"
    refX="7"
    refY="3"
    orient="auto"
  >
    <polygon points="0 0, 8 3, 0 6" :fill="`var(--${color})`" />
  </marker>
</defs>
```

**Step 3: Add hover-to-isolate**

New props: `hoveredScopeId: string | null`, `scopes: Scope[]`

For each arrow, compute:
- `isConnected`: arrow.fromScopeId === hoveredScopeId || arrow.toScopeId === hoveredScopeId
- If hoveredScopeId is null: default state (dashed, 0.65 opacity)
- If connected: solid, opacity 1.0, stroke-width 2.5
- If not connected: opacity 0.15

**Step 4: Add staggered draw-in animation**

Track when entering sequence phase. On entry, arrows animate in with staggered delays:

```css
@keyframes drawLine {
  from { stroke-dashoffset: 200; }
  to { stroke-dashoffset: 0; }
}
```

Each arrow gets `animation-delay: ${index * 0.1}s`.

**Step 5: Default arrow styling**

```css
stroke-dasharray: 6,4
opacity: 0.65
stroke-width: 2
transition: opacity 0.2s, stroke-width 0.2s
```

**Step 6: Commit**

```bash
git add src/components/DependencyArrows.vue
git commit -m "feat: rewrite arrows with Bézier curves, per-source colors, hover-to-isolate"
```

---

## Task 8: Animations + polish

**Files:**
- Modify: `src/components/DumpColumn.vue` (task slide-in)
- Modify: `src/components/ScopeBox.vue` (name highlight)
- Modify: `src/components/DetailDrawer.vue` (slide-in)
- Modify: `src/App.vue` (transition cleanup)

**Step 1: Task slide-in animation in DumpColumn**

Add to DumpColumn CSS:

```css
@keyframes slideIn {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}
```

Wrap dump tasks in a `<TransitionGroup>` with `slideIn` animation, or apply the animation class to newly added tasks.

**Step 2: Scope name highlight in ScopeBox**

When a scope name transitions from empty to non-empty, flash the name:

```css
@keyframes fadeHighlight {
  0% { background: var(--accent-bg); }
  100% { background: transparent; }
}
.scope-name-highlight {
  animation: fadeHighlight 0.5s ease;
}
```

**Step 3: Detail drawer slide-in**

In DetailDrawer, add enter animation:

```css
@keyframes slideInRight {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}
```

**Step 4: Verify all transitions work**

Manual check: click through all 5 phases and verify dump column width transitions smoothly.

**Step 5: Commit**

```bash
git add -A
git commit -m "feat: add slide-in, highlight, and drawer animations"
```

---

## Task 9: Test + lint + build verification

**Files:**
- Modify: `src/__tests__/useBoard.test.ts` (if needed)

**Step 1: Run existing tests**

```bash
npm run test
```

Fix any breakages from the refactor (likely ScopeBox prop changes in test mocks).

**Step 2: Run lint**

```bash
npm run lint
```

Fix any lint errors.

**Step 3: Run build**

```bash
npm run build
```

Verify clean build with no TypeScript errors.

**Step 4: Manual verification checklist**

- [ ] Phase stepper renders 5 phases with correct icons
- [ ] Clicking a phase changes layout
- [ ] Dump phase: wide column, scope targets visible, coaching text on empty
- [ ] Group phase: narrow dump, 3-col grid, all 10 boxes visible, no name fields
- [ ] Name phase: name prompts on unnamed scopes, highlight on naming
- [ ] Flag phase: flag icons on scopes, red glow on flagged
- [ ] Sequence phase: color dots, colored arrows, hover-to-isolate works
- [ ] URL updates with ?phase= on phase change
- [ ] Two tabs sync phase via Yjs
- [ ] Demo button still works
- [ ] Detail drawer opens in all phases
- [ ] Existing drag-and-drop works
- [ ] Light and dark themes render correctly

**Step 5: Final commit**

```bash
git add -A
git commit -m "fix: resolve test/lint/build issues from phase redesign"
```
