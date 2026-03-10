import { ref, watch, onUnmounted, type Ref } from 'vue'
import * as Y from 'yjs'
import { WebrtcProvider } from 'y-webrtc'
import type { Task, Scope, Dependency } from '@/types'

const MAX_SCOPES = 10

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
  const dependencies = ref<Dependency[]>([])
  const peerCount = ref(0)

  let ydoc: Y.Doc | null = null
  let provider: WebrtcProvider | null = null
  let yTasks: Y.Array<any> | null = null
  let yScopes: Y.Array<any> | null = null
  let yDeps: Y.Array<any> | null = null

  const STORAGE_KEY = () => `kickoff-${roomId.value}`

  function syncFromYjs() {
    if (!yTasks || !yScopes || !yDeps || !ydoc) return
    tasks.value = yTasks.toArray()
    scopes.value = yScopes.toArray()
    dependencies.value = yDeps.toArray()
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
    yDeps = ydoc.getArray('dependencies')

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
    yDeps.observe(syncFromYjs)
    syncFromYjs()

    // Ensure exactly 10 scope dropzones exist
    if (yScopes.length === 0) {
      ydoc.transact(() => {
        for (let i = 0; i < MAX_SCOPES; i++) {
          yScopes!.push([{ id: uid(), name: '', risky: false }])
        }
      })
    }

    provider = new WebrtcProvider(`kickoff-${roomId.value}`, ydoc, {
      signaling: ['wss://signaling.yjs.dev'],
    })

    provider.awareness.on('change', () => {
      peerCount.value = provider!.awareness.getStates().size
    })
    peerCount.value = provider.awareness.getStates().size
  }

  function cleanup() {
    provider?.destroy()
    ydoc?.destroy()
    provider = null
    ydoc = null
    yTasks = null
    yScopes = null
    yDeps = null
  }

  watch(roomId, (val) => {
    if (val) init()
  }, { immediate: true })

  onUnmounted(cleanup)

  // --- Task operations ---

  function addTask(text: string, scopeId: string | null = null, parentId: string | null = null) {
    if (!yTasks) return
    const task: Task = { id: uid(), text, parentId, scopeId }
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
      const toDelete = new Set<string>([taskId])
      let changed = true
      while (changed) {
        changed = false
        for (let i = 0; i < yTasks!.length; i++) {
          const t = yTasks!.get(i)
          if (t.parentId && toDelete.has(t.parentId) && !toDelete.has(t.id)) {
            toDelete.add(t.id)
            changed = true
          }
        }
      }
      for (let i = yTasks!.length - 1; i >= 0; i--) {
        if (toDelete.has(yTasks!.get(i).id)) {
          yTasks!.delete(i, 1)
        }
      }
    })
  }

  function nestTask(taskId: string, parentId: string | null) {
    if (!yTasks || !ydoc) return
    ydoc.transact(() => {
      for (let i = 0; i < yTasks!.length; i++) {
        const t = yTasks!.get(i)
        if (t.id === taskId) {
          yTasks!.delete(i, 1)
          yTasks!.insert(i, [{ ...t, parentId }])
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
    if (!yScopes || !yTasks || !yDeps || !ydoc) return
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
      for (let i = yDeps!.length - 1; i >= 0; i--) {
        const d = yDeps!.get(i)
        if (d.fromScopeId === scopeId || d.toScopeId === scopeId) {
          yDeps!.delete(i, 1)
        }
      }
    })
  }

  // --- Dependency operations ---

  function addDependency(fromScopeId: string, toScopeId: string) {
    if (!yDeps || !ydoc) return
    if (fromScopeId === toScopeId) return
    for (let i = 0; i < yDeps.length; i++) {
      const d = yDeps.get(i)
      if (d.fromScopeId === fromScopeId && d.toScopeId === toScopeId) return
    }
    yDeps.push([{ fromScopeId, toScopeId }])
  }

  function removeDependency(fromScopeId: string, toScopeId: string) {
    if (!yDeps || !ydoc) return
    ydoc.transact(() => {
      for (let i = yDeps!.length - 1; i >= 0; i--) {
        const d = yDeps!.get(i)
        if (d.fromScopeId === fromScopeId && d.toScopeId === toScopeId) {
          yDeps!.delete(i, 1)
        }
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
    if (!yTasks || !yScopes || !yDeps || !ydoc) return

    ydoc.transact(() => {
      // Clear existing data
      yTasks!.delete(0, yTasks!.length)
      yDeps!.delete(0, yDeps!.length)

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
      for (let i = 0; i < yScopes!.length && i < scopeNames.length; i++) {
        const s = yScopes!.get(i)
        yScopes!.delete(i, 1)
        yScopes!.insert(i, [{ ...s, name: scopeNames[i], risky: i === 1 || i === 3 }])
      }

      const scopeIds = Array.from({ length: yScopes!.length }, (_, i) => yScopes!.get(i).id)

      // Helper to create a task and return its ID
      const t = (text: string, scopeId: string | null, parentId: string | null = null): string => {
        const id = uid()
        yTasks!.push([{ id, text, parentId, scopeId }])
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
      const t3a = t('Tack-weld jig setup', s0, t3)
      const t3b = t('Final TIG weld all joints', s0, t3)
      detail(t3, `## Frame Welding\n\nAssemble and weld the complete frame.\n\n### Process\n1. Build welding jig from plans\n2. Tack all joints in jig\n3. Check alignment with laser\n4. Final TIG weld (ER70S-2 filler)\n5. Post-weld heat treatment\n\n### Testing\n- Magnetic particle inspection on critical joints\n- Dimensional check against CAD model (±1mm tolerance)`)

      const t4 = t('Fabricate subframe and seat mounts', s0)

      // === Scope 1: Engine Build (risky) ===
      const s1 = scopeIds[1]
      const t5 = t('Disassemble and inspect donor engine', s1)
      detail(t5, `## Engine Teardown & Inspection\n\n**Donor:** Honda CB550 engine\n\n### Inspection Checklist\n- [ ] Cylinder bore measurement (check for ovality)\n- [ ] Crankshaft runout\n- [ ] Cam chain stretch\n- [ ] Valve seat condition\n- [ ] Transmission gear dogs\n- [ ] Clutch basket and plates\n\n### Decision Point\nIf bore is >0.05mm over spec, cylinders need reboring → adds $400 and 2 weeks.`)

      const t6 = t('Rebore cylinders and fit new pistons', s1)
      detail(t6, `## Cylinder Reboring\n\nRebore to first oversize (+0.25mm).\n\n### Parts\n- Wiseco forged pistons (10.5:1 compression)\n- New ring set\n- Honing stones\n\n### Procedure\n1. Machine shop rebore to 58.75mm\n2. Plateau hone crosshatch at 45°\n3. Measure piston-to-wall clearance (0.04-0.06mm)\n4. Fit rings, check end gap (0.25-0.35mm)`)

      const t7 = t('Rebuild cylinder head', s1)
      const t7a = t('Lap valves and replace seals', s1, t7)
      const t7b = t('Port and polish intake runners', s1, t7)
      const t7c = t('Set valve clearances', s1, t7)

      const t8 = t('Reassemble bottom end with new bearings', s1)

      // === Scope 2: Fuel System ===
      const s2 = scopeIds[2]
      const t9 = t('Select and purchase carburetors', s2)
      detail(t9, `## Carburetor Selection\n\n**Options:**\n1. **Keihin CR29** — race-proven, excellent throttle response, $800/set\n2. **Mikuni VM26** — budget option, good performance, $350/set\n3. **OEM refurbished** — cheapest, adequate, $150/set\n\n### Recommendation\nGo with Mikuni VM26 — best value for a street build. CR29 is overkill unless we plan track days.\n\n### Also Needed\n- Pod air filters (K&N style)\n- Intake manifold boots\n- Throttle cable set`)

      const t10 = t('Fabricate custom fuel tank', s2)
      detail(t10, `## Custom Fuel Tank\n\n**Style:** Manx-style cafe racer tank\n**Capacity:** 12-14 liters\n**Material:** 1.2mm mild steel sheet\n\n### Steps\n1. Shape top and bottom halves over buck\n2. Weld seam (continuous TIG)\n3. Add internal baffles\n4. Fit petcock bung and fuel sender\n5. Pressure test at 5 PSI\n6. Seal interior with POR-15\n\n### Petcock\nPingel hi-flow with reserve`)

      const t11 = t('Jet carburetors for pod filters', s2)
      const t12 = t('Install fuel lines and petcock', s2)

      // === Scope 3: Electrical & Wiring (risky) ===
      const s3 = scopeIds[3]
      const t13 = t('Design wiring harness schematic', s3)
      detail(t13, `## Wiring Harness Design\n\n### Circuits Required\n- Ignition (CDI/points → coils → plugs)\n- Charging (stator → reg/rec → battery)\n- Lighting (headlight, tail, indicators)\n- Instrumentation (speedo, tach, idiot lights)\n- Horn, kill switch, starter\n\n### Key Decisions\n- **Keep kickstart only?** Eliminates starter motor circuit\n- **LED conversion?** Lower draw, allows smaller battery\n- **Motogadget m-Unit?** Clean wiring but $300\n\n### Wire Spec\nUse automotive TXL wire throughout (thin wall, heat resistant)`)

      const t14 = t('Build custom wiring harness', s3)
      const t14a = t('Solder and heat-shrink all connections', s3, t14)
      const t14b = t('Route and secure with braided loom', s3, t14)

      const t15 = t('Install Motogadget m-Unit Blue', s3)
      detail(t15, `## m-Unit Blue Installation\n\n**What:** Motogadget m-Unit Blue — digital control unit replacing fuse box and most relays.\n\n### Wiring\n- 1 power input from battery\n- 8 switched outputs (programmable)\n- Bluetooth config via app\n\n### Advantages\n- Eliminates ~60% of wiring\n- Programmable logic (e.g., brake light flash pattern)\n- CAN-bus ready for Motogadget gauges`)

      const t16 = t('Install LED lighting kit', s3)

      // === Scope 4: Suspension & Wheels ===
      const s4 = scopeIds[4]
      const t17 = t('Rebuild front forks with progressive springs', s4)
      detail(t17, `## Front Fork Rebuild\n\n### Parts\n- Progressive fork springs (Race Tech)\n- Fork seals and dust covers\n- Fork oil (15W, 170mm from top)\n- New bushings\n\n### Upgrades\n- Emulators if using damper rod forks (highly recommended)\n- Billet fork caps (aesthetic)\n\n### Procedure\n1. Disassemble, clean all parts\n2. Inspect stanchions for pitting\n3. Install new bushings and seals\n4. Set spring preload\n5. Fill with measured oil`)

      const t18 = t('Install rear shocks (Hagon or YSS)', s4)
      const t19 = t('Lace and true new wheel rims', s4)
      detail(t19, `## Wheel Build\n\n**Rims:** Sun aluminum 36-hole\n- Front: 19" x 2.15"\n- Rear: 18" x 2.50"\n\n**Spokes:** Stainless steel, custom length from Buchanan's\n\n### Lacing Pattern\nCross-3 pattern (standard for street)\n\n### Truing\n- Radial runout: < 0.5mm\n- Lateral runout: < 0.5mm\n- Even spoke tension (check with tensiometer)`)

      const t20 = t('Mount and balance tires', s4)

      // === Scope 5: Brakes ===
      const s5 = scopeIds[5]
      const t21 = t('Rebuild front brake caliper', s5)
      const t22 = t('Upgrade to braided stainless brake lines', s5)
      detail(t22, `## Brake Line Upgrade\n\n**Why:** OEM rubber lines expand under pressure → spongy feel.\n\n### Parts\n- Goodridge braided stainless lines (front + rear)\n- New banjo bolts and copper crush washers\n- DOT 4 brake fluid\n\n### Procedure\n1. Remove old lines\n2. Route new lines (check for clearance at full lock)\n3. Bleed system — start at furthest caliper\n4. Check for leaks under sustained pressure`)

      const t23 = t('Replace rear brake shoes', s5)
      const t24 = t('Bleed entire brake system', s5)

      // === Scope 6: Drivetrain ===
      const s6 = scopeIds[6]
      const t25 = t('Replace chain and sprockets (520 conversion)', s6)
      detail(t25, `## 520 Chain Conversion\n\n**Why:** Lighter than stock 530, less rotating mass, better acceleration feel.\n\n### Parts\n- Front sprocket: 16T (Sunstar steel)\n- Rear sprocket: 36T (Sunstar aluminum)\n- Chain: DID 520 ERV7 X-ring, 110 links\n\n### Gearing Change\nStock: 17/39 (2.294)\nNew: 16/36 (2.250) — slightly taller for highway comfort\n\n### Install Notes\n- Check chain alignment with straight-edge\n- Slack: 25-30mm at tightest point`)

      const t26 = t('Rebuild clutch with heavy-duty springs', s6)
      const t27 = t('Adjust and lubricate throttle cables', s6)

      // === Scope 7: Body & Paint ===
      const s7 = scopeIds[7]
      const t28 = t('Sand and prep all body panels', s7)
      const t29 = t('Apply primer and base coat', s7)
      detail(t29, `## Paint Process\n\n### Color Scheme\n**Primary:** Deep olive green metallic\n**Accent:** Cream pinstripe\n**Clear:** 2K urethane (3 coats)\n\n### Steps\n1. Epoxy primer (2 coats)\n2. Block sand 400 grit\n3. Sealer\n4. Base coat (3-4 coats)\n5. Pinstripe by hand\n6. Clear coat (3 coats)\n7. Wet sand 1500 → 2000 → buff\n\n### Timeline\nAllow 1 week minimum for full cure before assembly`)

      const t30 = t('Upholster custom seat pan', s7)
      detail(t30, `## Seat Upholstery\n\n### Materials\n- Seat pan: fiberglass (already fabricated)\n- Foam: 2" high-density, shaped with electric carving knife\n- Cover: black leather (marine grade)\n\n### Style\nFlat cafe racer profile with subtle hump at rear.\nDiamond stitch pattern on top surface.\n\n### Attachment\nVelcro + rear cowl latch for easy removal`)

      // === Scope 8: Final Assembly ===
      const s8 = scopeIds[8]
      const t31 = t('Mount engine in frame', s8)
      const t32 = t('Install all systems and connect wiring', s8)
      const t33 = t('Fill fluids (oil, coolant, brake, fuel)', s8)
      const t34 = t('Adjust all cables and controls', s8)

      // === Scope 9: Testing & QA ===
      const s9 = scopeIds[9]
      const t35 = t('Static systems check (electrics, lights, brakes)', s9)
      detail(t35, `## Pre-Ride Systems Check\n\n### Electrical\n- [ ] Headlight hi/lo beam\n- [ ] Tail light and brake light (front + rear lever)\n- [ ] Turn indicators all 4 corners\n- [ ] Horn\n- [ ] Neutral light\n- [ ] Oil pressure light\n- [ ] Kill switch cuts engine\n\n### Brakes\n- [ ] Front lever firm, no sponge\n- [ ] Rear pedal firm\n- [ ] No leaks at any fitting\n\n### Fluids\n- [ ] Oil level correct on sight glass\n- [ ] No fuel leaks at petcock/carb joints\n- [ ] Coolant level (if applicable)`)

      const t36 = t('First start and idle tuning', s9)
      const t37 = t('Break-in ride (500 miles, vary RPM)', s9)
      detail(t37, `## Break-In Protocol\n\n**Total:** 500 miles before first oil change\n\n### Phase 1 (0-50 miles)\n- Gentle riding, no WOT\n- Vary RPM constantly (don't cruise at one speed)\n- Max 5000 RPM\n\n### Phase 2 (50-200 miles)\n- Gradually increase load\n- Max 6500 RPM\n- Some moderate acceleration runs\n\n### Phase 3 (200-500 miles)\n- Near-normal riding\n- A few full-throttle pulls in each gear\n- Check for leaks after each ride\n\n### After 500 Miles\n- Change oil and filter\n- Re-torque head bolts\n- Adjust valve clearances\n- Check all fasteners`)

      const t38 = t('Final inspection and road registration', s9)

      // === Dump tasks (unsorted) ===
      t('Research vintage headlight options (Bates-style vs. Hella)', null)
      t('Order replacement gasket set', null)
      t('Look into phone mount / USB charger', null)
      t('Get frame powder-coated (satin black)?', null)
      t('Budget review — track spend vs. estimate', null)

      // === Dependencies ===
      // Frame must be done before engine can be mounted
      yDeps!.push([{ fromScopeId: s0, toScopeId: s8 }])
      // Engine must be built before final assembly
      yDeps!.push([{ fromScopeId: s1, toScopeId: s8 }])
      // Fuel system depends on engine
      yDeps!.push([{ fromScopeId: s1, toScopeId: s2 }])
      // Electrical depends on frame
      yDeps!.push([{ fromScopeId: s0, toScopeId: s3 }])
      // Suspension depends on frame
      yDeps!.push([{ fromScopeId: s0, toScopeId: s4 }])
      // Brakes depend on suspension/wheels
      yDeps!.push([{ fromScopeId: s4, toScopeId: s5 }])
      // Drivetrain depends on engine
      yDeps!.push([{ fromScopeId: s1, toScopeId: s6 }])
      // Body & paint can happen in parallel but before final assembly
      yDeps!.push([{ fromScopeId: s7, toScopeId: s8 }])
      // Final assembly before testing
      yDeps!.push([{ fromScopeId: s8, toScopeId: s9 }])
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
    dependencies,
    peerCount,
    getProvider,
    getYDoc,
    addTask,
    updateTaskText,
    moveTask,
    reorderTask,
    deleteTask,
    nestTask,
    renameScope,
    toggleRisk,
    deleteScope,
    addDependency,
    removeDependency,
    seedDemo,
  }
}
