/**
 * MORION MV89A – zentrale Parameterdatei (einzige Quelle für Pinout, Mechanik, Elektrik).
 *
 * Kennzeichnung (wie docs/02_system_architecture.md):
 *   [A]     = Annahme, NICHT durch Datenblatt belegt
 *   [Q-BT]  = docs/datasheets/Basteltagebuch-MORION-MV89A_v03.pdf (DK7JB; Schaltplan S. 22 nach DL3OP)
 *   [ARCH]  = Festlegung/Herleitung in docs/02_system_architecture.md (Abschnitt angegeben)
 *   [TBD]   = Platzhalter ohne Quelle – muss am realen Bauteil gemessen werden (Checkliste 3a, offener Punkt O2)
 *
 * Gate G1 (AP-21): Der Footprint wird erst freigegeben, wenn jeder Wert hier gegen Datenblatt
 * oder Messung geprüft ist. Bis dahin ist VERIFIED = false und das Layout NICHT fertigungsreif.
 */

export const MV89A_VERIFIED = false as const

// ---------------------------------------------------------------------------
// Anschlüsse
// ---------------------------------------------------------------------------

/** Pinbezeichnungen K1–K5 und Funktion. [Q-BT S. 5–8, S. 22] */
export const MV89A_PINS = {
  K1: { label: "UE", func: "Versorgung +12 V", net: "VCC_OCXO" }, // [Q-BT]
  K2: { label: "GND", func: "Masse", net: "GND" }, // [Q-BT]
  K3: { label: "REF", func: "Referenzausgang Ref +5V (über R27 ≈ 100 Ω)", net: "OCXO_REF5V" }, // [Q-BT], R27-Wert Lesung unsicher
  K4: { label: "OUT", func: "1Out, HF-Ausgang 10 MHz Sinus", net: "OCXO_RF" }, // [Q-BT]
  K5: { label: "UAT", func: "Uat, Ziehspannung EFC", net: "EFC" }, // [Q-BT]
} as const

export type Mv89aPin = keyof typeof MV89A_PINS

/** Reihenfolge der Footprint-Pins (pin1..pin5 → K1..K5). [A] Zuordnung Pinnummer↔K-Nummer frei gewählt */
export const MV89A_PIN_ORDER: Mv89aPin[] = ["K1", "K2", "K3", "K4", "K5"]

// ---------------------------------------------------------------------------
// Mechanik (alle Maße in mm)
// ---------------------------------------------------------------------------

/** Gehäuse L × B × H. [A] Händlerangaben / everythingrf „MV89“, nicht verifiziert (ARCH 3a) */
export const MV89A_BODY = { length: 36, width: 27, height: 16.7 } as const

/** Stiftdurchmesser. [TBD] Platzhalter – mit Messschieber messen (Checkliste 3a-2) */
export const MV89A_PIN_DIAMETER = 1.0

/** Bohrung = Stift + 0,3 mm. [ARCH 3a] */
export const MV89A_DRILL_MARGIN = 0.3

/** Langloch-Toleranz: zusätzliche Bohrungslänge in einer Achse. [ARCH 3a „Langloch-Toleranz“], Wert [A] */
export const MV89A_SLOT_EXTRA = 0.6

/** Restring (Kupfer um die Bohrung, je Seite). [A] JLC-üblich ≥ 0,25 mm, hier großzügig für Handlötung */
export const MV89A_ANNULAR_RING = 0.6

/**
 * Stiftpositionen relativ zur Gehäusemitte (x entlang Länge, y entlang Breite, Draufsicht).
 * [TBD] reine Platzhalter, damit der Footprint baubar ist – NICHT aus einem Datenblatt.
 * Checkliste 3a-3: Positionen relativ zur Gehäusekante messen und hier eintragen.
 */
export const MV89A_PIN_POS: Record<Mv89aPin, { x: number; y: number }> = {
  K1: { x: -12.7, y: -7.62 }, // [TBD]
  K2: { x: 0, y: -7.62 }, // [TBD]
  K3: { x: 12.7, y: -7.62 }, // [TBD]
  K4: { x: -12.7, y: 7.62 }, // [TBD]
  K5: { x: 12.7, y: 7.62 }, // [TBD]
}

