#!/usr/bin/env node
/**
 * Circuit-JSON (tscircuit) -> Netzliste im Schema von tools/ipc356_to_json.py (AP-04).
 *
 * Nutzung:
 *   node scripts/circuit_to_netlist.mjs dist/index/circuit.json -o dist/netlist.json
 *   node scripts/circuit_to_netlist.mjs dist/index/circuit.json --simple      # {"nets":{"NAME":["R1.1",...]}}
 *
 * Konnektivität = logische Netzliste (source_trace / source_net), NICHT das geroutete Kupfer.
 * Ob alles geroutet ist, prüft `tsci build` (pcb_port_not_connected_error / pcb_trace_missing_error).
 *
 * Regeln:
 *  - Pin-Bezeichnung = source_port.pin_number (Fallback: Portname), Ref = source_component.name.
 *  - Gleichnamige source_nets werden zusammengeführt (tscircuit legt je Subcircuit eigene source_net an).
 *  - Netze ohne Namen: "Net-(REF-PadN)" nach dem kleinsten Ref/Pin (KiCad-Stil, kind = "auto").
 *  - Ports ohne Verbindung: "unconnected-(REF-PadN)" (kind = "unconnected").
 *  - Koordinaten: tscircuit-Boardkoordinaten in mm (im Projekt: Ursprung vorne links, +y hinten). Für den Diff gegen IPC-356
 *    nur topologisch vergleichen (Pin-Mengen), nicht über Koordinaten.
 *  - side: top|bottom = SMD-Pad-Lage; both = Durchkontaktierung (pcb_port auf beiden Lagen).
 *
 * Nur Node-Standardbibliothek.
 */
import fs from "node:fs"
import path from "node:path"

function usage(code = 1) {
  console.error("usage: circuit_to_netlist.mjs CIRCUIT_JSON [-o OUT.json] [--simple]")
  process.exit(code)
}

const args = process.argv.slice(2)
let input = null
let output = null
let simple = false
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === "-o" || a === "--output") output = args[++i]
  else if (a === "--simple") simple = true
  else if (a === "-h" || a === "--help") usage(0)
  else if (!input) input = a
  else usage()
}
if (!input) usage()

const cj = JSON.parse(fs.readFileSync(input, "utf8"))
const byType = (t) => cj.filter((e) => e.type === t)

const natKey = (s) => String(s).split(/(\d+)/).map((t) => (/^\d+$/.test(t) ? t.padStart(8, "0") : t)).join("")
const natCmp = (a, b) => (natKey(a) < natKey(b) ? -1 : natKey(a) > natKey(b) ? 1 : 0)

// --- Union-Find über Ports und (namensgleiche) Netze --------------------------------------------
const parent = new Map()
const find = (x) => {
  if (!parent.has(x)) parent.set(x, x)
  let r = x
  while (parent.get(r) !== r) r = parent.get(r)
  while (parent.get(x) !== r) {
    const n = parent.get(x)
    parent.set(x, r)
    x = n
  }
  return r
}
const union = (a, b) => {
  const ra = find(a)
  const rb = find(b)
  if (ra !== rb) parent.set(ra, rb)
}

const netNameById = new Map()
for (const n of byType("source_net")) {
  netNameById.set(n.source_net_id, n.name)
  find(`netname:${n.name}`)
  union(`net:${n.source_net_id}`, `netname:${n.name}`)
}
const compById = new Map(byType("source_component").map((c) => [c.source_component_id, c]))
const pcbCompBySource = new Map(byType("pcb_component").map((c) => [c.source_component_id, c]))
const pcbPortBySource = new Map(byType("pcb_port").map((p) => [p.source_port_id, p]))

const ports = []
for (const p of byType("source_port")) {
  const comp = compById.get(p.source_component_id)
  if (!comp) continue // z. B. freie Löcher/Vias ohne Bauteil
  ports.push(p)
  find(`port:${p.source_port_id}`)
}
for (const t of byType("source_trace")) {
  const ids = [
    ...(t.connected_source_port_ids ?? []).map((id) => `port:${id}`),
    ...(t.connected_source_net_ids ?? []).map((id) => `net:${id}`),
  ]
  for (let i = 1; i < ids.length; i++) union(ids[0], ids[i])
}

// --- Gruppen bilden -----------------------------------------------------------------------------
const groups = new Map() // root -> {names:Set, pins:[]}
const g = (root) => {
  if (!groups.has(root)) groups.set(root, { names: new Set(), pins: [] })
  return groups.get(root)
}
for (const [id, name] of netNameById) g(find(`net:${id}`)).names.add(name)

