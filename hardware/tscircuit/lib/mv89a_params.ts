/**
 * MORION MV89A – zentrale Parameterdatei (einzige Quelle für Pinout, Mechanik, Elektrik).
 * Stand: docs/02_system_architecture.md Rev. C.5 (C-7, Pinlage N13), Abschnitt 3a/3e.
 *
 * Kennzeichnung (wie Architektur):
 *   [DS]    = docs/datasheets/Morion_MV89_datasheet_rev1_2012.pdf (Rev. 1, April 2012), Ordering Code „MV89–B 01 E–10.0 MHz“
 *   [Q-BT]  = docs/datasheets/Basteltagebuch-MORION-MV89A_v03.pdf (DK7JB/DL3OP)
 *   [A]     = Annahme, nicht belegt
 *   [M]     = am realen Bauteil messen (Checkliste 3a, Rest von O2)
 *   [ARCH]  = Festlegung/Herleitung in der Architektur
 *   [N13]   = Nutzerfestlegung Pinlage (docs/00_requirements.md N13, Freigabebild docs/review/mv89a_pinlage_freigabe.png)
 *
 * Gate G1 (AP-21): Footprint erst freigeben, wenn alle [A]/[M]-Mechanikwerte gemessen/bestätigt sind.
 */

/**
 * C-7: Pinlage und Uref-Lage sind mit N13 bestätigt (kein [A]/[M] mehr). MV89A_VERIFIED bleibt trotzdem false, weil
 * folgende Mechanikwerte noch offen sind (Rest von O2, Messung am Bauteil):
 *  1. MV89A_STANDOFF_MM – Boden plan oder Abstandsnoppen? Entscheidet, ob U14 (LM45, SOT-23 1,1 mm) unter dem Gehäuse
 *     bleiben kann oder eine Ausfräsung/Verlegung braucht. [M]
 *  2. MV89A_CASE_IS_GND – Gehäuse mit GND verbunden (Durchgang GND-Pin ↔ Gehäuse)? [M]
 *  3. MV89A_MASS_G – Gewicht (Halterung M3, Abstandsbolzen). [A]
 *  4. Stiftlänge/Durchmessertoleranz am realen Exemplar → ggf. MV89A_SLOT_EXTRA > 0. [A]
 */
export const MV89A_VERIFIED = false as const

// ---------------------------------------------------------------------------
// Anschlüsse
// ---------------------------------------------------------------------------

/** Pinnamen [DS] und Ziel-Netze [ARCH Abschnitt 2]. */
export const MV89A_PINS = {
  US: { label: "Us", func: "Versorgung +12 V", net: "VCC_OCXO" }, // [DS]
  GND: { label: "GND", func: "Masse", net: "GND" }, // [DS]
  RF: { label: "RF", func: "Ausgang 10 MHz Sinus", net: "OCXO_RF" }, // [DS]
  UIN: { label: "Uin", func: "Ziehspannung (EFC) 0…+5 V", net: "EFC" }, // [DS]
  UREF: { label: "Uref", func: "Referenzausgang +5 V", net: "OCXO_REF5V" }, // [DS]
} as const

export type Mv89aPin = keyof typeof MV89A_PINS

/**
 * Footprint-Pinnummern pin1..pin5 (Datenblatt nummeriert nicht). Reine Projektkonvention, unverändert seit AP-20, damit die
 * Netzliste gleich bleibt; die Lage der Pins legt allein MV89A_PIN_POS (N13) fest.
 */
export const MV89A_PIN_ORDER: Mv89aPin[] = ["US", "GND", "RF", "UIN", "UREF"]

// ---------------------------------------------------------------------------
// Mechanik (mm)
// ---------------------------------------------------------------------------

/** Gehäuse L × B × H. [DS] */
export const MV89A_BODY = { length: 51, width: 51, height: 38 } as const

/** Stiftdurchmesser. [DS] */
export const MV89A_PIN_DIAMETER = 1.0

/** Pinabstand (Kanten des Pinquadrats). [DS] */
export const MV89A_PIN_PITCH = 40.6

