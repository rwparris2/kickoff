# Export tasks to Markdown — Design

## Goal

Let a team export the current board to a Markdown document covering everything:
scopes with their tasks, rich per-task detail, risk flags, dependencies, and the
unsorted dump. The export is available as both a downloaded `.md` file and a
clipboard copy.

## Architecture

Two pieces, deliberately separated so the formatting logic is pure and testable.

### 1. `src/lib/exportMarkdown.ts` — pure formatter

```ts
export function exportToMarkdown(
  tasks: Task[],
  scopes: Scope[],
  getDetail: (taskId: string) => string,
): string
```

- No Vue and no Yjs imports — depends only on the `Task`/`Scope` types and the
  injected `getDetail` callback. This keeps it trivially unit-testable.
- `getDetail(taskId)` returns the task's rich detail markdown (empty string when
  there is none). The caller wires this to Yjs.

### 2. Export controls in `src/App.vue`

- Two adjacent buttons in the topbar, next to **Demo** / **Share**:
  - **Export ⬇** — builds the markdown and triggers a download of
    `kickoff-<roomId>.md` via a Blob + temporary `<a download>` element.
  - **Copy MD** — builds the markdown and writes it to the clipboard via
    `navigator.clipboard.writeText`, showing a transient "Copied!" confirmation
    (mirrors the existing Share button pattern).
- A small helper in `App.vue` supplies `getDetail`:
  `(taskId) => getYDoc()?.getText('task-detail-' + taskId).toString() ?? ''`.

## Markdown format

```markdown
# Kickoff

## 1. Frame & Chassis
*Blocked by: (none — first scope)*

- [ ] Design frame geometry in CAD
  > ## Frame Geometry Design
  >
  > Create the main frame blueprint using CAD software.
- [ ] Source steel tubing (4130 chromoly)

## 2. Engine Build ⚑ *(risky)*
*Blocked by: Frame & Chassis*

- [ ] Disassemble and inspect donor engine

## Unsorted
- [ ] Research vintage headlight options
```

### Rules

- **Title:** single `# Kickoff` at the top.
- **Scopes:** `##` headings, numbered in current board order (the sequence
  order). An unnamed scope is titled `Untitled scope`.
- **Risk:** risky scopes append ` ⚑ *(risky)*` to the heading.
- **Dependencies:** an italic line `*Blocked by: <names>*` under the heading,
  resolving each `blockedBy` scope id to its scope name (unnamed → `Untitled
  scope`). Omitted entirely when `blockedBy` is empty.
- **Tasks:** GitHub task-list items `- [ ] <text>`, in array order.
- **Task details:** when `getDetail` returns non-empty, render it as a
  blockquote indented under the task — each line prefixed with `  > `. This
  prevents the detail's own `##`/`###` headings from colliding with the
  document's scope headings, and visually attaches the note to its task.
- **Unsorted:** dump tasks (`scopeId === null`) go in a final `## Unsorted`
  section, omitted when there are none.
- **Empty scopes skipped:** a scope with no name *and* no tasks is omitted, so
  the 10 blank starter boxes don't pad the export. Scope numbering reflects only
  the rendered scopes.

## Testing

Vitest unit tests on `exportToMarkdown` (`src/__tests__/exportMarkdown.test.ts`):

- Scopes render in order with numbered `##` headings.
- Risky scope gets the `⚑ *(risky)*` marker.
- `blockedBy` ids resolve to scope names; line omitted when empty.
- Tasks render as `- [ ]` checklist items in order.
- Task detail renders as an indented blockquote; no blockquote when detail empty.
- Unsorted section appears for dump tasks and is omitted when none.
- Empty (no name, no tasks) scopes are skipped and numbering stays contiguous.

## Out of scope

- No import (markdown → board).
- No per-scope or partial export; the whole board is exported.
- No configuration UI for what to include — the export always includes everything.
