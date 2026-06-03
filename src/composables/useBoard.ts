import { ref, watch, onUnmounted, type Ref } from 'vue'
import * as Y from 'yjs'
import YPartyKitProvider from 'y-partykit/provider'
import type { Task, Scope } from '@/types'

const MAX_SCOPES = 10

// PartyKit host (deployed to Cloudflare). Falls back to the local
// `partykit dev` server when the env var is unset (local development).
const PARTYKIT_HOST = import.meta.env.VITE_PARTYKIT_HOST ?? 'localhost:1999'

// If we can't reach the sync server, seed a brand-new board offline after
// this delay so a first-time user isn't left staring at an empty page.
const OFFLINE_SEED_DELAY_MS = 4000

function uid(): string {
  return Math.random().toString(36).substring(2, 10)
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function fromBase64(str: string): Uint8Array {
  const binary = atob(str)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function useBoard(roomId: Ref<string>) {
  const tasks = ref<Task[]>([])
  const scopes = ref<Scope[]>([])
  const peerCount = ref(0)

  let ydoc: Y.Doc | null = null
  let provider: YPartyKitProvider | null = null
  let yTasks: Y.Array<any> | null = null
  let yScopes: Y.Array<any> | null = null
  let offlineSeedTimer: ReturnType<typeof setTimeout> | null = null

  const STORAGE_KEY = () => `kickoff-${roomId.value}`

  function syncFromYjs() {
    if (!yTasks || !yScopes || !ydoc) return
    tasks.value = yTasks.toArray()
    scopes.value = yScopes.toArray()
    // Persist Yjs binary state (preserves internal IDs for proper CRDT merge)
    if (roomId.value) {
      const state = Y.encodeStateAsUpdate(ydoc)
      localStorage.setItem(STORAGE_KEY(), toBase64(state))
    }
  }

  function init() {
    if (!roomId.value) return
    cleanup()

    ydoc = new Y.Doc()
    yTasks = ydoc.getArray('tasks')
    yScopes = ydoc.getArray('scopes')

    // Restore Yjs binary state from localStorage (preserves CRDT IDs)
    const saved = localStorage.getItem(STORAGE_KEY())
    if (saved) {
      try {
        const state = fromBase64(saved)
        Y.applyUpdate(ydoc, state)
      } catch { /* corrupt data, start fresh */ }
    }

    yTasks.observe(syncFromYjs)
    yScopes.observe(syncFromYjs)
    syncFromYjs()

    provider = new YPartyKitProvider(PARTYKIT_HOST, `kickoff-${roomId.value}`, ydoc)

    // Seed the 10 scope dropzones only once we know the authoritative state.
    // Seeding before the initial sync would let a second peer create its own
    // 10 scopes and then merge the server's 10, doubling them to 20.
    provider.on('synced', () => seedScopesIfEmpty())

    // Offline fallback: if the server is unreachable, a brand-new board would
    // never sync, so seed it locally after a short delay.
    offlineSeedTimer = setTimeout(() => seedScopesIfEmpty(), OFFLINE_SEED_DELAY_MS)

    provider.awareness.on('change', () => {
      peerCount.value = provider!.awareness.getStates().size
    })
    peerCount.value = provider.awareness.getStates().size
  }

  function seedScopesIfEmpty() {
    if (offlineSeedTimer) {
      clearTimeout(offlineSeedTimer)
      offlineSeedTimer = null
    }
    if (!yScopes || !ydoc || yScopes.length > 0) return
    ydoc.transact(() => {
      for (let i = 0; i < MAX_SCOPES; i++) {
        yScopes!.push([{ id: uid(), name: '', risky: false, blockedBy: [] }])
      }
    })
  }

  function cleanup() {
    if (offlineSeedTimer) {
      clearTimeout(offlineSeedTimer)
      offlineSeedTimer = null
    }
    provider?.destroy()
    ydoc?.destroy()
    provider = null
    ydoc = null
    yTasks = null
    yScopes = null
  }

  watch(roomId, (val) => {
    if (val) init()
  }, { immediate: true })

  onUnmounted(cleanup)

  // --- Task operations ---

  function addTask(text: string, scopeId: string | null = null) {
    if (!yTasks) return
    const task: Task = { id: uid(), text, scopeId }
    yTasks.push([task])
  }

  function updateTaskText(taskId: string, text: string) {
    if (!yTasks || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yTasks!.length; i++) {
        const t = yTasks!.get(i)
        if (t.id === taskId) {
          yTasks!.delete(i, 1)
          yTasks!.insert(i, [{ ...t, text }])
          break
        }
      }
    })
  }

  function moveTask(taskId: string, toScopeId: string | null) {
    if (!yTasks || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yTasks!.length; i++) {
        const t = yTasks!.get(i)
        if (t.id === taskId) {
          yTasks!.delete(i, 1)
          yTasks!.insert(i, [{ ...t, scopeId: toScopeId }])
          break
        }
      }
    })
  }

  function deleteTask(taskId: string) {
    if (!yTasks || !ydoc) return
    ydoc.transact(() => {
      for (let i = yTasks!.length - 1; i >= 0; i--) {
        if (yTasks!.get(i).id === taskId) {
          yTasks!.delete(i, 1)
          break
        }
      }
    })
  }

  // --- Scope operations ---

  function renameScope(scopeId: string, name: string) {
    if (!yScopes || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yScopes!.length; i++) {
        const s = yScopes!.get(i)
        if (s.id === scopeId) {
          yScopes!.delete(i, 1)
          yScopes!.insert(i, [{ ...s, name }])
          break
        }
      }
    })
  }

  function toggleRisk(scopeId: string) {
    if (!yScopes || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yScopes!.length; i++) {
        const s = yScopes!.get(i)
        if (s.id === scopeId) {
          yScopes!.delete(i, 1)
          yScopes!.insert(i, [{ ...s, risky: !s.risky }])
          break
        }
      }
    })
  }

  function deleteScope(scopeId: string) {
    if (!yScopes || !yTasks || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yTasks!.length; i++) {
        const t = yTasks!.get(i)
        if (t.scopeId === scopeId) {
          yTasks!.delete(i, 1)
          yTasks!.insert(i, [{ ...t, scopeId: null }])
        }
      }
      for (let i = 0; i < yScopes!.length; i++) {
        if (yScopes!.get(i).id === scopeId) {
          yScopes!.delete(i, 1)
          break
        }
      }
      // Remove this scope from any other scope's blockedBy
      for (let i = 0; i < yScopes!.length; i++) {
        const s = yScopes!.get(i)
        if (s.blockedBy?.includes(scopeId)) {
          yScopes!.delete(i, 1)
          yScopes!.insert(i, [{ ...s, blockedBy: s.blockedBy.filter((id: string) => id !== scopeId) }])
        }
      }
    })
  }

  // --- Dependency operations (blockedBy on scope) ---

  function addBlocker(scopeId: string, blockerScopeId: string) {
    if (!yScopes || !ydoc) return
    if (scopeId === blockerScopeId) return
    ydoc.transact(() => {
      for (let i = 0; i < yScopes!.length; i++) {
        const s = yScopes!.get(i)
        if (s.id === scopeId) {
          const blockedBy = s.blockedBy || []
          if (blockedBy.includes(blockerScopeId)) return
          yScopes!.delete(i, 1)
          yScopes!.insert(i, [{ ...s, blockedBy: [...blockedBy, blockerScopeId] }])
          break
        }
      }
    })
  }

  function removeBlocker(scopeId: string, blockerScopeId: string) {
    if (!yScopes || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yScopes!.length; i++) {
        const s = yScopes!.get(i)
        if (s.id === scopeId) {
          yScopes!.delete(i, 1)
          yScopes!.insert(i, [{ ...s, blockedBy: (s.blockedBy || []).filter((id: string) => id !== blockerScopeId) }])
          break
        }
      }
    })
  }

  function addScope() {
    if (!yScopes || !ydoc) return
    ydoc.transact(() => {
      yScopes!.push([{ id: uid(), name: '', risky: false, blockedBy: [] }])
    })
  }

  function reorderScopes(orderedIds: string[]) {
    if (!yScopes || !ydoc) return
    ydoc.transact(() => {
      // Collect all scopes by ID
      const scopeMap = new Map<string, Scope>()
      for (let i = 0; i < yScopes!.length; i++) {
        const s = yScopes!.get(i)
        scopeMap.set(s.id, { ...s })
      }
      // Delete all and re-insert in new order
      yScopes!.delete(0, yScopes!.length)
      for (const id of orderedIds) {
        const s = scopeMap.get(id)
        if (s) yScopes!.push([s])
        scopeMap.delete(id)
      }
      // Append any scopes not in orderedIds (shouldn't happen, but safe)
      for (const s of scopeMap.values()) {
        yScopes!.push([s])
      }
    })
  }

  function autoSortScopes() {
    if (!yScopes || !ydoc) return
    const allScopes: Scope[] = []
    for (let i = 0; i < yScopes.length; i++) {
      allScopes.push({ ...yScopes.get(i) })
    }

    // Build dependents map: scopeId → number of scopes it blocks
    const dependentCount = new Map<string, number>()
    // Build "blocks a risky scope" set
    const blocksRisky = new Set<string>()
    const riskyIds = new Set(allScopes.filter(s => s.risky).map(s => s.id))

    for (const s of allScopes) {
      for (const blockerId of (s.blockedBy || [])) {
        dependentCount.set(blockerId, (dependentCount.get(blockerId) || 0) + 1)
        if (riskyIds.has(s.id)) {
          blocksRisky.add(blockerId)
        }
      }
    }

    // Original index for stable tiebreaker
    const originalIndex = new Map<string, number>()
    allScopes.forEach((s, i) => originalIndex.set(s.id, i))

    // Tiered sort: blocksRisky > isRisky > dependentCount > originalIndex
    allScopes.sort((a, b) => {
      const aBlocksRisky = blocksRisky.has(a.id) ? 1 : 0
      const bBlocksRisky = blocksRisky.has(b.id) ? 1 : 0
      if (aBlocksRisky !== bBlocksRisky) return bBlocksRisky - aBlocksRisky

      const aRisky = a.risky ? 1 : 0
      const bRisky = b.risky ? 1 : 0
      if (aRisky !== bRisky) return bRisky - aRisky

      const aDeps = dependentCount.get(a.id) || 0
      const bDeps = dependentCount.get(b.id) || 0
      if (aDeps !== bDeps) return bDeps - aDeps

      return (originalIndex.get(a.id) || 0) - (originalIndex.get(b.id) || 0)
    })

    reorderScopes(allScopes.map(s => s.id))
  }

  function reorderTasks(scopeId: string | null, orderedIds: string[]) {
    if (!yTasks || !ydoc) return
    ydoc.transact(() => {
      const taskMap = new Map<string, Task>()
      for (let i = 0; i < yTasks!.length; i++) {
        const t = yTasks!.get(i)
        if (orderedIds.includes(t.id)) {
          taskMap.set(t.id, { ...t, scopeId })
        }
      }
      for (let i = yTasks!.length - 1; i >= 0; i--) {
        if (taskMap.has(yTasks!.get(i).id)) {
          yTasks!.delete(i, 1)
        }
      }
      for (const id of orderedIds) {
        const t = taskMap.get(id)
        if (t) yTasks!.push([t])
      }
    })
  }

  function reorderTask(taskId: string, scopeId: string | null, targetTaskId: string, position: 'before' | 'after') {
    if (!yTasks || !ydoc) return
    if (taskId === targetTaskId) return
    ydoc.transact(() => {
      let task: Task | null = null
      for (let i = 0; i < yTasks!.length; i++) {
        if (yTasks!.get(i).id === taskId) {
          task = { ...yTasks!.get(i), scopeId }
          yTasks!.delete(i, 1)
          break
        }
      }
      if (!task) return

      for (let i = 0; i < yTasks!.length; i++) {
        if (yTasks!.get(i).id === targetTaskId) {
          const insertAt = position === 'before' ? i : i + 1
          yTasks!.insert(insertAt, [task])
          return
        }
      }
      yTasks!.push([task])
    })
  }

  function seedDemo() {
    if (!yTasks || !yScopes || !ydoc) return

    ydoc.transact(() => {
      // Clear existing data
      yTasks!.delete(0, yTasks!.length)

      // Name the scopes (use existing scope IDs)
      const scopeNames = [
        'Frame & Chassis',
        'Engine Build',
        'Fuel System',
        'Electrical & Wiring',
        'Suspension & Wheels',
        'Brakes',
        'Drivetrain',
        'Body & Paint',
        'Final Assembly',
        'Testing & QA',
      ]
      // blockedBy per scope index: Engine blocked by Frame, Fuel blocked by Engine, etc.
      const blockedByMap: Record<number, number[]> = {
        1: [0],       // Engine blocked by Frame
        2: [1],       // Fuel blocked by Engine
        4: [0],       // Suspension blocked by Frame
        6: [1],       // Drivetrain blocked by Engine
        8: [3, 5, 7], // Final Assembly blocked by Electrical, Brakes, Body
        9: [8],       // Testing blocked by Final Assembly
      }
      for (let i = 0; i < yScopes!.length && i < scopeNames.length; i++) {
        const s = yScopes!.get(i)
        const blockerIndices = blockedByMap[i] || []
        yScopes!.delete(i, 1)
        yScopes!.insert(i, [{ ...s, name: scopeNames[i], risky: i === 1 || i === 3, blockedBy: [] }])
        // blockedBy IDs will be set after all scopes are named (need stable IDs)
      }

      // Now set blockedBy using actual scope IDs
      for (const [depIdx, blockerIndices] of Object.entries(blockedByMap)) {
        const idx = Number(depIdx)
        const s = yScopes!.get(idx)
        const blockerIds = blockerIndices.map((bi: number) => yScopes!.get(bi).id)
        yScopes!.delete(idx, 1)
        yScopes!.insert(idx, [{ ...s, blockedBy: blockerIds }])
      }

      const scopeIds = Array.from({ length: yScopes!.length }, (_, i) => yScopes!.get(i).id)

      // Helper to create a task and return its ID
      const t = (text: string, scopeId: string | null): string => {
        const id = uid()
        yTasks!.push([{ id, text, scopeId }])
        return id
      }

      // Helper to set detail text for a task
      const detail = (taskId: string, md: string) => {
        const yText = ydoc!.getText(`task-detail-${taskId}`)
        yText.insert(0, md)
      }

      // === Scope 0: Frame & Chassis ===
      const s0 = scopeIds[0]
      const t1 = t('Design frame geometry in CAD', s0)
      detail(t1, `## Frame Geometry Design\n\nCreate the main frame blueprint using CAD software.\n\n### Acceptance Criteria\n- Rake angle: 25-27 degrees\n- Trail: 95-100mm\n- Wheelbase: 1450-1500mm\n- Seat height target: 780mm\n\n### Notes\nReview reference bikes: CB750, SR500, XS650. Prioritize a classic double-cradle layout for strength and aesthetics.`)

      const t2 = t('Source steel tubing (4130 chromoly)', s0)
      detail(t2, `## Steel Tubing Procurement\n\n**Material:** 4130 chromoly steel\n**Sizes needed:**\n- 1.5" OD x 0.120" wall (main tubes)\n- 1.25" OD x 0.095" wall (subframe)\n- 1" OD x 0.065" wall (gussets/braces)\n\n### Suppliers\n1. Aircraft Spruce\n2. Wicks Aircraft\n3. Local steel distributor\n\n### Budget\nEstimate: $350-500 for all tubing`)

      const t3 = t('Weld main frame', s0)
      t('Tack-weld jig setup', s0)
      t('Final TIG weld all joints', s0)
      detail(t3, `## Frame Welding\n\nAssemble and weld the complete frame.\n\n### Process\n1. Build welding jig from plans\n2. Tack all joints in jig\n3. Check alignment with laser\n4. Final TIG weld (ER70S-2 filler)\n5. Post-weld heat treatment\n\n### Testing\n- Magnetic particle inspection on critical joints\n- Dimensional check against CAD model (±1mm tolerance)`)

      t('Fabricate subframe and seat mounts', s0)

      // === Scope 1: Engine Build (risky) ===
      const s1 = scopeIds[1]
      const t5 = t('Disassemble and inspect donor engine', s1)
      detail(t5, `## Engine Teardown & Inspection\n\n**Donor:** Honda CB550 engine\n\n### Inspection Checklist\n- [ ] Cylinder bore measurement (check for ovality)\n- [ ] Crankshaft runout\n- [ ] Cam chain stretch\n- [ ] Valve seat condition\n- [ ] Transmission gear dogs\n- [ ] Clutch basket and plates\n\n### Decision Point\nIf bore is >0.05mm over spec, cylinders need reboring → adds $400 and 2 weeks.`)

      const t6 = t('Rebore cylinders and fit new pistons', s1)
      detail(t6, `## Cylinder Reboring\n\nRebore to first oversize (+0.25mm).\n\n### Parts\n- Wiseco forged pistons (10.5:1 compression)\n- New ring set\n- Honing stones\n\n### Procedure\n1. Machine shop rebore to 58.75mm\n2. Plateau hone crosshatch at 45°\n3. Measure piston-to-wall clearance (0.04-0.06mm)\n4. Fit rings, check end gap (0.25-0.35mm)`)

      t('Rebuild cylinder head', s1)
      t('Lap valves and replace seals', s1)
      t('Port and polish intake runners', s1)
      t('Set valve clearances', s1)

      t('Reassemble bottom end with new bearings', s1)

      // === Scope 2: Fuel System ===
      const s2 = scopeIds[2]
      const t9 = t('Select and purchase carburetors', s2)
      detail(t9, `## Carburetor Selection\n\n**Options:**\n1. **Keihin CR29** — race-proven, excellent throttle response, $800/set\n2. **Mikuni VM26** — budget option, good performance, $350/set\n3. **OEM refurbished** — cheapest, adequate, $150/set\n\n### Recommendation\nGo with Mikuni VM26 — best value for a street build. CR29 is overkill unless we plan track days.\n\n### Also Needed\n- Pod air filters (K&N style)\n- Intake manifold boots\n- Throttle cable set`)

      const t10 = t('Fabricate custom fuel tank', s2)
      detail(t10, `## Custom Fuel Tank\n\n**Style:** Manx-style cafe racer tank\n**Capacity:** 12-14 liters\n**Material:** 1.2mm mild steel sheet\n\n### Steps\n1. Shape top and bottom halves over buck\n2. Weld seam (continuous TIG)\n3. Add internal baffles\n4. Fit petcock bung and fuel sender\n5. Pressure test at 5 PSI\n6. Seal interior with POR-15\n\n### Petcock\nPingel hi-flow with reserve`)

      t('Jet carburetors for pod filters', s2)
      t('Install fuel lines and petcock', s2)

      // === Scope 3: Electrical & Wiring (risky) ===
      const s3 = scopeIds[3]
      const t13 = t('Design wiring harness schematic', s3)
      detail(t13, `## Wiring Harness Design\n\n### Circuits Required\n- Ignition (CDI/points → coils → plugs)\n- Charging (stator → reg/rec → battery)\n- Lighting (headlight, tail, indicators)\n- Instrumentation (speedo, tach, idiot lights)\n- Horn, kill switch, starter\n\n### Key Decisions\n- **Keep kickstart only?** Eliminates starter motor circuit\n- **LED conversion?** Lower draw, allows smaller battery\n- **Motogadget m-Unit?** Clean wiring but $300\n\n### Wire Spec\nUse automotive TXL wire throughout (thin wall, heat resistant)`)

      t('Build custom wiring harness', s3)
      t('Solder and heat-shrink all connections', s3)
      t('Route and secure with braided loom', s3)

      const t15 = t('Install Motogadget m-Unit Blue', s3)
      detail(t15, `## m-Unit Blue Installation\n\n**What:** Motogadget m-Unit Blue — digital control unit replacing fuse box and most relays.\n\n### Wiring\n- 1 power input from battery\n- 8 switched outputs (programmable)\n- Bluetooth config via app\n\n### Advantages\n- Eliminates ~60% of wiring\n- Programmable logic (e.g., brake light flash pattern)\n- CAN-bus ready for Motogadget gauges`)

      t('Install LED lighting kit', s3)

      // === Scope 4: Suspension & Wheels ===
      const s4 = scopeIds[4]
      const t17 = t('Rebuild front forks with progressive springs', s4)
      detail(t17, `## Front Fork Rebuild\n\n### Parts\n- Progressive fork springs (Race Tech)\n- Fork seals and dust covers\n- Fork oil (15W, 170mm from top)\n- New bushings\n\n### Upgrades\n- Emulators if using damper rod forks (highly recommended)\n- Billet fork caps (aesthetic)\n\n### Procedure\n1. Disassemble, clean all parts\n2. Inspect stanchions for pitting\n3. Install new bushings and seals\n4. Set spring preload\n5. Fill with measured oil`)

      t('Install rear shocks (Hagon or YSS)', s4)
      const t19 = t('Lace and true new wheel rims', s4)
      detail(t19, `## Wheel Build\n\n**Rims:** Sun aluminum 36-hole\n- Front: 19" x 2.15"\n- Rear: 18" x 2.50"\n\n**Spokes:** Stainless steel, custom length from Buchanan's\n\n### Lacing Pattern\nCross-3 pattern (standard for street)\n\n### Truing\n- Radial runout: < 0.5mm\n- Lateral runout: < 0.5mm\n- Even spoke tension (check with tensiometer)`)

      t('Mount and balance tires', s4)

      // === Scope 5: Brakes ===
      const s5 = scopeIds[5]
      t('Rebuild front brake caliper', s5)
      const t22 = t('Upgrade to braided stainless brake lines', s5)
      detail(t22, `## Brake Line Upgrade\n\n**Why:** OEM rubber lines expand under pressure → spongy feel.\n\n### Parts\n- Goodridge braided stainless lines (front + rear)\n- New banjo bolts and copper crush washers\n- DOT 4 brake fluid\n\n### Procedure\n1. Remove old lines\n2. Route new lines (check for clearance at full lock)\n3. Bleed system — start at furthest caliper\n4. Check for leaks under sustained pressure`)

      t('Replace rear brake shoes', s5)
      t('Bleed entire brake system', s5)

      // === Scope 6: Drivetrain ===
      const s6 = scopeIds[6]
      const t25 = t('Replace chain and sprockets (520 conversion)', s6)
      detail(t25, `## 520 Chain Conversion\n\n**Why:** Lighter than stock 530, less rotating mass, better acceleration feel.\n\n### Parts\n- Front sprocket: 16T (Sunstar steel)\n- Rear sprocket: 36T (Sunstar aluminum)\n- Chain: DID 520 ERV7 X-ring, 110 links\n\n### Gearing Change\nStock: 17/39 (2.294)\nNew: 16/36 (2.250) — slightly taller for highway comfort\n\n### Install Notes\n- Check chain alignment with straight-edge\n- Slack: 25-30mm at tightest point`)

      t('Rebuild clutch with heavy-duty springs', s6)
      t('Adjust and lubricate throttle cables', s6)

      // === Scope 7: Body & Paint ===
      const s7 = scopeIds[7]
      t('Sand and prep all body panels', s7)
      const t29 = t('Apply primer and base coat', s7)
      detail(t29, `## Paint Process\n\n### Color Scheme\n**Primary:** Deep olive green metallic\n**Accent:** Cream pinstripe\n**Clear:** 2K urethane (3 coats)\n\n### Steps\n1. Epoxy primer (2 coats)\n2. Block sand 400 grit\n3. Sealer\n4. Base coat (3-4 coats)\n5. Pinstripe by hand\n6. Clear coat (3 coats)\n7. Wet sand 1500 → 2000 → buff\n\n### Timeline\nAllow 1 week minimum for full cure before assembly`)

      const t30 = t('Upholster custom seat pan', s7)
      detail(t30, `## Seat Upholstery\n\n### Materials\n- Seat pan: fiberglass (already fabricated)\n- Foam: 2" high-density, shaped with electric carving knife\n- Cover: black leather (marine grade)\n\n### Style\nFlat cafe racer profile with subtle hump at rear.\nDiamond stitch pattern on top surface.\n\n### Attachment\nVelcro + rear cowl latch for easy removal`)

      // === Scope 8: Final Assembly ===
      const s8 = scopeIds[8]
      t('Mount engine in frame', s8)
      t('Install all systems and connect wiring', s8)
      t('Fill fluids (oil, coolant, brake, fuel)', s8)
      t('Adjust all cables and controls', s8)

      // === Scope 9: Testing & QA ===
      const s9 = scopeIds[9]
      const t35 = t('Static systems check (electrics, lights, brakes)', s9)
      detail(t35, `## Pre-Ride Systems Check\n\n### Electrical\n- [ ] Headlight hi/lo beam\n- [ ] Tail light and brake light (front + rear lever)\n- [ ] Turn indicators all 4 corners\n- [ ] Horn\n- [ ] Neutral light\n- [ ] Oil pressure light\n- [ ] Kill switch cuts engine\n\n### Brakes\n- [ ] Front lever firm, no sponge\n- [ ] Rear pedal firm\n- [ ] No leaks at any fitting\n\n### Fluids\n- [ ] Oil level correct on sight glass\n- [ ] No fuel leaks at petcock/carb joints\n- [ ] Coolant level (if applicable)`)

      t('First start and idle tuning', s9)
      const t37 = t('Break-in ride (500 miles, vary RPM)', s9)
      detail(t37, `## Break-In Protocol\n\n**Total:** 500 miles before first oil change\n\n### Phase 1 (0-50 miles)\n- Gentle riding, no WOT\n- Vary RPM constantly (don't cruise at one speed)\n- Max 5000 RPM\n\n### Phase 2 (50-200 miles)\n- Gradually increase load\n- Max 6500 RPM\n- Some moderate acceleration runs\n\n### Phase 3 (200-500 miles)\n- Near-normal riding\n- A few full-throttle pulls in each gear\n- Check for leaks after each ride\n\n### After 500 Miles\n- Change oil and filter\n- Re-torque head bolts\n- Adjust valve clearances\n- Check all fasteners`)

      t('Final inspection and road registration', s9)

      // === Dump tasks (unsorted) ===
      t('Research vintage headlight options (Bates-style vs. Hella)', null)
      t('Order replacement gasket set', null)
      t('Look into phone mount / USB charger', null)
      t('Get frame powder-coated (satin black)?', null)
      t('Budget review — track spend vs. estimate', null)
    })
  }

  function getProvider() {
    return provider
  }

  function getYDoc() {
    return ydoc
  }

  return {
    tasks,
    scopes,
    peerCount,
    getProvider,
    getYDoc,
    addTask,
    updateTaskText,
    moveTask,
    reorderTask,
    reorderTasks,
    deleteTask,
    renameScope,
    toggleRisk,
    deleteScope,
    addBlocker,
    removeBlocker,
    addScope,
    reorderScopes,
    autoSortScopes,
    seedDemo,
  }
}