/** Bohrung und Paddurchmesser. [ARCH 3a] */
export const MV89A_DRILL = 1.3
export const MV89A_PAD = 2.3

/** Optionale Langloch-Zugabe (0 = Rundloch). [A] Nur falls die Messung Toleranzprobleme zeigt. */
export const MV89A_SLOT_EXTRA = 0

/**
 * Pinpositionen, Draufsicht auf die Bestückseite (MV89A bestückt, Pins durch das Gehäuse gesehen), Ursprung Gehäusemitte,
 * +y = Rückkante der Platine, −y = Frontkante. Quelle: Nutzerfestlegung **N13** (docs/00_requirements.md) und das vom
 * Nutzer freigegebene Bild docs/review/mv89a_pinlage_freigabe.png (C-7, schließt BLOCKER O2 für die Pinlage):
 *
 *        Rückkante (+y)
 *    RF ────── Uref ────── Uin        y = +20,3
 *    │                       │
 *    GND ─────────────────── Us       y = −20,3
 *        Frontkante (−y)
 *
 * Pinquadrat 40,6 mm [DS], zentriert im 51-mm-Gehäuse (N13; Randabstand (51 − 40,6)/2 = 5,2 mm), Uref auf der Mitte der
 * oberen Kante (N13). Topologie wie [DS]: Us und RF diagonal, GND an der Ecke zwischen Us und RF, Uref auf der Kante Uin–RF.
 * Gegenüber der früheren „as_drawn“-Tabelle (ARCH 3a Rev. C.4) um 180° gedreht, nicht gespiegelt. Der frühere
 * Drehsinn-Schalter (as_drawn/mirrored) entfällt: die Tabelle ist fest und nutzerbestätigt.
 */
export const MV89A_PIN_POS: Readonly<Record<Mv89aPin, { x: number; y: number }>> = {
  RF: { x: -20.3, y: 20.3 }, // N13 oben links
  UREF: { x: 0.0, y: 20.3 }, // N13 oben Mitte
  UIN: { x: 20.3, y: 20.3 }, // N13 oben rechts
  GND: { x: -20.3, y: -20.3 }, // N13 unten links
  US: { x: 20.3, y: -20.3 }, // N13 unten rechts
}

/** Referenzbezeichner in V5 (neue Bauteile ab 200, ARCH 4). Ersetzt U10 (CTI OC5SC25) und U11 (Bliley NV47M1008). */
export const MV89A_DESIGNATOR = "U200" as const

/** Courtyard und Bestückdruck-Umriss = Gehäusegrundfläche 51 × 51 mm [DS] (Aufgabe C-RF). */
export const MV89A_OUTLINE = { width: MV89A_BODY.length, height: MV89A_BODY.width } as const

/** Gehäuse mit GND verbunden? [M] (offen, s. MV89A_VERIFIED) */
export const MV89A_CASE_IS_GND: boolean | "TBD" = "TBD"

/** Boden plan / Abstandsnoppen? Bestimmt, ob U14 (SOT-23, 1,1 mm) darunter passt. [M] (offen, s. MV89A_VERIFIED) */
export const MV89A_STANDOFF_MM: number | "TBD" = "TBD"

/** Gewicht in g. [A] → zwei M3-Halterlöcher links/rechts neben dem Gehäuse (ARCH 3a/3e). */
export const MV89A_MASS_G = { min: 100, max: 150 } as const

/**
 * Platzierung V5 (Boardkoordinaten, Ursprung vorne links, +y nach hinten). [ARCH 3e]
 * C-6 (AP-27 F-39): MV89A samt Haltern um 5 mm nach −x (vorher Mitte 140/60, Halter 108/60 und 172/60):
 * Gehäuse x 109,5–160,5 / y 34,5–85,5 → Spalt zum NEO-Modul (x ≥ 165,95) 5,45 mm nominal (≥ 4,5 mm auch bei −0,8 mm
 * Modulversatz), Abstand zur Trennrippe (x 99) 10,5 mm. Halterlöcher = M3-NPTH Ø 3,2 (ocxo.tsx) + Abstandsbolzen (Gehäuse).
 */