for (const p of ports) {
  const comp = compById.get(p.source_component_id)
  const pcbPort = pcbPortBySource.get(p.source_port_id)
  const pcbComp = pcbCompBySource.get(p.source_component_id)
  const layers = pcbPort?.layers ?? []
  const tht = layers.includes("top") && layers.includes("bottom")
  g(find(`port:${p.source_port_id}`)).pins.push({
    ref: comp.name,
    pin: String(p.pin_number ?? p.name),
    x_mm: pcbPort ? Math.round(pcbPort.x * 1e4) / 1e4 : null,
    y_mm: pcbPort ? Math.round(pcbPort.y * 1e4) / 1e4 : null,
    side: tht ? "both" : (layers[0] ?? pcbComp?.layer ?? null),
    type: tht ? "THT" : "SMD",
  })
}

const nets = {}
const warnings = []
for (const grp of groups.values()) {
  if (grp.pins.length === 0) continue // Netz ohne Pins (nur deklariert)
  grp.pins.sort((a, b) => natCmp(a.ref, b.ref) || natCmp(a.pin, b.pin))
  let name
  let kind
  const names = [...grp.names].sort()
  if (names.length > 0) {
    name = names[0]
    kind = grp.pins.length <= 1 ? "unconnected" : "named"
    if (names.length > 1) warnings.push({ merged_net_names: names, used: name })
  } else if (grp.pins.length <= 1) {
    name = `unconnected-(${grp.pins[0].ref}-Pad${grp.pins[0].pin})`
    kind = "unconnected"
  } else {
    name = `Net-(${grp.pins[0].ref}-Pad${grp.pins[0].pin})`
    kind = "auto"
  }
  if (nets[name]) {
    warnings.push({ duplicate_net_name: name })
    name = `${name}#${Object.keys(nets).length}`
  }
  nets[name] = {
    name_raw: name,
    name,
    kind,
    possibly_truncated: false,
    pin_count: grp.pins.length,
    pins: grp.pins,
  }
}

const sortedNets = Object.fromEntries(Object.keys(nets).sort(natCmp).map((k) => [k, nets[k]]))

let out
if (simple) {
  out = { nets: Object.fromEntries(Object.entries(sortedNets).map(([k, v]) => [k, v.pins.map((p) => `${p.ref}.${p.pin}`)])) }
} else {
  const comps = {}
  for (const [netName, n] of Object.entries(sortedNets)) {
    for (const p of n.pins) {
      const c = (comps[p.ref] ??= { pins: {} })
      c.pins[p.pin] = { net: netName, x_mm: p.x_mm, y_mm: p.y_mm, side: p.side, type: p.type }
    }
  }
  const components = {}
  for (const ref of Object.keys(comps).sort(natCmp)) {
    const pins = Object.fromEntries(Object.keys(comps[ref].pins).sort(natCmp).map((k) => [k, comps[ref].pins[k]]))
    const types = new Set(Object.values(pins).map((p) => p.type))
    components[ref] = {
      pin_count: Object.keys(pins).length,
      mount: types.size === 1 ? [...types][0] : "mixed",
      pins,
    }
  }
  const vals = Object.values(sortedNets)
  out = {
    source: path.resolve(input),
    format: {
      units: "mm (tscircuit board coordinates; project: origin front-left, +Y back)",
      name_note: "Net names from tscircuit source_net; unnamed nets 'Net-(REF-PadN)'. Match topologically (pin sets).",
      side: "top|bottom = SMD pad layer; both = through-hole",
      generator: "hardware/tscircuit/scripts/circuit_to_netlist.mjs",
    },
    summary: {
      nets: vals.length,
      pins: vals.reduce((s, n) => s + n.pin_count, 0),
      components: Object.keys(components).length,
      unconnected_nets: vals.filter((n) => n.kind === "unconnected").length,
      auto_named_nets: vals.filter((n) => n.kind === "auto").length,
      named_nets: vals.filter((n) => n.kind === "named").length,
      warnings,
    },
    nets: sortedNets,
    components,
  }
}

const text = JSON.stringify(out, null, 1) + "\n"
if (output) {
  fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true })
  fs.writeFileSync(output, text)
  const n = Object.keys(out.nets).length
  console.error(`${input}: ${n} nets -> ${output}`)
} else {
  process.stdout.write(text)
}