/** Gehäuse mit GND verbunden? [TBD] Checkliste 3a-5 */
export const MV89A_CASE_IS_GND: boolean | "TBD" = "TBD"

/** Gewicht in g → fünftes Befestigungsloch neben dem Oszillator. [A] (ARCH 3e) */
export const MV89A_MASS_G = { min: 50, max: 80 } as const

// ---------------------------------------------------------------------------
// Elektrik
// ---------------------------------------------------------------------------

/** Versorgung UE: nominal 12 V ±5 %. [A]; Minimum ≈ 10,5–11 V aus L4940V10-Dropout ≈ 0,5 V [Herleitung ARCH 3a] */
export const MV89A_SUPPLY_V = { nominal: 12.0, tolerancePct: 5, min: 10.5, minConservative: 11.0 } as const

/** Interner Regler L4940V10 (10-V-LDO) mit BD677-Heiztransistoren. [Q-BT] */
export const MV89A_INTERNAL_REGULATOR = "L4940V10" as const

/** Warm-up-Strom bei 12 V in A (≈ 6–7 W). [A]; Dauer ≈ 8 min [Q-BT] */
export const MV89A_WARMUP_CURRENT_A = { min: 0.5, max: 0.6 } as const
export const MV89A_WARMUP_TIME_MIN = 8 // [Q-BT]

/** Stationärer Strom @25 °C Umgebung in A (≈ 2,5–3 W), sinkt ∝ (80 °C − Ti). [A] (Budgettabelle 3b: 0,12–0,25 A) */
export const MV89A_STEADY_CURRENT_A = { min: 0.12, typ: 0.22, max: 0.25 } as const

/** Ofentemperaturen in °C. [Q-BT] */
export const MV89A_OVEN_TEMP_C = { outer: 80, inner: 83 } as const

/** Maximale Umgebungstemperatur in °C. [A] → offener Punkt O4 */
export const MV89A_MAX_AMBIENT_C = 60

/** EFC (Uat): Bereich 0–5 V [Nutzervorgabe]; R_in ≥ 100 kΩ [A]; Steilheit ≈ +1e-7/V [A]; Sweet-Spot 2–3 V [A] */
export const MV89A_EFC = {
  vMin: 0.0, // [Nutzervorgabe]
  vMax: 5.0, // [Nutzervorgabe]
  inputResistanceMinOhm: 100e3, // [A]
  slopePerV: 1e-7, // [A] Δf/f pro Volt, Vorzeichen positiv [A]
  sweetSpotV: { min: 2.0, typ: 2.5, max: 3.0 }, // [A]
} as const

/** Referenzausgang Ref +5V: 5,0 V, R_i ≈ 100 Ω (R27, Lesung unsicher) [Q-BT/A], Last ≤ 1 mA [A] */
export const MV89A_REF = { voltage: 5.0, sourceResistanceOhm: 100, maxLoadA: 1e-3 } as const

/**
 * HF-Ausgang: Sinus 10 MHz, ca. +7 dBm an 50 Ω [A]; real oft ≥ 4 dB darunter (≈ +3 dBm) [Q-BT],
 * Auskopplung über Übertrager + 10-nF-Koppel-C [Q-BT].
 */
export const MV89A_OUTPUT = {
  frequencyHz: 10e6,
  waveform: "sine" as const,
  loadOhm: 50,
  levelDbmNominal: 7, // [A]
  levelDbmWorstCase: 3, // [Q-BT: −4 dB]
}

/** Alterung ≤ 5e-10/Tag. [A] */
export const MV89A_AGING_PER_DAY = 5e-10

// ---------------------------------------------------------------------------
// Abgeleitete Werte (nur Rechnung, keine neuen Annahmen)
// ---------------------------------------------------------------------------

/** Bohrungsdurchmesser = Stift + Zugabe. */
export const MV89A_DRILL = MV89A_PIN_DIAMETER + MV89A_DRILL_MARGIN

/** Paddurchmesser = Bohrung + 2 × Restring. */
export const MV89A_PAD = MV89A_DRILL + 2 * MV89A_ANNULAR_RING