export const MV89A_PLACEMENT_V5 = {
  center: { x: 135, y: 60 },
  holderHoles: [
    { x: 103, y: 60 },
    { x: 167, y: 60 },
  ],
} as const

// ---------------------------------------------------------------------------
// Elektrik
// ---------------------------------------------------------------------------

/** Versorgung Us 12 V ±5 % (11,4…12,6 V). [DS] */
export const MV89A_SUPPLY_V = { nominal: 12.0, min: 11.4, max: 12.6 } as const

/** Interner Regler L4940V10, BD677-Heiztransistoren. [Q-BT] */
export const MV89A_INTERNAL_REGULATOR = "L4940V10" as const

/** Strom: stationär < 350 mA @25 °C ruhende Luft (≈ 4,2 W), Warm-up-Spitze < 1,5 A @25 °C. [DS] */
export const MV89A_CURRENT_A = { steadyMax: 0.35, peakWarmupMax: 1.5 } as const

/** Warm-up < 15 min auf ±5e-8. [DS] */
export const MV89A_WARMUP = { timeMaxMin: 15, accuracy: 5e-8 } as const

/** Ofentemperaturen in °C. [Q-BT] */
export const MV89A_OVEN_TEMP_C = { outer: 80, inner: 83 } as const

/** Betriebstemperatur je Variante (Marking prüfen, O4). [DS] */
export const MV89A_OPERATING_TEMP_C = {
  A: { min: 0, max: 55 },
  B: { min: -10, max: 60 },
  C: { min: -20, max: 70 },
  D: { min: -40, max: 70 },
} as const
export const MV89A_STORAGE_TEMP_C = { min: -55, max: 80 } as const // [DS]

/**
 * EFC (Uin): 0…+5 V, Ziehbereich > ±2,5e-7 [DS] → mittlere Steilheit ≥ 1e-7/V [ARCH].
 * Eingangswiderstand, Sweet-Spot und Polarität nicht spezifiziert. [A]/[M]
 */
export const MV89A_EFC = {
  vMin: 0.0, // [DS]
  vMax: 5.0, // [DS]
  pullRangeMin: 2.5e-7, // [DS] ±
  slopeMinPerV: 1e-7, // [ARCH] aus DS abgeleitet
  inputResistanceMinOhm: 100e3, // [A]
  sweetSpotV: { min: 2.0, typ: 2.5, max: 3.0 }, // [A]
  slopePolarity: "positive" as "positive" | "negative" | "TBD", // [A]/[M]
} as const

/** Referenzausgang Uref +5 V [DS]; Belastbarkeit nicht angegeben → ≤ 1 mA [A]; Serien-R ≈ 100 Ω [Q-BT]. */
export const MV89A_REF = { voltage: 5.0, maxLoadA: 1e-3, sourceResistanceOhm: 100 } as const

/** Ausgang Sinus +7 ±2 dBm an 50 Ω ±5 % [DS]; gealterte Exemplare bis −4 dB [Q-BT]. */
export const MV89A_OUTPUT = {
  frequencyHz: 10e6,
  waveform: "sine" as const,
  levelDbm: { nominal: 7, min: 5, max: 9 }, // [DS]
  loadOhm: { nominal: 50, tolerancePct: 5 }, // [DS]
  harmonicsDbcMax: -30, // [DS]
  subharmonicsDbcMax: -40, // [DS]
  agedLevelLossDb: 4, // [Q-BT]
}

/** Stabilität: Last- und Versorgungsänderung je < ±1e-10, ADEV(1 s) < 2e-12 typ. [DS] */
export const MV89A_STABILITY = { vsLoad: 1e-10, vsSupply: 1e-10, adev1s: 2e-12 } as const

/** Alterung pro Jahr je Code (E…B). [DS] */
export const MV89A_AGING_PER_YEAR = { E: 3e-8, D: 2e-8, C: 1e-8, B: 5e-9 } as const
