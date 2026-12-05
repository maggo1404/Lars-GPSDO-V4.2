#!/usr/bin/env node
/**
 * Holt einzelne Dateien (bom.csv, pick_and_place.csv, …) aus dem Gerber-ZIP von `tsci export -f gerbers`.
 * tscircuit 0.0.3313 hat kein eigenes BOM-/PnP-Exportformat; beide stecken im Gerber-ZIP.
 *
 *   node scripts/extract_fab.mjs dist/fab/gerbers.zip dist/fab bom.csv pick_and_place.csv
 */
import fs from "node:fs"
import path from "node:path"
import { unzipSync } from "fflate"

const [zipPath, outDir, ...names] = process.argv.slice(2)
if (!zipPath || !outDir || names.length === 0) {
  console.error("usage: extract_fab.mjs ZIP OUTDIR FILE [FILE...]")
  process.exit(1)
}
const files = unzipSync(new Uint8Array(fs.readFileSync(zipPath)))
fs.mkdirSync(outDir, { recursive: true })
let missing = 0
for (const n of names) {
  const key = Object.keys(files).find((k) => path.basename(k) === n)
  if (!key) {
    console.error(`missing in ${zipPath}: ${n} (has: ${Object.keys(files).join(", ")})`)
    missing++
    continue
  }
  fs.writeFileSync(path.join(outDir, n), files[key])
  console.error(`${n} -> ${path.join(outDir, n)}`)
}
process.exit(missing ? 1 : 0)
