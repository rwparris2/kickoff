import { useState, useEffect, useRef, useCallback } from "react";

// Catppuccin Latte (light) and Frappé (dark) palettes
const catppuccin = {
  latte: {
    rosewater: "#dc8a78", flamingo: "#dd7878", pink: "#ea76cb", mauve: "#8839ef",
    red: "#d20f39", maroon: "#e64553", peach: "#fe640b", yellow: "#df8e1d",
    green: "#40a02b", teal: "#179299", sky: "#04a5e5", sapphire: "#209fb5",
    blue: "#1e66f5", lavender: "#7287fd",
    text: "#4c4f69", subtext1: "#5c5f77", subtext0: "#6c6f85",
    overlay2: "#7c7f93", overlay1: "#8c8fa1", overlay0: "#9ca0b0",
    surface2: "#acb0be", surface1: "#bcc0cc", surface0: "#ccd0da",
    base: "#eff1f5", mantle: "#e6e9ef", crust: "#dce0e8",
  },
  frappe: {
    rosewater: "#f2d5cf", flamingo: "#eebebe", pink: "#f4b8e4", mauve: "#ca9ee6",
    red: "#e78284", maroon: "#ea999c", peach: "#ef9f76", yellow: "#e5c890",
    green: "#a6d189", teal: "#81c8be", sky: "#99d1db", sapphire: "#85c1dc",
    blue: "#8caaee", lavender: "#babbf1",
    text: "#c6d0f5", subtext1: "#b5bfe2", subtext0: "#a5adce",
    overlay2: "#949cbb", overlay1: "#838ba7", overlay0: "#737994",
    surface2: "#626880", surface1: "#51576d", surface0: "#414559",
    base: "#303446", mantle: "#292c3c", crust: "#232634",
  },
};

const PHASES = [
  { id: "dump", label: "Dump", icon: "↓", desc: "Get everything out of your head" },
  { id: "group", label: "Group", icon: "◫", desc: "Drag tasks into unnamed boxes" },
  { id: "name", label: "Name", icon: "Aa", desc: "Name the scopes you created" },
  { id: "flag", label: "Flag", icon: "⚑", desc: "Which scopes have unknowns?" },
  { id: "sequence", label: "Sequence", icon: "→", desc: "Draw arrows, pick a starting point" },
];

const DEMO_TASKS = [
  "Design frame geometry in CAD",
  "Source steel tubing (4130 chromoly)",
  "Weld main frame",
  "Disassemble and inspect donor engine",
  "Rebore cylinders and fit new pistons",
  "Rebuild cylinder head",
  "Select and purchase carburetors",
  "Fabricate custom fuel tank",
  "Design wiring harness schematic",
  "Build custom wiring harness",
  "Rebuild front forks with progressive springs",
  "Install rear shocks",
  "Lace and true new wheel rims",
  "Rebuild front brake caliper",
  "Upgrade to braided stainless brake lines",
  "Replace chain and sprockets (530 conversion)",
  "Rebuild clutch with heavy-duty springs",
  "Sand and prep all body panels",
  "Apply primer and base coat",
  "Mount engine in frame",
  "Install all systems and connect wiring",
  "Static systems check",
  "First start and idle tuning",
];

const SCOPED_DEMO = {
  scopes: [
    { name: "Frame & Chassis", tasks: ["Design frame geometry in CAD", "Source steel tubing (4130 chromoly)", "Weld main frame"], risky: false },
    { name: "Engine Build", tasks: ["Disassemble and inspect donor engine", "Rebore cylinders and fit new pistons", "Rebuild cylinder head"], risky: true },
    { name: "Fuel System", tasks: ["Select and purchase carburetors", "Fabricate custom fuel tank"], risky: true },
    { name: "Electrical & Wiring", tasks: ["Design wiring harness schematic", "Build custom wiring harness"], risky: false },
    { name: "Suspension & Wheels", tasks: ["Rebuild front forks with progressive springs", "Install rear shocks", "Lace and true new wheel rims"], risky: false },
    { name: "Brakes", tasks: ["Rebuild front brake caliper", "Upgrade to braided stainless brake lines"], risky: false },
    { name: "Drivetrain", tasks: ["Replace chain and sprockets (530 conversion)", "Rebuild clutch with heavy-duty springs"], risky: false },
    { name: "Body & Paint", tasks: ["Sand and prep all body panels", "Apply primer and base coat"], risky: false },
    { name: "Final Assembly", tasks: ["Mount engine in frame", "Install all systems and connect wiring"], risky: false },
    { name: "Testing & QA", tasks: ["Static systems check", "First start and idle tuning"], risky: false },
  ],
  dump: ["Research vintage headlight options", "Order replacement gasket set", "Budget review — track spend vs. estimate"],
};

