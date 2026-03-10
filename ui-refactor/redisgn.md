# Kickoff Tool — UX Redesign Requirements

See `./redesign-artifact.jsx` for a rough example implementation. No need to copy anything from there, it's just a mockup.

**Project:** Shape Up Kickoff Planning Tool
**Version:** 4.0.0
**Date:** 2026-03-10
**Author:** Generated from UX review session
**References:** [Systemizing Kick-off](https://www.ryansinger.co/systemizing-kick-off/) · [Beyond To-dos](https://www.ryansinger.co/beyond-to-dos/) · [Small Tools for Shaping](https://www.ryansinger.co/small-tools-for-shaping/)

---

## 1. Design Philosophy

The current tool has all the right atoms — dump column, scope boxes, risk flags, dependency arrows, detail drawer — but it presents them as co-equal features on a flat canvas. The result feels like a dashboard rather than a thinking tool.

Ryan Singer's kick-off exercise works because it externalizes a cognitive process with a deliberate sequence: dump everything, group by likeness into unnamed boxes, name the groups, flag unknowns, then draw sequencing arrows. The tool should guide users through this progression without being rigid about it.

The core principle: **make the current phase feel like the main event, and everything else feel like context.** The dump phase should be dominated by the dump column. The grouping phase should be dominated by the scope grid. The sequence phase should be dominated by the arrows. At no point should all features compete equally for attention.

---

## 2. Phase Stepper

### 2.1 Overview

A horizontal stepper in the top bar replaces the current flat toolbar. It represents the five phases of the kick-off exercise and serves as both a progress indicator and a navigation control.

**Phases (in order):**

| # | ID | Label | Icon | Description Text |
|---|-----|-------|------|-----------------|
| 1 | `dump` | Dump | ↓ | "Get everything out of your head" |
| 2 | `group` | Group | ◫ | "Drag tasks into unnamed boxes" |
| 3 | `name` | Name | Aa | "Name the scopes you created" |
| 4 | `flag` | Flag | ⚑ | "Which scopes have unknowns?" |
| 5 | `sequence` | Sequence | → | "Draw arrows, pick a starting point" |

### 2.2 Visual States

Each phase button has three visual states:

**Active (current phase):**
- Border: 1.5px solid `blue` (`#1e66f5` Latte / `#8caaee` Frappé)
- Background: `blue` at 10% opacity (light) or 15% opacity (dark)
- Text color: `blue`
- Font weight: 700
- Icon: the phase's own icon (↓, ◫, Aa, ⚑, →)

**Completed (past phase):**
- Border: 1.5px solid `green` (`#40a02b` Latte / `#a6d189` Frappé)
- Background: transparent
- Text color: `green`
- Font weight: 500
- Icon: ✓ (replaces the phase's icon)

**Future (not yet reached):**
- Border: 1.5px solid `surface1` (`#bcc0cc` Latte / `#51576d` Frappé)
- Background: transparent
- Text color: `overlay0` (`#9ca0b0` Latte / `#737994` Frappé)
- Font weight: 500
- Opacity: 0.5
- Icon: the phase's own icon

### 2.3 Connector Lines

Between each pair of adjacent phase buttons, render a horizontal line segment:

- Width: 24px
- Height: 1.5px
- Color: `green` if the phase to the left is completed, `surface1` otherwise
- Margin: 2px on each side

### 2.4 Button Shape and Spacing

- Each button: `padding: 6px 14px`, `border-radius: 20px` (pill shape)
- Display: flex row, icon + label, gap 6px
- Font: inherit (JetBrains Mono), size 12px
- Transition: `all 0.2s ease`

### 2.5 Navigation Behavior

**Reasoning:** The stepper is not a strict wizard. Users can click any phase at any time to jump forward or backward. This is critical because Singer's tools are a toolbox, not a process — experienced users may want to revisit the dump after naming scopes, or re-flag risks after drawing arrows.

- Clicking any phase button sets it as the active phase
- The board layout, visual emphasis, and available affordances update to match the selected phase (detailed in sections 3–7)
- There is no validation gate — the user is never blocked from advancing or retreating
- Phase state is local UI state (not synced via Yjs) since different collaborators may want to view different phases

### 2.6 Phase Description Bar

Directly below the top bar, render a thin contextual bar:

- Padding: 8px 20px
- Background: `blue` at 4% opacity (light) or 6% opacity (dark)
- Border bottom: 1px solid `surface0`
- Contents: phase label (bold, `blue` color, 13px) + em-dash + description text (`subtext0` color, 12px)
- Right-aligned contextual hints vary by phase (see individual phase sections)

**Reasoning:** This bar serves as gentle coaching. It tells the user what they should be doing right now without being modal or blocking. The description text comes directly from Singer's language about each step of the exercise.

---

## 3. Phase 1 — Dump

### 3.1 Layout: Dump Column Dominates

The dump column expands to occupy approximately 45% of the viewport width.

- Width: `45%`
- Min width: 360px
- Max width: 600px
- Background: `mantle` (`#e6e9ef` Latte / `#292c3c` Frappé)
- Border right: 1.5px solid `surface0`
- Transition: `all 0.4s cubic-bezier(0.4, 0, 0.2, 1)` (smooth ease-out when resizing between phases)

**Reasoning:** In the current design, the dump column is a narrow strip — roughly 12% of the viewport — visually equivalent to a single scope box. This sends the message "the dump is one of eleven equal containers." But in Singer's exercise, the dump phase is where all the cognitive action starts. You should be able to rapid-fire 20-40 tasks before thinking about organizing. Making it 45% of the viewport says "this is THE starting point."

### 3.2 Input Field Emphasis

- Border: 1.5px solid `blue` (active/focused appearance even when not focused, signaling "type here")
- Background: `base`
- Border radius: 8px
- Padding: 10px 12px
- Font size: 13px
- Placeholder text: "Type a task and hit Enter..."
- Blinking cursor indicator: a 2px × 14px block in `blue`, animated with `blink 1s step-end infinite`

**Reasoning:** The blue border on the input field during the dump phase creates a visual anchor that draws the eye. In other phases, this border relaxes to `surface1` so it doesn't compete.

### 3.3 Empty State Coaching

When the dump has zero tasks, show centered coaching text below the input:

- Large down-arrow icon: "↓" at 28px, opacity 0.4
- Text: "Don't organize yet. Just get everything out of your head."
- Font size: 12px, line-height 1.6
- Color: `overlay0`
- Text align: center
- Padding: 20px 16px

**Reasoning:** This text is not decorative — it's methodology coaching. Singer explicitly describes the dump as a box where you "can put anything here without worrying if it's right or not." The coaching text reinforces that there is no structure and no relationships at this stage. It disappears as soon as the first task is created.

### 3.4 Task Entry Animation

Each new task slides in from above with a subtle entrance animation:

```css
@keyframes slideIn {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}
```

- Duration: 0.15s
- Easing: ease-out
- Applied only during the dump phase

**Reasoning:** The animation provides tactile feedback that reinforces the rapid-fire dump cadence. It should feel like tasks are "landing" in the list. The short duration (150ms) ensures it doesn't slow down fast typers.

### 3.5 Scope Boxes: Minimized as Numbered Targets

During the dump phase, the scope area (right side of the viewport) does NOT show full scope boxes. Instead, it shows:

**Header text:**
- "Scope targets — you'll use these next"
- Font size: 11px, uppercase, letter-spacing 1px, color `overlay0`

**Ten small numbered squares:**
- Size: 56px × 56px
- Border: 1.5px dashed `surface1`
- Border radius: 10px
- Content: numbers 1–10, centered, font size 14px, font weight 600, color `surface2`
- Opacity: 0.5
- Layout: flex row, wrapping, gap 8px

**Footer text:**
- "Finish dumping first. Then drag tasks into these boxes to group them."
- Font size: 11px, italic, color `overlay0`
- Margin top: 16px

**Reasoning:** This is the single most important UX change from the current design. The current tool shows ten full-size empty scope boxes on load, which visually dominates the screen and invites premature categorization. Singer's key insight is that the boxes are unnamed and de-emphasized until after the dump is complete. Showing them as tiny numbered targets communicates "these exist, you'll use them later" without pulling focus from the dump. The dashed border signals "drop target" without suggesting "fill me now."

### 3.6 Phase Bar — Right Hint

- Text: "{n} tasks dumped" (only shown when count > 0)
- Font size: 11px, color `overlay0`, right-aligned

---

## 4. Phase 2 — Group

### 4.1 Layout Shift

The dump column shrinks to a narrow sidebar:

- Width: 180px
- Min width: 160px
- Max width: 220px
- Same transition as section 3.1

The scope grid area expands to fill the remaining viewport.

**Reasoning:** The dump's job is now "source material." It holds unscoped leftover tasks. The scope boxes are the main event. The layout inversion from Phase 1 → Phase 2 makes this shift tangible — the user physically sees the dump contract and the scope area grow. The 0.4s cubic-bezier transition makes this feel intentional, not jarring.

### 4.2 Dump Column in Group Phase

- Task items gain a drag handle: "⠿" icon, color `overlay0`, font size 10px, cursor `grab`
- Task opacity: 0.7 (slightly faded to suggest "these want to move somewhere")
- Input field border relaxes to `surface1`
- Input placeholder changes to "+ Add task"

### 4.3 Scope Grid

- Layout: CSS grid, `repeat(3, 1fr)`, gap 12px
- Padding: 16px

**Reasoning for 3 columns:** The current design crams scopes into 8 columns, which creates narrow cards where task text wraps aggressively. Three columns provides three benefits: (1) each card is wide enough for task text to read comfortably on one line, (2) the taller 3×3+1 layout creates vertical breathing room between rows where dependency arrows can route without overlapping boxes, and (3) the lone scope on the bottom row naturally stands out as a potential terminal node, reinforcing the dependency flow without needing badges.

### 4.4 Empty Scope Box (Group Phase)

- Background: `base`
- Border: 1.5px solid `surface0`
- Border radius: 10px
- Min height: 80px
- Padding: 20px
- Center content: "+" in `surface2`, font size 20px
- Header shows scope number (1–10) in `overlay0`, font size 10px, font weight 600
- Name placeholder: "Drop tasks here" in `overlay0`, font size 11px, opacity 0.5

**Hover state:**
- Border color transitions to `blue`
- Transition: `all 0.25s ease`

**Reasoning:** Empty boxes in the group phase are active drop targets, so they need to be visible and inviting. The blue hover border signals "this is a valid drop zone." But they're still unnamed — there is no name input field visible yet. Singer is explicit: boxes are unnamed at first and only get names after they are filled.

### 4.5 Populated Scope Box (Group Phase)

When a scope has tasks but no name:

- Header: scope number only (e.g., "1", "2", "3")
- No name field shown
- No "Name this scope" prompt — that comes in Phase 3
- Tasks render as compact items (see section 8.1 for task item styling)
- "+ Add task..." affordance at the bottom of the task list

**Reasoning:** During the grouping phase, the developer should be looking at the actual work to decide what belongs together — not thinking about category names. Withholding the name field until Phase 3 enforces Singer's principle that naming happens after grouping.

### 4.6 Unused Scope Boxes

In phases after Group (Name, Flag, Sequence), scope boxes that have zero tasks are hidden entirely (`return null` / `display: none`).

In the Group phase itself, empty boxes remain visible as drop targets.

**Reasoning:** The ten-box limit is a maximum, not a target. Most kick-offs will use 5-8 scopes. Hiding unused boxes after grouping is complete prevents them from competing for visual attention with the boxes that matter.

---

## 5. Phase 3 — Name

### 5.1 Layout

Same as Phase 2 (narrow dump sidebar + 3-column scope grid). No layout change between Group and Name.

### 5.2 Name Field Appearance

Scopes that have tasks but no name show a prompt:

- Text: "Name this scope..."
- Font size: 12px
- Color: `blue`
- Font style: italic
- Opacity: 0.7

Scopes that have been named show:

- The scope name
- Font size: 12px, font weight 700, color `text`
- Entrance animation when the name first appears:

```css
@keyframes fadeHighlight {
  0% { background: [blue at 19% opacity]; }
  100% { background: transparent; }
}
```

- Duration: 0.5s, easing: ease

**Reasoning:** The blue italic prompt creates a visual to-do list of "things that still need names." As the user names each scope, the prompt is replaced with bold text and a brief highlight flash, providing satisfying feedback. The scope number remains visible to the left of the name as a stable reference point.

### 5.3 Scope Number Persists

Regardless of naming state, the scope number (1–10) is always visible in the header:

- Font size: 10px
- Color: `overlay0`
- Font weight: 600
- Width: 16px, text-align center

**Reasoning:** Scope numbers provide stable identifiers for verbal communication between collaborators ("move that task to box 3") before names exist.

---

## 6. Phase 4 — Flag

### 6.1 Layout

Same as Phases 2–3. No layout change.

### 6.2 Risk Flag Affordance

Each scope with tasks shows a flag icon (⚑) in the header action area:

**Unflagged state:**
- Color: `surface2` (`#acb0be` Latte / `#626880` Frappé)
- Font size: 13px
- Cursor: pointer

**Flagged state:**
- Color: `red` (`#d20f39` Latte / `#e78284` Frappé)
- Font size: 13px
- Cursor: pointer
- Transition: `color 0.2s`

### 6.3 Flagged Scope Box Styling

When a scope is flagged as risky:

- Border: 1.5px solid `red`
- Box shadow: `0 0 0 1px [red at 25% opacity], 0 2px 8px [red at 8% opacity]`

**Reasoning:** The current design uses only a thin red border for risk, which is too subtle. The double-ring box shadow (inner glow + outer shadow) creates a "warning zone" feel that's visible at a glance when scanning the full board. Singer describes risk-flagging as a comparative exercise — "seeing all of the scopes together helps to do this, because the question of 'what is unknown' is relative." The strong visual treatment makes flagged scopes immediately identifiable in the peripheral vision while the user is scanning the whole grid.

### 6.4 Phase Bar — Right Hint

- Text: "Click ⚑ on scopes with unknowns"
- Font size: 11px, color `red`, right-aligned

**Reasoning:** This hint uses Singer's exact framing — "unknowns" rather than "risks." The red color ties it to the flag icon color, creating a visual association.

---

## 7. Phase 5 — Sequence

### 7.1 Layout

Same as Phases 2–4. No layout change.

### 7.2 Dependency Arrow Color System

Each scope is assigned a unique accent color from the Catppuccin palette. All outgoing arrows from that scope use its assigned color. This is the **color-by-source** strategy.

**Color assignments:**

| Scope Index | Accent Key | Latte Hex | Frappé Hex | Rationale |
|---|---|---|---|---|
| 0 | `blue` | `#1e66f5` | `#8caaee` | Strong primary, high contrast |
| 1 | `red` | `#d20f39` | `#e78284` | Distinct warm tone |
| 2 | `peach` | `#fe640b` | `#ef9f76` | Warm, distinct from red |
| 3 | `mauve` | `#8839ef` | `#ca9ee6` | Cool purple, unique hue |
| 4 | `teal` | `#179299` | `#81c8be` | Cool green-blue |
| 5 | `pink` | `#ea76cb` | `#f4b8e4` | Warm magenta |
| 6 | `yellow` | `#df8e1d` | `#e5c890` | Warm, high visibility |
| 7 | `flamingo` | `#dd7878` | `#eebebe` | Soft warm |
| 8 | `sapphire` | `#209fb5` | `#85c1dc` | Cool blue, distinct from index 0 |
| 9 | `green` | `#40a02b` | `#a6d189` | Fresh, terminal-node feel |

**Reasoning for color-by-source over alternatives:**

- **Color-by-chain** (A→B→C all one color) breaks down when chains merge. In the motorcycle build, seven scopes converge on Final Assembly — you'd need to pick one chain color for those merged arrows, which defeats the purpose.
- **Color-by-target** (arrows colored by destination) highlights bottleneck scopes but doesn't help trace "where does this scope connect to?" which is the more natural question during sequencing.
- **Color-by-source** answers the immediate question: "I'm looking at Engine Build — where do its arrows go?" Each scope "owns" its outgoing arrows, so you can visually trace from any scope to its downstream dependencies. When seven different-colored arrows converge on Final Assembly, that convergence itself communicates "this is a bottleneck" without needing special treatment.

### 7.3 Scope Header — Color Dot

During the sequence phase, each scope that has outgoing arrows shows a small color dot in its header action area:

- Size: 8px × 8px
- Shape: circle (border-radius 50%)
- Color: the scope's assigned accent color
- Display: inline-block
- Flex-shrink: 0

The dot appears to the left of the flag icon and arrow icon in the action area.

**Reasoning:** The dot is the visual key that connects "this scope box" to "those arrows on the canvas." Without it, the user has to mentally match arrow color to scope position. The dot makes the mapping instant — "the blue dot on Frame & Chassis matches the blue arrows going out of it."

### 7.4 Scope Border Tint

During the sequence phase, scopes with outgoing arrows get a subtle border tint:

- Border: 1.5px solid `[scope accent color at 50% opacity]`
- This is overridden by the risk flag red border if the scope is also flagged

**Reasoning:** Reinforces the color-coding at the box level, not just on arrows. Creates a subtle "this box is color-coded" signal even when the arrows are hard to trace visually.

### 7.5 Arrow Rendering — SVG

Arrows are rendered as an SVG overlay on the scope grid area:

- Position: absolute, covering the full grid area
- Pointer events: none (arrows don't intercept clicks)
- Z-index: 5 (above scope boxes)


---

and then the LLM restarted here

# Kickoff Tool — UX Redesign Requirements

**Version:** 1.0.0  
**Date:** 2026-03-10  
**Author:** Beep Boop (via Claude review session)  
**Status:** Draft  
**References:** [Systemizing Kick-off](https://www.ryansinger.co/systemizing-kick-off/) · [Beyond To-dos](https://www.ryansinger.co/beyond-to-dos/) · [Small Tools for Shaping](https://www.ryansinger.co/small-tools-for-shaping/)

---

## 1. Executive Summary

The current Kickoff tool has all the right primitives — dump column, scope dropzones, risk flags, dependency arrows, detail drawer — but presents them as co-equal features on a flat canvas. The UX redesign introduces a **phase-aware layout** that guides the user through Ryan Singer's kick-off exercise progression: Dump → Group → Name → Flag → Sequence. The board adapts its visual hierarchy, layout proportions, and available affordances based on where the user is in the exercise, while remaining fully freeform (phases are suggestions, not gates).

Additionally, the dependency arrows are redesigned with **per-source color coding** using Catppuccin accent colors, and the scope grid is constrained to **3 columns max** to reduce visual tangle and improve readability.

---

## 2. Design Principles

### 2.1 The tool should coach the methodology, not enforce it

**Reasoning:** Singer's kick-off exercise works because it externalizes what experienced developers do in their heads. Less experienced developers benefit from seeing the phases explicitly. But the tool should never *block* the user from jumping ahead or going back. The phases are a suggested progression with visual emphasis, not a wizard with locked steps.

### 2.2 Visual weight should match cognitive importance

**Reasoning:** In the current layout, the dump column occupies ~15% of the viewport while 10 empty scope boxes dominate the remaining 85%. This inverts the actual workflow — the dump is where all the cognitive action happens first. The redesign shifts visual weight dynamically so the most important element for the current phase gets the most screen real estate.

### 2.3 Structure should emerge, not be imposed

**Reasoning:** Singer is emphatic that scope boxes must be unnamed at first, and only named after tasks are grouped. The current UI shows name fields and "Add task..." affordances on every scope box from load, which invites premature categorization. The redesign reveals affordances progressively — name fields appear after tasks are present, inline task entry appears after naming.

### 2.4 Arrows should be traceable, not decorative

**Reasoning:** A single color for all dependency arrows becomes unreadable when multiple scopes converge on the same target (e.g., 7 arrows all hitting "Final Assembly"). Color-coding arrows by source scope, combined with hover-to-isolate interaction, makes individual dependency chains visually traceable even in complex graphs.

---

## 3. Phase Stepper

### 3.1 Component Description

A horizontal stepper bar rendered in the top navigation between the board title (left) and the action buttons (right). It displays five phases as pill-shaped buttons connected by thin horizontal lines.

### 3.2 Phases

| # | ID | Label | Icon | Description Text |
|---|-----|-------|------|-----------------|
| 1 | `dump` | Dump | ↓ | "Get everything out of your head" |
| 2 | `group` | Group | ◫ | "Drag tasks into unnamed boxes" |
| 3 | `name` | Name | Aa | "Name the scopes you created" |
| 4 | `flag` | Flag | ⚑ | "Which scopes have unknowns?" |
| 5 | `sequence` | Sequence | → | "Draw arrows, pick a starting point" |

### 3.3 Visual States

Each phase button has three visual states:

**Active (current phase):**
- Border: 1.5px solid `blue` (`#1e66f5` Latte / `#8caaee` Frappé)
- Background: `blue` at 10% opacity
- Text color: `blue`
- Font weight: 700
- Icon: the phase's designated icon
- Opacity: 1.0

**Completed (past phase):**
- Border: 1.5px solid `green` (`#40a02b` Latte / `#a6d189` Frappé)
- Background: transparent
- Text color: `green`
- Font weight: 500
- Icon: ✓ (replaces the phase icon)
- Opacity: 1.0

**Future (not yet reached):**
- Border: 1.5px solid `surface1` (`#bcc0cc` Latte / `#51576d` Frappé)
- Background: transparent
- Text color: `overlay0` (`#9ca0b0` Latte / `#737994` Frappé)
- Font weight: 500
- Icon: the phase's designated icon
- Opacity: 0.5

### 3.4 Connector Lines

Between each pair of adjacent phase buttons, render a thin horizontal line:
- Width: 24px
- Height: 1.5px
- Color: `green` if the left phase is completed, `surface1` otherwise
- Margin: 2px on each side

### 3.5 Interaction Behavior

- **Clicking any phase button** transitions the board to that phase immediately. There are no gates or prerequisites — the user can jump to any phase at any time.
- **Phase state is local UI state only.** It is not synced via Yjs. Each collaborator can be viewing the board in a different phase without conflict.
- **Phase state is not persisted to localStorage.** On reload, the board defaults to whichever phase is contextually appropriate based on board content (e.g., if scopes have tasks but no names → `group`; if scopes are named but no arrows → `flag`). Fallback: `dump` if the board is empty.

**Reasoning:** Phase is a *viewing lens*, not shared state. Two collaborators might want to look at the same board differently — one reviewing the dump while the other draws arrows. Syncing phase would create unnecessary conflicts. Auto-detecting phase on reload prevents the user from landing on an irrelevant phase after refreshing.

### 3.6 Phase Description Bar

Directly below the top nav bar, render a thin contextual bar:
- Padding: 8px 20px
- Background: `blue` at 4% opacity (Latte) or 6% opacity (Frappé)
- Border bottom: 1px solid `surface0`
- Content: **Phase label** (bold, `blue` color, 13px) + **description text** (regular, `subtext0` color, 12px)
- Right-aligned contextual hints (see per-phase specs below)

---

## 4. Phase-Specific Layout Behavior

### 4.1 Dump Phase

**Goal:** Maximize the dump column. Minimize distraction from scope boxes.

**Dump column:**
- Width: 45% of viewport
- Min-width: 360px
- Max-width: 600px
- Background: `mantle`
- Border right: 1.5px solid `surface0`
- Input field: border color `blue` (active indicator), with blinking cursor animation

**Coaching text (empty dump state):**
- Centered in the dump column body
- Large down-arrow icon (28px, opacity 0.4)
- Text: "Don't organize yet. Just get everything out of your head."
- Color: `overlay0`, 12px, line-height 1.6

**Reasoning:** This coaching text directly echoes Singer's methodology. The dump is a "you can put anything here without worrying if it's right or not" space. The text disappears as soon as the first task is added, so it doesn't nag.

**Scope area (right side):**
- Scope boxes are rendered as **collapsed numbered circles**, not full cards
- Layout: flex row, wrapping, 8px gap
- Each circle: 56×56px, border-radius 10px, 1.5px dashed border in `surface1`
- Content: scope number (1–10), `surface2` color, 14px, font-weight 600
- Opacity: 0.5
- Above the circles: label "Scope targets — you'll use these next" in `overlay0`, 11px, uppercase, letter-spacing 1
- Below the circles: "Finish dumping first. Then drag tasks into these boxes to group them." in `overlay0`, 11px, italic

**Reasoning:** Showing 10 full-size empty boxes during the dump phase sends the wrong signal — "you have 10 boxes to fill." The collapsed circles communicate "these exist, you'll use them later" without competing for attention. The dashed border style reinforces that these are placeholders, not active containers.

**Phase bar right-aligned hint:** "{n} tasks dumped" (only visible when dump has tasks, `overlay0` color, 11px)

**Task entry animation:** Each newly added task slides in with a 0.15s ease-out animation: `translateY(-8px) → translateY(0)` with `opacity: 0 → 1`. This gives satisfying visual feedback during rapid-fire entry without slowing the user down.

### 4.2 Group Phase

**Goal:** The dump shrinks to a sidebar. Scope boxes expand to full grid. The user drags tasks from the dump into unnamed boxes.

**Dump column:**
- Width: 180px
- Min-width: 160px
- Max-width: 220px
- Transition: `all 0.4s cubic-bezier(0.4, 0, 0.2, 1)` — the dump smoothly compresses when transitioning from dump phase to group phase
- Tasks in the dump show a drag handle icon (⠿) on the left, `overlay0` color, 10px
- Cursor: `grab` on tasks
- Task opacity: 0.7 (slightly faded to signal "these should be moved out")

**Reasoning:** The dump doesn't disappear because the user may not have moved everything out yet, and they might add more tasks as they think of them during grouping. But it loses prominence because the scope boxes are now the primary workspace.

**Scope grid:**
- Layout: CSS grid, `repeat(3, 1fr)`, 12px gap
- All 10 scope boxes are visible, including empty ones
- Empty boxes: 80px min-height, "Drop tasks here" placeholder text in `overlay0` (opacity 0.5), large "+" in center (`surface2`, 20px)
- Boxes with tasks: auto height, tasks listed inside
- **No name fields visible** — scope headers show only the scope number
- Hover on a scope box: border transitions to `blue`

**Reasoning:** Three columns is the key layout change. The current implementation renders up to 8 columns, which makes each scope card too narrow for task text and creates a dense grid where arrows become unreadable. Three columns (yielding a 3-3-3-1 layout for 10 scopes) gives each card enough width for full task text, provides vertical breathing room between rows for arrow routing, and creates a natural visual hierarchy where the lone scope on the last row stands out.

**Why not 4 columns:** Four columns still works but provides less vertical separation between rows. Three columns is the sweet spot for 10 scopes — it produces enough vertical spread for arrows while keeping the board compact enough to avoid excessive scrolling.

### 4.3 Name Phase

**Goal:** Scope names become the focus. Boxes that have tasks but no names prompt the user to name them.

**Dump column:** Same as Group phase (narrow sidebar).

**Scope grid:** Same 3-column layout.

**Name field behavior:**
- Scopes with tasks but no name: show "Name this scope..." in `blue` color, italic, opacity 0.7
- When a name is entered: it appears with a brief highlight animation — `background: blue at 20% opacity → transparent` over 0.5s ease. This draws the eye to newly named scopes.
- Scopes that already have names: display the name in `text` color, 12px, font-weight 700

**Empty scopes:** Hidden (not rendered). If a scope box was never populated during the group phase, it's no longer shown. This prevents the visual clutter of empty boxes once the user has moved past grouping.

**Reasoning:** Singer is emphatic that naming happens *after* grouping. The tool should make this feel like a distinct moment. The blue italic prompt + highlight animation on naming creates a visual rhythm — the user sees unnamed scopes standing out, names them, and watches the name "lock in" with the highlight flash.

### 4.4 Flag Phase

**Goal:** The user scans all scopes and flags the ones with unknowns or risks.

**Dump column:** Same as Group phase.

**Scope grid:** Same 3-column layout. Empty scopes still hidden.

**Risk flag affordance:**
- Each scope with tasks shows a ⚑ icon in the header action area
- Unflagged state: ⚑ in `surface2` color (very subtle)
- Flagged state: ⚑ in `red` (`#d20f39` Latte / `#e78284` Frappé)
- Clicking the ⚑ toggles the flag

**Flagged scope visual treatment:**
- Border: 1.5px solid `red`
- Box shadow: `0 0 0 1px red at 25% opacity, 0 2px 8px red at 8% opacity`
- The red glow is significantly more prominent than the current implementation (which uses only a thin red border)

**Reasoning:** Singer describes risk flagging as a *comparative* exercise — "seeing all of the scopes together helps, because the question of 'what is unknown' is relative." The flag phase puts all named scopes in front of the user at the same visual level, with the ⚑ affordance clearly visible on each. The red glow on flagged scopes creates strong visual contrast against unflagged ones, making it easy to see the risk distribution at a glance.

**Phase bar right-aligned hint:** "Click ⚑ on scopes with unknowns" in `red` color, 11px

### 4.5 Sequence Phase

**Goal:** The user draws dependency arrows between scopes and identifies a starting point by seeing which scopes have no incoming dependencies.

**Dump column:** Same as Group phase.

**Scope grid:** Same 3-column layout. Empty scopes still hidden.

**Arrow drawing affordance:**
- Each scope with tasks shows a → icon in the header action area
- Clicking → on a scope initiates arrow-drawing mode (scope becomes the "from" end)
- Clicking another scope completes the arrow (scope becomes the "to" end)
- Clicking the same scope or pressing Escape cancels

**Phase bar right-aligned hint:** "Hover a scope to trace its connections" in `subtext0` color, 11px

---

## 5. Dependency Arrows — Color-Coded by Source Scope

### 5.1 Problem Statement

The current implementation renders all dependency arrows in a single color (Catppuccin `peach`). When multiple scopes point to the same target — which is the common case, since projects typically have a "Final Assembly" or "Integration" scope that depends on everything else — the arrows become an indistinguishable tangle of identical orange lines.

### 5.2 Solution: Color by Source Scope

Each scope is assigned a unique accent color from the Catppuccin palette. All outgoing arrows from that scope use its assigned color. This answers the most natural question when looking at arrows: "where does this connection come from?"

**Alternative considered — color by chain/path:** (e.g., A→B→C all one color) This is conceptually appealing but breaks down when chains merge. If A→C and B→C, which chain does C belong to? The merge ambiguity makes this approach unreliable for real dependency graphs.

**Alternative considered — color by target:** Arrows colored by where they point. Less intuitive because the user draws arrows *from* a source, so the mental model is "this scope feeds into that one," not "that scope receives from this one."

### 5.3 Scope-to-Color Mapping

Colors are assigned by scope index (0–9) using visually distinct Catppuccin accents. The mapping is:

| Scope Index | Accent Key | Latte Hex | Frappé Hex |
|------------|-----------|-----------|-----------|
| 0 | `blue` | `#1e66f5` | `#8caaee` |
| 1 | `red` | `#d20f39` | `#e78284` |
| 2 | `peach` | `#fe640b` | `#ef9f76` |
| 3 | `mauve` | `#8839ef` | `#ca9ee6` |
| 4 | `teal` | `#179299` | `#81c8be` |
| 5 | `pink` | `#ea76cb` | `#f4b8e4` |
| 6 | `yellow` | `#df8e1d` | `#e5c890` |
| 7 | `flamingo` | `#dd7878` | `#eebebe` |
| 8 | `sapphire` | `#209fb5` | `#85c1dc` |
| 9 | `green` | `#40a02b` | `#a6d189` |

**Reasoning for this specific ordering:** The first 6 colors (blue, red, peach, mauve, teal, pink) are maximally distinct from each other in hue. Since most boards will use 4–7 scopes with outgoing arrows, the most common cases get the most distinguishable colors. Yellow, flamingo, sapphire, and green fill out the remaining slots for boards that use all 10.

### 5.4 Scope Header Color Dot

In the **sequence phase only**, each scope that has outgoing arrows displays a small colored dot in its header action area, matching the scope's assigned accent color. This serves as a visual key — the user can see the dot on "Frame & Chassis" (blue), look at the board, and trace the blue arrows to see where that scope connects.

**Dot spec:**
- Size: 8×8px
- Shape: circle (border-radius 50%)
- Color: the scope's accent color (filled, no border)
- Position: in the header action area, before the ⚑ and → icons

**Scope border tint (sequence phase):**
- If a scope has outgoing arrows, its border gains a subtle tint of its accent color: accent color at 50% opacity
- This reinforces the color association even before hovering

### 5.5 Arrow Rendering

**SVG layer:** Arrows render on an absolutely positioned SVG that overlays the scope grid area. `pointer-events: none` so clicks pass through to the scope boxes beneath.

**Path shape:** Cubic Bézier curves, not straight lines. Control points:
- `cx1 = fromX + (toX - fromX) * 0.3`, `cy1 = fromY`
- `cx2 = fromX + (toX - fromX) * 0.7`, `cy2 = toY`

This produces smooth S-curves that route around the space between scopes rather than cutting straight through other boxes.

**Arrowhead:** SVG `<marker>` element per source color. Each scope index gets its own marker definition (`id="arrow-{scopeIndex}"`) filled with the scope's accent color. Marker size: 8×6px, refX: 7, refY: 3.

**Default state (no hover):**
- Stroke: source scope's accent color
- Stroke width: 2px
- Stroke dash array: `6,4` (dashed)
- Opacity: 0.65

**Reasoning for dashed default:** Dashed lines read as "tentative" or "planned" which fits the planning nature of the tool. They also create less visual noise than solid lines when many arrows are present.

### 5.6 Hover-to-Isolate Interaction

**Trigger:** Hovering over any scope box during the sequence phase.

**Effect on arrows connected to the hovered scope** (either as source or target):
- Stroke dash array: `none` (becomes solid)
- Stroke width: 2.5px (slightly thicker)
- Opacity: 1.0
- Transition: `opacity 0.2s, stroke-width 0.2s`

**Effect on arrows NOT connected to the hovered scope:**
- Opacity: 0.15
- Transition: `opacity 0.2s`

**Effect on hover-off (no scope hovered):**
- All arrows return to default state (dashed, 0.65 opacity)

**Reasoning:** This is the key interaction that makes the color coding useful. Without it, the user has to mentally trace colored lines through a potentially complex graph. With hover-to-isolate, they can focus on one scope at a time and see exactly where its connections go — everything else fades to near-invisible. The solid-vs-dashed transition also creates a satisfying "activation" feel.

---

## 6. Scope Grid Layout — 3-Column Constraint

### 6.1 Specification

The scope grid uses `display: grid` with `grid-template-columns: repeat(3, 1fr)` and a 12px gap. This is constant across all phases (group, name, flag, sequence).

### 6.2 Layout Math

For 10 scopes: 3 + 3 + 3 + 1 = four rows, with the last row having a single scope card that spans one column width (left-aligned, not stretched).

For fewer used scopes (e.g., only 6 populated): 3 + 3 = two rows. Empty/hidden scopes don't create gaps because they are not rendered (except in group phase where all 10 are visible as drop targets).

### 6.3 Reasoning

**Readability:** At 3 columns, each scope card is roughly 250–350px wide depending on viewport. This is wide enough for task text like "Replace chain and sprockets (530 conversion)" to render on a single line without truncation.

**Arrow routing:** With 4 rows instead of 2, there is significantly more vertical space between rows for arrows to route through. Most dependency arrows flow downward or diagonally, so vertical separation directly reduces crossing.

**Scrolling tradeoff:** A 3-column layout is taller than the current 8-column layout and may require vertical scrolling on smaller viewports. This is an acceptable tradeoff because (a) the sequence phase specifically benefits from seeing spatial relationships, which a taller layout supports, and (b) the dump and group phases are where rapid interaction happens, and those phases have a narrow dump column + expanded scope area that fits comfortably.

**Why not 2 columns:** Too tall. 10 scopes in 2 columns = 5 rows, which on a 900px viewport would require significant scrolling. Also, the scope cards would be unnecessarily wide.

**Why not 4 columns:** Viable but suboptimal. 4 columns = 3 rows (4+4+2), which provides less vertical separation for arrows. The cards are also narrower (~200px), which brings back text truncation issues.

---

## 7. Scope Box Progressive Disclosure

### 7.1 Empty State (Group Phase Only)

Empty scope boxes are **only visible during the group phase**, where they serve as drop targets:
- Min-height: 80px
- Placeholder text: "Drop tasks here" in `overlay0`, opacity 0.5
- Center content: large "+" in `surface2`, 20px
- Border: 1.5px solid `surface0`
- Hover: border transitions to `blue`

### 7.2 Empty State (All Other Phases)

Empty scope boxes are **not rendered.** They produce no DOM element and no grid gap.

**Reasoning:** During the group phase, the user needs to see all 10 potential targets. After grouping, unused boxes are clutter. Hiding them gives more space to the populated scopes and reduces the visual pressure to "fill all 10."

### 7.3 Scope Header

The scope header contains (left to right):
1. **Scope number** — always visible, `overlay0` color, 10px, font-weight 600, fixed 16px width
2. **Name field** — behavior varies by phase (see section 4)
3. **Action icons** (right-aligned) — varies by phase:
   - Group phase: none
   - Name phase: none
   - Flag phase: ⚑ (risk toggle)
   - Sequence phase: color dot + ⚑ + → (arrow draw)

Border bottom on header: 1px solid `surface0` (only when scope has tasks).

### 7.4 Task Items Within Scopes

Each task renders as a compact row:
- Padding: 5px 8px
- Font size: 11px
- Color: `subtext1`
- Background: `mantle`
- Border radius: 4px
- Left icon: ◆ at opacity 0.4, 8px
- Right icon: ≡ (detail drawer trigger) at opacity 0.3, 10px
- Hover: background transitions to `surface0` (0.15s)
- Click: opens detail drawer for this task

### 7.5 Inline "Add Task" Affordance

Below the task list in each populated scope:
- Text: "+ Add task..."
- Color: `overlay0`, 11px, opacity 0.5
- Cursor: pointer

**This affordance is only visible in scopes that already have tasks.** It is not shown on empty scope boxes during the group phase (those use the "Drop tasks here" pattern instead).

---

## 8. Dump Column Responsive Sizing

### 8.1 Dump Phase

| Property | Value |
|----------|-------|
| Width | 45% |
| Min-width | 360px |
| Max-width | 600px |
| Background | `mantle` |
| Border right | 1.5px solid `surface0` |
| Input border | 1.5px solid `blue` |
| Input placeholder | "Type a task and hit Enter..." with blinking cursor |

### 8.2 All Other Phases

| Property | Value |
|----------|-------|
| Width | 180px |
| Min-width | 160px |
| Max-width | 220px |
| Background | `mantle` |
| Border right | 1.5px solid `surface0` |
| Input border | 1.5px solid `surface1` |
| Input placeholder | "+ Add task" (no blinking cursor) |

### 8.3 Transition

When switching between dump phase and any other phase, the dump column width animates:
- Duration: 0.4s
- Easing: `cubic-bezier(0.4, 0, 0.2, 1)` (Material Design deceleration curve)
- Properties: `width`, `min-width`, `max-width`

**Reasoning:** An abrupt width change feels jarring. The smooth compression/expansion makes the phase transition feel intentional and polished. The deceleration curve starts fast and settles slowly, which matches the user's mental model of "the dump is moving aside to make room."

---

## 9. Animations

### 9.1 Task Entry (Dump Phase)

When a new task is added to the dump:
- Animation: `slideIn 0.15s ease-out`
- Keyframes: `from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); }`

**Reasoning:** At 150ms, this is fast enough to not slow down rapid-fire entry (the user can type and hit Enter every ~300ms without the animation feeling laggy) but visible enough to provide satisfying feedback. The upward slide-in matches the mental model of "appending to a list."

### 9.2 Scope Name Highlight (Name Phase)

When a scope name is entered or becomes visible:
- Animation: `fadeHighlight 0.5s ease`
- Keyframes: `from { background: blue at 20% opacity; } to { background: transparent; }`

**Reasoning:** The brief highlight draws attention to the newly named scope in a way that feels like "ink drying" — it marks the scope as just-changed and then settles. This is especially useful when collaborators are working simultaneously and names appear from remote edits.

### 9.3 Detail Drawer Open

When the detail drawer slides in from the right:
- Animation: `slideInRight 0.2s ease-out`
- Keyframes: `from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); }`

### 9.4 Arrow Draw-In (Sequence Phase)

When arrows first render on entering the sequence phase:
- Animation: `drawLine 0.5s ease-out` with staggered delay (`i * 0.1s` per arrow)
- Effect: `stroke-dashoffset: 100 → 0`

**Reasoning:** Staggered draw-in gives the user a moment to visually register each arrow as it appears rather than seeing the full graph all at once. At 100ms stagger per arrow, a board with 8 arrows completes in ~1.3s — fast enough to not feel slow, slow enough to be parseable.

### 9.5 Hover Transitions (Sequence Phase Arrows)

- Property: `opacity`, `stroke-width`
- Duration: 0.2s
- Connected arrows: opacity `0.65 → 1.0`, stroke-width `2 → 2.5`, dash array `6,4 → none`
- Disconnected arrows: opacity `0.65 → 0.15`

---

## 10. Theme Integration

All colors referenced in this document use Catppuccin semantic names. The implementation must resolve these names against the active theme (Latte for light, Frappé for dark). The existing theme system (localStorage-persisted, auto mode following `prefers-color-scheme`) is unchanged.

### 10.1 Key Color Resolutions

| Semantic Name | Latte (Light) | Frappé (Dark) |
|--------------|--------------|---------------|
| `text` | `#4c4f69` | `#c6d0f5` |
| `subtext0` | `#6c6f85` | `#a5adce` |
| `subtext1` | `#5c5f77` | `#b5bfe2` |
| `overlay0` | `#9ca0b0` | `#737994` |
| `overlay1` | `#8c8fa1` | `#838ba7` |
| `surface0` | `#ccd0da` | `#414559` |
| `surface1` | `#bcc0cc` | `#51576d` |
| `surface2` | `#acb0be` | `#626880` |
| `base` | `#eff1f5` | `#303446` |
| `mantle` | `#e6e9ef` | `#292c3c` |
| `blue` | `#1e66f5` | `#8caaee` |
| `red` | `#d20f39` | `#e78284` |
| `green` | `#40a02b` | `#a6d189` |

Accent colors for the scope-to-color mapping (section 5.3) also resolve per-theme.

---

## 11. What This Does NOT Change

The following existing features are unaffected by this redesign:

- **Yjs/y-webrtc collaboration** — no changes to the sync layer
- **localStorage auto-backup** — no changes to persistence
- **Task nesting/subtasks** — no changes to the data model or collapse behavior
- **Detail drawer content** — ProseMark editor, Y.Text backing, collaborative editing all unchanged
- **Shareable URL / room ID** — no changes
- **Task drag-and-drop mechanics** — no changes to the drag implementation itself, only to the visual context in which drags occur
- **10 fixed scope slots** — the data model still has exactly 10 scopes; the visual change is that unused ones are hidden outside the group phase, not that the count changes
- **Risk flag data model** — `scopeRisky` boolean is unchanged; only the visual treatment is enhanced
- **Dependency data model** — `fromScopeId`/`toScopeId` is unchanged; only the rendering (color, interaction) is updated

---

## 12. Implementation Notes

### 12.1 Phase State Management

Add a `ref` or `reactive` value for the current phase (0–4). This is component-local state, not Yjs-synced. On mount, auto-detect the appropriate phase from board content:

```
if (no tasks anywhere) → dump
else if (scopes have tasks but no names) → group
else if (scopes are named but none flagged and no arrows) → name
else if (scopes are named, some flagged, no arrows) → flag
else → sequence
```

### 12.2 Arrow Color Resolution

The scope accent color array is a constant (not reactive). To get the color for a given arrow, look up `SCOPE_ACCENT_KEYS[arrow.fromScopeId]` and resolve against the active theme's palette. Each unique source scope index needs its own SVG `<marker>` definition for the arrowhead.

### 12.3 Performance Consideration — Arrow Recalculation

Arrow positions depend on scope box DOM positions. Recalculate arrow paths:
- On phase change (scopes may reflow)
- On window resize
- On scope content change (tasks added/removed may change box height)

Use `requestAnimationFrame` or a debounced `ResizeObserver` to avoid layout thrashing.

### 12.4 CSS Grid and Hidden Scopes

When scopes are hidden (rendered as `null` / `v-if="false"`), CSS grid automatically collapses those cells. No special handling needed — the remaining scopes flow naturally into the 3-column grid.