const ARROWS_DEMO = [
  { from: 0, to: 8 }, // Frame -> Final Assembly
  { from: 1, to: 8 }, // Engine -> Final Assembly
  { from: 2, to: 1 }, // Fuel -> Engine
  { from: 3, to: 8 }, // Electrical -> Final Assembly
  { from: 4, to: 8 }, // Suspension -> Final Assembly
  { from: 5, to: 8 }, // Brakes -> Final Assembly
  { from: 6, to: 8 }, // Drivetrain -> Final Assembly
  { from: 8, to: 9 }, // Final Assembly -> Testing
];

// Distinct accent colors per scope index for arrow color-coding (by source)
const SCOPE_ACCENT_KEYS = [
  "blue",       // 0 Frame & Chassis
  "red",        // 1 Engine Build
  "peach",      // 2 Fuel System
  "mauve",      // 3 Electrical & Wiring
  "teal",       // 4 Suspension & Wheels
  "pink",       // 5 Brakes
  "yellow",     // 6 Drivetrain
  "flamingo",   // 7 Body & Paint
  "sapphire",   // 8 Final Assembly
  "green",      // 9 Testing & QA
];

export default function KickoffMockup() {
  const [phase, setPhase] = useState(0);
  const [theme, setTheme] = useState("latte");
  const [dumpTasks, setDumpTasks] = useState([]);
  const [typingIndex, setTypingIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [scopeBoxes, setScopeBoxes] = useState(Array(10).fill(null).map(() => ({ tasks: [], name: "" })));
  const [showDetail, setShowDetail] = useState(null);
  const [hoveredScope, setHoveredScope] = useState(null);
  const scopeRefs = useRef([]);
  const boardRef = useRef(null);
  const c = catppuccin[theme];

  const phaseId = PHASES[phase].id;

  // Auto-animate dump tasks appearing in dump phase
  useEffect(() => {
    if (phaseId === "dump" && typingIndex < DEMO_TASKS.length) {
      const delay = typingIndex === 0 ? 400 : 150 + Math.random() * 250;
      const timer = setTimeout(() => {
        setDumpTasks(prev => [...prev, DEMO_TASKS[typingIndex]]);
        setTypingIndex(prev => prev + 1);
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [phaseId, typingIndex]);

  // Transition to grouped state
  useEffect(() => {
    if (phaseId === "group") {
      setDumpTasks(SCOPED_DEMO.dump);
      setScopeBoxes(SCOPED_DEMO.scopes.map(s => ({ tasks: s.tasks, name: "", risky: false })));
    } else if (phaseId === "name") {
      setScopeBoxes(SCOPED_DEMO.scopes.map(s => ({ tasks: s.tasks, name: s.name, risky: false })));
    } else if (phaseId === "flag") {
      setScopeBoxes(SCOPED_DEMO.scopes.map(s => ({ tasks: s.tasks, name: s.name, risky: s.risky })));
    } else if (phaseId === "sequence") {
      setScopeBoxes(SCOPED_DEMO.scopes.map(s => ({ tasks: s.tasks, name: s.name, risky: s.risky })));
    } else if (phaseId === "dump") {
      setScopeBoxes(Array(10).fill(null).map(() => ({ tasks: [], name: "", risky: false })));
      setDumpTasks([]);
      setTypingIndex(0);
    }
  }, [phaseId]);

  const usedScopes = scopeBoxes.filter(s => s.tasks.length > 0).length;
  const emptyScopes = 10 - usedScopes;

  // Calculate arrow positions for sequence phase
  const getArrowPaths = useCallback(() => {
    if (phaseId !== "sequence" || !boardRef.current) return [];
    const paths = [];
    const boardRect = boardRef.current.getBoundingClientRect();
    ARROWS_DEMO.forEach(({ from, to }) => {
      const fromEl = scopeRefs.current[from];
      const toEl = scopeRefs.current[to];
      if (fromEl && toEl) {
        const fRect = fromEl.getBoundingClientRect();
        const tRect = toEl.getBoundingClientRect();
        const fx = fRect.left + fRect.width / 2 - boardRect.left;
        const fy = fRect.top + fRect.height / 2 - boardRect.top;
        const tx = tRect.left + tRect.width / 2 - boardRect.left;
        const ty = tRect.top + tRect.height / 2 - boardRect.top;
        paths.push({ fx, fy, tx, ty, from, to });
      }
    });
    return paths;
  }, [phaseId]);

  const [arrows, setArrows] = useState([]);
  useEffect(() => {
    if (phaseId === "sequence") {
      const timer = setTimeout(() => setArrows(getArrowPaths()), 100);
      return () => clearTimeout(timer);
    } else {
      setArrows([]);
    }
  }, [phaseId, getArrowPaths]);

  // Scope grid sizing based on phase
  const dumpWidth = phaseId === "dump" ? "45%" : "180px";
  const scopeGridFlex = phaseId === "dump" ? "1" : "1";

  return (
    <div style={{
      fontFamily: "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace",
      background: c.base,
      color: c.text,
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
    }}>
      {/* Top Bar */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 20px",
        borderBottom: `1px solid ${c.surface0}`,
        background: c.mantle,
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.5px", color: c.text }}>
            Kickoff
          </span>
          <span style={{
            fontSize: 11,
            color: c.overlay1,
            background: c.surface0,
            padding: "2px 8px",
            borderRadius: 4,
          }}>
            Café Racer Build — Cycle 4
          </span>
        </div>

        {/* Phase Stepper */}
        <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
          {PHASES.map((p, i) => {
            const isActive = i === phase;
            const isPast = i < phase;
            const isFuture = i > phase;
            return (
              <div key={p.id} style={{ display: "flex", alignItems: "center" }}>
                <button
                  onClick={() => setPhase(i)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 14px",
                    border: `1.5px solid ${isActive ? c.blue : isPast ? c.green : c.surface1}`,
                    borderRadius: 20,
                    background: isActive ? (theme === "latte" ? c.blue + "18" : c.blue + "25") : "transparent",
                    color: isActive ? c.blue : isPast ? c.green : c.overlay0,
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: isActive ? 700 : 500,
                    fontFamily: "inherit",
                    transition: "all 0.2s ease",
                    opacity: isFuture ? 0.5 : 1,
                  }}
                >
                  <span style={{ fontSize: 14 }}>{isPast ? "✓" : p.icon}</span>
                  <span>{p.label}</span>
                </button>
                {i < PHASES.length - 1 && (
                  <div style={{
                    width: 24,
                    height: 1.5,
                    background: isPast ? c.green : c.surface1,
                    margin: "0 2px",
                  }} />
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 11, color: c.overlay0 }}>1 peer</span>
          <button
            onClick={() => setTheme(theme === "latte" ? "frappe" : "latte")}
            style={{
              padding: "5px 10px",
              border: `1px solid ${c.surface1}`,
              borderRadius: 6,
              background: c.surface0,
              color: c.subtext0,
              cursor: "pointer",
              fontSize: 11,
              fontFamily: "inherit",
            }}
          >
            {theme === "latte" ? "☀ Light" : "☾ Dark"}
          </button>
          <button style={{
            padding: "5px 12px",
            border: `1px solid ${c.blue}`,
            borderRadius: 6,
            background: c.blue,
            color: theme === "latte" ? "#fff" : c.base,
            cursor: "pointer",
            fontSize: 11,
            fontFamily: "inherit",
            fontWeight: 600,
          }}>
            Share
          </button>
        </div>
      </div>

      {/* Phase Description Bar */}
      <div style={{
        padding: "8px 20px",
        background: theme === "latte" ? c.blue + "0a" : c.blue + "10",
        borderBottom: `1px solid ${c.surface0}`,
        display: "flex",
        alignItems: "center",
        gap: 8,
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 13, color: c.blue, fontWeight: 600 }}>
          {PHASES[phase].label}
        </span>
        <span style={{ fontSize: 12, color: c.subtext0 }}>
          — {PHASES[phase].desc}
        </span>
        {phaseId === "dump" && dumpTasks.length > 0 && (
          <span style={{ fontSize: 11, color: c.overlay0, marginLeft: "auto" }}>
            {dumpTasks.length} tasks dumped
          </span>
        )}
        {phaseId === "flag" && (
          <span style={{ fontSize: 11, color: c.red, marginLeft: "auto" }}>
            Click ⚑ on scopes with unknowns
          </span>
        )}
        {phaseId === "sequence" && (
          <span style={{ fontSize: 11, color: c.subtext0, marginLeft: "auto" }}>
            Hover a scope to trace its connections
          </span>
        )}
      </div>

      {/* Main Board */}
      <div ref={boardRef} style={{
        display: "flex",
        flex: 1,
        overflow: "hidden",
        position: "relative",
      }}>
        {/* Dump Column */}
        <div style={{
          width: dumpWidth,
          minWidth: phaseId === "dump" ? 360 : 160,
          maxWidth: phaseId === "dump" ? 600 : 220,
          borderRight: `1.5px solid ${c.surface0}`,
          display: "flex",
          flexDirection: "column",
          background: c.mantle,
          transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
          flexShrink: 0,
        }}>
          <div style={{
            padding: "16px 16px 8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: c.text }}>
              Dump
            </span>
            {dumpTasks.length > 0 && (
              <span style={{
                fontSize: 10,
                color: c.overlay0,
                background: c.surface0,
                padding: "1px 6px",
                borderRadius: 8,
              }}>
                {dumpTasks.length}
              </span>
            )}
          </div>

          {/* Input */}
          <div style={{ padding: "0 16px 12px" }}>
            <div style={{
              background: c.base,
              border: `1.5px solid ${phaseId === "dump" ? c.blue : c.surface1}`,
              borderRadius: 8,
              padding: "10px 12px",
              fontSize: 13,
              color: c.overlay1,
              transition: "border-color 0.2s",
            }}>
              {phaseId === "dump" ? (
                <span style={{ color: c.subtext0 }}>
                  Type a task and hit Enter...
                  <span style={{
                    display: "inline-block",
                    width: 2,
                    height: 14,
                    background: c.blue,
                    marginLeft: 2,
                    verticalAlign: "middle",
                    animation: "blink 1s step-end infinite",
                  }} />
                </span>
              ) : (
                <span style={{ color: c.overlay0, fontSize: 12 }}>+ Add task</span>
              )}
            </div>
          </div>

          {/* Coaching text for dump phase */}
          {phaseId === "dump" && dumpTasks.length === 0 && (
            <div style={{
              padding: "20px 16px",
              color: c.overlay0,
              fontSize: 12,
              lineHeight: 1.6,
              textAlign: "center",
            }}>
              <div style={{ fontSize: 28, marginBottom: 8, opacity: 0.4 }}>↓</div>
              Don't organize yet.<br />
              Just get everything out of your head.
            </div>
          )}

          {/* Task List */}
          <div style={{
            flex: 1,
            overflow: "auto",
            padding: "0 16px 16px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}>
            {dumpTasks.map((task, i) => (
              <div
                key={i}
                style={{
                  padding: "8px 10px",
                  background: c.base,
                  border: `1px solid ${c.surface0}`,
                  borderRadius: 6,
                  fontSize: 12,
                  color: c.text,
                  cursor: phaseId === "group" ? "grab" : "default",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  animation: phaseId === "dump" ? "slideIn 0.15s ease-out" : "none",
                  opacity: phaseId !== "dump" ? 0.7 : 1,
                }}
              >
                {phaseId === "group" && (
                  <span style={{ color: c.overlay0, fontSize: 10, cursor: "grab" }}>⠿</span>
                )}
                <span>{task}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Scope Grid Area */}
        <div style={{
          flex: 1,
          overflow: "auto",
          padding: phaseId === "dump" ? "16px" : "16px",
          position: "relative",
        }}>
          {/* SVG Arrows for sequence phase — color-coded by source scope */}
          {phaseId === "sequence" && arrows.length > 0 && (
            <svg style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              zIndex: 5,
            }}>
              <defs>
                {/* One arrowhead marker per source color */}
                {SCOPE_ACCENT_KEYS.map((key, idx) => (
                  <marker key={key} id={`arrow-${idx}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                    <polygon points="0 0, 8 3, 0 6" fill={c[key]} />
                  </marker>
                ))}
              </defs>
              {arrows.map((a, i) => {
                const arrowColor = c[SCOPE_ACCENT_KEYS[a.from]] || c.overlay1;
                const isHighlighted = hoveredScope === a.from || hoveredScope === a.to;
                const isDimmed = hoveredScope !== null && !isHighlighted;
                const dx = a.tx - a.fx;
                const dy = a.ty - a.fy;
                const cx1 = a.fx + dx * 0.3;
                const cy1 = a.fy;
                const cx2 = a.fx + dx * 0.7;
                const cy2 = a.ty;
                return (
                  <path
                    key={i}
                    d={`M ${a.fx} ${a.fy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${a.tx} ${a.ty}`}
                    fill="none"
                    stroke={arrowColor}
                    strokeWidth={isHighlighted ? 2.5 : 2}
                    strokeDasharray={isHighlighted ? "none" : "6,4"}
                    markerEnd={`url(#arrow-${a.from})`}
                    opacity={isDimmed ? 0.15 : isHighlighted ? 1 : 0.65}
                    style={{
                      transition: "opacity 0.2s, stroke-width 0.2s",
                      animation: `drawLine 0.5s ease-out ${i * 0.1}s both`,
                    }}
                  />
                );
              })}
            </svg>
          )}

          {phaseId === "dump" ? (
            /* Dump Phase: scope boxes as minimal targets */
            <div>
              <div style={{
                color: c.overlay0,
                fontSize: 11,
                marginBottom: 12,
                textTransform: "uppercase",
                letterSpacing: 1,
              }}>
                Scope targets — you'll use these next
              </div>
              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
              }}>
                {Array(10).fill(null).map((_, i) => (
                  <div key={i} style={{
                    width: 56,
                    height: 56,
                    borderRadius: 10,
                    border: `1.5px dashed ${c.surface1}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: c.surface2,
                    fontSize: 14,
                    fontWeight: 600,
                    opacity: 0.5,
                    transition: "all 0.2s",
                  }}>
                    {i + 1}
                  </div>
                ))}
              </div>
              <div style={{
                color: c.overlay0,
                fontSize: 11,
                marginTop: 16,
                fontStyle: "italic",
              }}>
                Finish dumping first. Then drag tasks into these boxes to group them.
              </div>
            </div>
          ) : (
            /* All other phases: full scope grid */
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 12,
              position: "relative",
              zIndex: 1,
            }}>
              {scopeBoxes.map((scope, i) => {
                const hasContent = scope.tasks.length > 0;
                const isCollapsed = !hasContent && phaseId !== "group";
                const isFlagged = scope.risky;
                const hasOutgoing = ARROWS_DEMO.some(a => a.from === i);
                const scopeAccent = c[SCOPE_ACCENT_KEYS[i]];

                if (isCollapsed && phaseId !== "group") return null;

                return (
                  <div
                    key={i}
                    ref={el => scopeRefs.current[i] = el}
                    onMouseEnter={() => setHoveredScope(i)}
                    onMouseLeave={() => setHoveredScope(null)}
                    style={{
                      background: c.base,
                      border: `1.5px solid ${
                        isFlagged ? c.red :
                        hoveredScope === i && phaseId === "group" ? c.blue :
                        phaseId === "sequence" && hasOutgoing ? scopeAccent + "80" :
                        c.surface0
                      }`,
                      borderRadius: 10,
                      padding: hasContent ? "0" : "20px",
                      minHeight: hasContent ? "auto" : 80,
                      display: "flex",
                      flexDirection: "column",
                      transition: "all 0.25s ease",
                      position: "relative",
                      boxShadow: isFlagged
                        ? `0 0 0 1px ${c.red}40, 0 2px 8px ${c.red}15`
                        : "none",
                    }}
                  >
                    {/* Scope Header */}
                    <div style={{
                      padding: "10px 12px 6px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      borderBottom: hasContent ? `1px solid ${c.surface0}` : "none",
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1 }}>
                        {/* Scope number */}
                        <span style={{
                          fontSize: 10,
                          color: c.overlay0,
                          fontWeight: 600,
                          width: 16,
                          textAlign: "center",
                        }}>
                          {i + 1}
                        </span>

                        {/* Name field */}
                        {scope.name ? (
                          <span style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: c.text,
                            animation: phaseId === "name" ? "fadeHighlight 0.5s ease" : "none",
                          }}>
                            {scope.name}
                          </span>
                        ) : hasContent && (phaseId === "name" || phaseId === "flag" || phaseId === "sequence") ? (
                          <span style={{
                            fontSize: 12,
                            color: c.blue,
                            fontStyle: "italic",
                            opacity: 0.7,
                          }}>
                            Name this scope...
                          </span>
                        ) : (
                          <span style={{
                            fontSize: 11,
                            color: c.overlay0,
                            opacity: 0.5,
                          }}>
                            {hasContent ? "" : "Drop tasks here"}
                          </span>
                        )}
                      </div>

                      {/* Action icons */}
                      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                        {phaseId === "sequence" && hasOutgoing && (
                          <span style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: scopeAccent,
                            display: "inline-block",
                            flexShrink: 0,
                          }} />
                        )}
                        {(phaseId === "flag" || phaseId === "sequence") && hasContent && (
                          <span style={{
                            fontSize: 13,
                            cursor: "pointer",
                            color: isFlagged ? c.red : c.surface2,
                            transition: "color 0.2s",
                          }}>
                            ⚑
                          </span>
                        )}
                        {phaseId === "sequence" && hasContent && (
                          <span style={{
                            fontSize: 11,
                            cursor: "pointer",
                            color: c.overlay0,
                          }}>
                            →
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Tasks in scope */}
                    {hasContent && (
                      <div style={{ padding: "6px 8px 8px", display: "flex", flexDirection: "column", gap: 3 }}>
                        {scope.tasks.map((task, ti) => (
                          <div
                            key={ti}
                            onClick={() => setShowDetail(showDetail === `${i}-${ti}` ? null : `${i}-${ti}`)}
                            style={{
                              padding: "5px 8px",
                              fontSize: 11,
                              color: c.subtext1,
                              background: c.mantle,
                              borderRadius: 4,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              transition: "background 0.15s",
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = c.surface0}
                            onMouseLeave={e => e.currentTarget.style.background = c.mantle}
                          >
                            <span style={{ opacity: 0.4, fontSize: 8 }}>◆</span>
                            <span style={{ flex: 1 }}>{task}</span>
                            <span style={{ opacity: 0.3, fontSize: 10 }}>≡</span>
                          </div>
                        ))}
                        <div style={{
                          padding: "4px 8px",
                          fontSize: 11,
                          color: c.overlay0,
                          cursor: "pointer",
                          opacity: 0.5,
                        }}>
                          + Add task...
                        </div>
                      </div>
                    )}

                    {/* Empty group phase drop target */}
                    {!hasContent && phaseId === "group" && (
                      <div style={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: c.surface2,
                        fontSize: 20,
                      }}>
                        +
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail Drawer */}
        {showDetail && (
          <div style={{
            width: 320,
            borderLeft: `1.5px solid ${c.surface0}`,
            background: c.mantle,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            animation: "slideInRight 0.2s ease-out",
          }}>
            <div style={{
              padding: "12px 16px",
              borderBottom: `1px solid ${c.surface0}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: c.text }}>
                {scopeBoxes[parseInt(showDetail.split("-")[0])]?.tasks[parseInt(showDetail.split("-")[1])] || "Task Detail"}
              </span>
              <button
                onClick={() => setShowDetail(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: c.overlay0,
                  cursor: "pointer",
                  fontSize: 16,
                  fontFamily: "inherit",
                }}
              >
                ×
              </button>
            </div>
            <div style={{
              flex: 1,
              padding: "16px",
              fontSize: 12,
              color: c.subtext0,
              lineHeight: 1.8,
            }}>
              <div style={{
                background: c.base,
                borderRadius: 8,
                padding: "16px",
                minHeight: 200,
                border: `1px solid ${c.surface0}`,
              }}>
                <span style={{ color: c.overlay0, fontStyle: "italic" }}>
                  Click to start writing notes, acceptance criteria, testing instructions...
                </span>
              </div>
              <div style={{
                marginTop: 12,
                fontSize: 10,
                color: c.overlay0,
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}>
                <span style={{ color: c.green }}>●</span> Collaborative — edits sync in real-time
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes blink {
          50% { opacity: 0; }
        }
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes fadeHighlight {
          0% { background: ${c.blue}30; }
          100% { background: transparent; }
        }
        @keyframes drawLine {
          from { stroke-dashoffset: 100; }
          to { stroke-dashoffset: 0; }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${c.surface1}; border-radius: 3px; }
      `}</style>
    </div>
  );
}