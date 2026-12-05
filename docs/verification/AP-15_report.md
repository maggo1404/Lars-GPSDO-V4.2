# AP-15 Prüfbericht – V4.2-Rekonstruktion Gesamtboard (Meilenstein M1)

| | |
|---|---|
| Datum | 2026-12-05 |
| Prüfer | unabhängiger Prüf-Agent AP-15 (an keinem Sheet AP-10…AP-14 beteiligt) |
| Ersteller | Sheet-Agenten AP-10 (Power), AP-11 (Controller), AP-12 (DAC), AP-13 (OCXO), AP-14 (Heater) |
| Geprüfter Stand | Sheets/lib unverändert seit `792385b`; HEAD bei Abschluss `c17d456` (enthält nur zusätzlich `check/ap15.tsx`) |
| Werkzeuge | Node v22.23.5, tscircuit 0.0.3313, @tscircuit/cli 0.1.2497, Python 3 (nur Standardbibliothek) |
| Referenz | `hardware/reference/v4_2_netlist_jlc.json` (JLC-IPC), `hardware/reference/v4_2_parts.json`; Gegenprobe `v4_2_netlist.json` (PCBWay) |

Vom Prüfer angelegt: nur `hardware/tscircuit/check/ap15.tsx` (Gesamtboard v42, `routeRemaining={false}`, Board-Props wie
`index.tsx`) und dieser Bericht. Keine Sheet-Datei geändert. Hinweis: `check/ap15.tsx` wurde während der Prüfung von dritter
Seite als WIP-Commit `c17d456` eingecheckt (nicht durch den Prüfer).

## Ergebnis je Prüfpunkt

| # | Prüfpunkt | Ergebnis |
|---|---|---|
| 1a | `tsci build index.tsx --inject-props {"variant":"v42"}` (mit Autorouting) | **FAIL (erwartet für Phase B)** – Exit 1: 7 Platzierungs-DRC-Fehler → Autorouting übersprungen, 433 `pcb_port_not_connected_error`. Mit `--ignore-errors` bzw. über `check/ap15.tsx` Exit 0. Nicht M1-relevant, aber Eingang G2/VV-02 (s. F-01, F-02) |
| 1b | `tsci build check/ap15.tsx` (routeRemaining=false, --ignore-errors) | **PASS** – Exit 0, 189 Bauteile, 0 `source_*_error` |
| 1c | `tsci check netlist check/ap15.tsx` (v42) und `tsci check netlist index.tsx` (Default v5) | **PASS** – je 0 Errors, 0 Warnings |
| 2 | Netzlisten-Diff Gesamtboard gegen JLC-IPC, **ohne** `--restrict-to-target-parts`, `--changes none` | **PASS** – 0 unerklärte Abweichungen (161/161 Netze, 476/476 Pins, 189/189 Bauteile). Unabhängig mit eigenem Union-Find-Skript bestätigt: 0 abweichende Partitionen |
| 3 | Vollständigkeit / Werte / Footprint-Klasse / Seite | **PASS** – 189/189 Refs, 0 fehlend, 0 doppelt, 0 zusätzlich; alle Werte gleich (Kleinigkeiten s. F-09); 0 Seitenfehler (Bauteil- und Padlage); Footprint-Klassen gleich, Detailmaße teils abweichend (F-03…F-07) |
| 4 | Padlage gegen IPC (fromKicadPos), Pin-Tausch | **FAIL (Minor)** – 5 Pads > 0,5 mm an 2 Unterseiten-Bauteilen (D2, U7), Ursache Footprint-Geometrie, kein Pin-Tausch. Alle übrigen 471 Pins ≤ 0,326 mm |
| 5 | Stichprobe Elektrik gegen Schaltplanbilder (≥ 15) | **PASS** – 30 Verbindungen geprüft, 0 Widersprüche |

**Gesamturteil M1 (AP-15, Kriterium „Diff = 0“): PASS.** Die Netzliste der V4.2-Rekonstruktion ist über das ganze Board
topologisch identisch mit der Original-IPC (JLC-Variante). Offen sind nur Lage-/Footprint-Befunde (Minor) und der erwartete
Routing-/Platzierungs-DRC-Stand (für G2/G3 relevant, nicht für M1).

## Befundliste

| ID | Schwere | Prüfpunkt | Befund | vermutl. Sheet |
|---|---|---|---|---|
| F-01 | Major (für G2/VV-02, nicht M1) | 1a | Build `index.tsx` v42 endet mit Exit 1. 7 Platzierungsfehler: `pcb_footprint_overlap_error` C19↔J9; `pcb_courtyard_overlap_error` C21↔J4, C21↔J5, R16↔R17, U5↔C18; `pcb_placement_error` H3 (Cu-Rand 0,001 mm) und H4 (0,199 mm < 0,2 mm). Folge: Autorouting übersprungen, 433 offene Verbindungen. Alle Lagen entsprechen V4.2 (≤ 0,13 mm), die Konflikte entstehen aus tscircuit-Courtyards/Pads bzw. bestehen schon im Original (H3: Ring Ø 5,6 mm bei x = 2,801 mm, auch in IPC). Für VV-02 braucht es `placementDrcChecksDisabled`/DRC-Ausnahmen oder Footprint-Anpassung. | Heater (C19, R16/R17, U5/C18, H3/H4), Power (C21), Controller (J4/J5/J9) |
| F-02 | Info | 1a | 10× `pcb_component_missing_courtyard_warning` (U8, U9, RV2, FB5, U10, U11, H1–H4: eigene Footprints ohne Courtyard), 8× fehlende MPN (J10, TP1–TP3, H1–H4) | Power, DAC, OCXO, Heater, Controller |
| F-03 | Minor | 4 | **U7** (LM317 TO-252, Unterseite): tscircuit-`to252` hat eine andere Geometrie als KiCad `TO-252-2-large_tab`. Pin 1 und Pin 3: 0,775 mm Abweichung (Ist y = 23,823, Soll 24,598); Pin 2/Tab: 1,326 mm (Ist 88,327/16,973, Soll 88,328/18,299). Pins 1/3 Ist 1,6 × 3,0 mm, Soll 2,2 × 1,2 mm; Tab Ist 5,8 × 6,2, Soll 6,4 × 5,8. Kein Pin-Tausch (Pinabstand 4,57 mm stimmt). | Power |
| F-04 | Minor | 4 | **D2** (SS54, SMB, Unterseite): Padabstand 4,30 mm statt 5,40 mm (`smb` statt `D_SMB_Handsoldering`), je Pad 0,55 mm nach innen; Pad 2,3 × 2,5 mm statt 3,5 × 2,3 mm. Polarität richtig (Pin 1 = K auf +12 V). | Power |
| F-05 | Minor | 3 | **J3** (AK300-2, THT): Bohrung 1,0 mm / Pad Ø 1,5 mm statt IPC 1,32 mm / 1,98 × 3,96 mm. Für Schraubklemmen-Pins zu klein. | Power |
| F-06 | Minor | 3 | **C21, C42**: Bohrung 1,0 / Pad 2,0 mm statt IPC 0,8 / 1,6 mm. Gleicher KiCad-Footprint wie C19/C34 (dort korrekt 0,8/1,6) → uneinheitlich. | Power (C21), Controller (C42) |
| F-07 | Info | 3 | Weitere Padmaß-Abweichungen ohne Klassenwechsel: Stiftleisten Pad Ø 1,5 statt 1,7 mm; TP1 Pad 1,5, TP2/TP3 1,8 statt 2,0 mm (TP1 ≠ TP2/TP3); 0805 1,02 × 1,4 statt 1,18 × 1,45 (HandSolder); 2512 1,23 × 3,35 statt 1,40 × 3,35; SOIC-Pads 0,6 × 1,0 mm → Padmitte bis 0,326 mm versetzt (U5, U12, U13, U16). | Controller, Heater, DAC |
| F-08 | Info | 2 | U8/U9 (SOT-223) haben einen zusätzlichen Port `pin2_internal_1` (Lasche), per `source_component_internal_connection` mit Pin 2 verbunden; Lasche liegt exakt auf IPC-Laschenkoordinate (U8 55,399/16,150; U9 74,155/8,705). Darum 478 statt 476 Ports, topologisch korrekt. | Power |
| F-09 | Info | 3 | Werte-Kosmetik: C17 „22uF NPO“ → 22 µF (Dielektrikum fehlt); L1 „10-100uH“ → 100 µH; J9 „LED“ → „Lock-LED“; J10 ohne Werttext; FB6/FB7 „1K“ → „Ferrite 1k@100MHz 0603“; H1–H4 ohne Wert. | Heater, OCXO, Controller |
| F-10 | Info | 2 | Netzname `+5C` (Einpin-Netz A1.27) im Ziel unbenannt (`unconnected-(A1-Pad27)`). Ohne topologische Wirkung. | Controller |
| F-11 | Info | 2 | RV2 folgt der **JLC**-Variante (R103.2–RV2.1, RV2.3–R104.1). Gegen die PCBWay-Baseline `v4_2_netlist.json` ergeben sich genau die 2 bekannten RV2-Netze als Abweichung (siehe `hardware/reference/README.md`). Bei VV-01 gegen PCBWay daher `<CHG>`-Eintrag (Typ `move_pin`, Muster CHG-EX4) oder Referenz JLC festlegen. | DAC |

Keine Abweichung gefunden bei: Pin-Tausch (0 über alle 476 Pins), Seite (95 top / 90 bottom laut .pos, alle korrekt;
SMD-Padlage je Pin = IPC-A01/A02), Dioden D2–D9 (Kathodenpad an IPC-Pin-1-Position), MOSFETs Q1–Q9 (max. 0,199 mm),
SOT-223 U8/U9 inkl. Lasche (≤ 0,13 mm), Elkos C19/C21/C34/C42 (+-Pad richtig).

## Prüfpunkt 2 – Netzliste (Details)

- `tools/netlist_diff.py` (Projekt-Werkzeug): `PASS`, Referenz 161 Netze/476 Pins/189 Bauteile, Ziel 163/478/189
  (Differenz = F-08 Laschen-Ports als NC gemeldet, keine Abweichung). 17 Namenshinweise (z. B. `+12V`↔`V12`, `VC`↔`EFC`,
  `SS`↔`DAC_SYNC`, `CONTROLLER/TIC`↔`TIC_PC3`), alle topologisch gleich.
- Eigenes Prüfskript (Anhang A, unabhängig vom Exporter `circuit_to_netlist.mjs`): Union-Find direkt über `source_trace`
  (`connected_source_port_ids` + `connected_source_net_ids`) und `source_component_internal_connection`; Ergebnis 161 Gruppen,
  476 Pins, 0 Pins nur im Ziel, 0 nur in Referenz, **0 abweichende Partitionen** gegen JLC. Gegen PCBWay: nur RV2 (F-11).
- Gleiches Ergebnis für das Circuit-JSON des Vollbuilds `dist/index/circuit.json` (v42) – Konnektivität identisch zu `check/ap15`.

## Prüfpunkt 4 – Lage (Details)

Vergleich je Pin: `pcb_port` (x, y) gegen `fromKicadPos(x_mm, y_mm)` der JLC-IPC (Ursprung 59,5 / −164,9).

| Bauteil | Seite | max. Abw. [mm] |
|---|---|---|
| U7 | bottom | 1,326 (Tab), 0,775 (Pin 1/3) |
| D2 | bottom | 0,550 |
| U5, U12, U13, U16 | top | 0,324–0,326 (SOIC-Padlänge) |
| D7, U14 | top | 0,267 |
| FB2, FB3, FB4 | bottom/top | 0,237–0,238 |
| U4, D9, Q1–Q9 | top/bottom | 0,199–0,201 |
| alle übrigen | – | ≤ 0,126 |

## Prüfpunkt 5 – Stichprobe Schaltplanbilder (30 Verbindungen, alle übereinstimmend)

| Bild | Verbindung laut Bild | Ziel (circuit.json) |
|---|---|---|
| Power | J3.1 → FB2 → D2-Anode; D2-Kathode an +12 V/C21+/C22 | J3.1–FB2.1; FB2.2–D2.2(A); D2.1(K) in V12 mit C21.1, C22.1 ✓ |
| Power | D3 Kathode an +12 V (VI), Anode an 5V OCXO (Bild vergrößert geprüft) | D3.1(K)=V12, D3.2(A)=V5_OCXO ✓ |
| Power | J11 1=ADJ (R76/R78/C23/D5-A), 2=VO 5V OCXO, 3=VI +12 V | ✓ |
| Power | U7 VI=+12 V, VO=+8 V, ADJ = R77/R79/C24/D6-A; D6-K an +8 V; D4 K an +12 V, A an +8 V | ✓ |
| Power | R77 ADJ→GND; R79 VO↔ADJ | ✓ |
| Power | U8 VI=+8 V, VO=VCC LOGIC (C30); U9 VO=VCC NEO (C31) | ✓ |
| Power | J4.2 über FB3 an 5V OCXO, C27 | J4.2–FB3.2–C27.1 ✓ |
| DAC | U15 DIN=MISO=D9 (+R95), SCLK=CLK=D7 (+R96), SYNC=SS=D12 | A1.12/A1.10/A1.15 ✓ |
| DAC | U15 VOUT+VFB → R102; VDD+VREF = V-Ref | ✓ |
| DAC | R103 V-Ref→RV2.1; RV2.3→R104; RV2-Schleifer = f-adjust = R102.2 | ✓ |
| DAC | R93 +8 V → FB4 → U16 Vin (C49, C50); U16 Vout = V-Ref; Trim/NR = C51 | ✓ |
| OCXO | R80 5V OCXO → FB5 → VCC OCXO = U10 Us, C33, C34, R81, U11.3 | ✓ |
| OCXO | U10 RF = C35, R91, U11 RF; C35 andere Seite = 10MHZ mit R81/R82 | ✓ |
| OCXO | U10 Uin = VC = L1, C32, TP1, U11 VC; L1 andere Seite = f-adjust | ✓ |
| Controller | 10MHz an U12.1 (CP0) und J2.2 | ✓ |
| Controller | U12 Q0 (3) = 5MHz → R92 → CP1 (4); 5MHz → R84 → A1 D5 | U12.3–R92.2–R84.2; R92.1–U12.4; R84.1–A1.8(D5) ✓ |
| Controller | U12 Q3 (7) = 1MHz → U13 RefIn (3) | ✓ |
| Controller | 1PPS: J6.5, J2.1, R85, U13 SIGin (14); R85 → A1 D8 | ✓ |
| Controller | U13 ZOUT/PC3 (15) = TIC → D7 Pin 1; D7 Pin 3 → R86 → A0 mit R87, C43 | ✓ |
| Controller | J9.1 → R83 → D13; J10.1 = Reset (A1.3) | ✓ |
| Controller | U14 Vout → R88 → A2; C45 an Vout; A1 VIN = +8 V | U14.2–R88.1–C45.1; R88.2–A1.21; A1.30 in V8 ✓ |
| Heater | Q1–Q9 Gate = Heater Reg = TP3 = R21 → OPV-Ausgang | ✓ |
| Heater | Strang 1: +12 V–R22…R24–Q1 D; Q1 S–R25…R27–GND | Q1.3–R24.2, Q1.2–R25.1, R22.1=V12, R27.2=GND ✓ |
| Heater | U5 +IN = R16/R17/C14 (Sollwert); −IN = R19/C16/C17; OUT = C16/R20/D8-K/D9-K/R21; V+ = +12 V | ✓ |
| Heater | U4 Vout = PCB Temp (A1 A1), R14, R15, TP2; R15/R19-Knoten = D8/D9-Anoden | ✓ |

## Reproduktion

```bash
cd hardware/tscircuit
# 1a Vollbuild (Exit 1, Platzierungsfehler, s. F-01)
npx tsci build index.tsx --disable-parts-engine --inject-props '{"variant":"v42"}'
# 1b Konnektivitäts-Build Gesamtboard v42
npx tsci build check/ap15.tsx --disable-parts-engine --ignore-errors
# 1c
npx tsci check netlist check/ap15.tsx
npx tsci check netlist index.tsx
# 2 Netzliste + Diff (ganzes Board, ohne --restrict-to-target-parts)
node scripts/circuit_to_netlist.mjs dist/check/ap15/circuit.json -o /tmp/ap15_netlist.json
cd ../..
python3 -I tools/netlist_diff.py /tmp/ap15_netlist.json --ref hardware/reference/v4_2_netlist_jlc.json --changes none
# 2/3/4 unabhängige Skripte (Anhang A–C als Datei speichern)
python3 -I indep_diff.py hardware/tscircuit/dist/check/ap15/circuit.json hardware/reference/v4_2_netlist_jlc.json
python3 -I indep_diff.py hardware/tscircuit/dist/check/ap15/circuit.json hardware/reference/v4_2_netlist.json   # Gegenprobe PCBWay (nur RV2)
python3 -I parts_pos.py  hardware/tscircuit/dist/check/ap15/circuit.json hardware/reference/v4_2_parts.json hardware/reference/v4_2_netlist_jlc.json
python3 -I padpos.py     hardware/tscircuit/dist/check/ap15/circuit.json hardware/reference/v4_2_netlist_jlc.json hardware/reference/v4_2_parts.json
# 5 Pin-Abfrage für die Stichprobe
python3 -I lookup.py hardware/tscircuit/dist/check/ap15/circuit.json J3.1 D2.1 U15.7 RV2.2 U10.5 U13.15 Q1.1 U5.6
# Bohr-/Padmaße der Original-IPC (F-05/F-06): JLCPCB_production.zip → netlist.ipc, Sätze 317, Spalten Ref [20:26], Bohrung D….
```

## Anhang A – indep_diff.py (unabhängiger Netzlisten-Vergleich)

```python
# Unabhaengiger Netzlisten-Vergleich circuit.json <-> IPC-JSON (AP-15-Pruefer)
import json,sys,collections
cj=json.load(open(sys.argv[1])); ref=json.load(open(sys.argv[2]))
comp={e['source_component_id']:e for e in cj if e['type']=='source_component'}
ports={e['source_port_id']:e for e in cj if e['type']=='source_port'}
nets={e['source_net_id']:e for e in cj if e['type']=='source_net'}
par={}
def f(x):
    par.setdefault(x,x)
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
def u(a,b): par[f(a)]=f(b)
for p in ports: f(p)
for e in cj:
    if e['type']=='source_trace':
        ids=e.get('connected_source_port_ids',[])+e.get('connected_source_net_ids',[])
        for i in ids[1:]: u(ids[0],i)
    if e['type']=='source_component_internal_connection':
        ids=e['source_port_ids']
        for i in ids[1:]: u(ids[0],i)
def pinname(p):
    pn=p.get('pin_number')
    if pn is None:
        for h in p.get('port_hints',[]):
            if h.isdigit(): pn=h;break
    return '%s.%s'%(comp[p['source_component_id']]['name'],pn)
groups=collections.defaultdict(set)
for pid,p in ports.items():
    groups[f(pid)].add(pinname(p))
tgt=[frozenset(g) for g in groups.values()]
refp=[frozenset('%s.%s'%(q['ref'],q['pin']) for q in v['pins']) for v in ref['nets'].values()]
allt=set().union(*tgt); allr=set().union(*refp)
print('target pins',len(allt),'groups',len(tgt),' ref pins',len(allr),'nets',len(refp))
print('pins only in target:',sorted(allt-allr)); print('pins only in ref:',sorted(allr-allt))
# partition compare: each pin's group
gt={p:g for g in tgt for p in g}; gr={p:g for g in refp for p in g}
bad=set()
for p in allr&allt:
    a=gr[p]; b=frozenset(x for x in gt[p] if x in allr)
    if a!=b: bad.add((a,b))
print('differing partitions:',len(bad))
for a,b in bad: print(' REF',sorted(a),'\n TGT',sorted(b))
# duplicate refs
names=collections.Counter(c['name'] for c in comp.values()); print('dup refs',[n for n,c in names.items() if c>1])
```

## Anhang B – parts_pos.py (Vollständigkeit, Seite, Werte)

```python
# AP-15-Pruefer: Vollstaendigkeit, Werte, Seite, Footprint-Klassen und Padlage circuit.json <-> V4.2-Referenz
import json,sys,collections,math
cj=json.load(open(sys.argv[1])); parts=json.load(open(sys.argv[2]))['parts']; ipc=json.load(open(sys.argv[3]))['components']
OX,OY=59.5,-164.9
T=collections.defaultdict(list)
for e in cj: T[e['type']].append(e)
sc={e['source_component_id']:e for e in T['source_component']}
byname={e['name']:e for e in T['source_component']}
pcbc={e['source_component_id']:e for e in T['pcb_component']}
sp={e['source_port_id']:e for e in T['source_port']}
# pad geometry per pcb_port
padsof=collections.defaultdict(list)
for k in ('pcb_smtpad','pcb_plated_hole'):
    for e in T[k]:
        if e.get('pcb_port_id'): padsof[e['pcb_port_id']].append(e)
        else: padsof['_nopport_'+e.get('pcb_component_id','')].append(e)
names=collections.Counter(e['name'] for e in T['source_component'])
print('== Vollstaendigkeit'); print('Ziel',len(names),'Ref',len(parts))
print('fehlend',sorted(set(parts)-set(names))); print('zusaetzlich',sorted(set(names)-set(parts))); print('doppelt',[n for n,c in names.items() if c>1])
def val(e):
    for k in ('resistance','capacitance','inductance'):
        if k in e: return '%s=%s'%(k,e[k])
    return e.get('display_value') or e.get('manufacturer_part_number') or e.get('ftype')
print('== Seite')
for r,p in sorted(parts.items()):
    e=byname.get(r); 
    if not e: continue
    lay=pcbc[e['source_component_id']]['layer']
    exp=p['side'] if p['side'] else ('top')
    if p['ipc_mount']=='THT' and p['side'] is None: continue
    if lay!=exp: print(' SEITE',r,'soll',exp,'ist',lay)
print('== Werte (Ref | V4.2-BOM | Ziel)')
for r,p in sorted(parts.items(),key=lambda x:x[0]):
    e=byname.get(r)
    if e: print(' %-5s %-14s %-40s %s'%(r,p['value'],p['footprint'][:40],val(e)))
```

## Anhang C – padpos.py (Padlage, Pin-Tausch, Padgeometrie)

```python
# AP-15-Pruefer: Padlage (pcb_port/Pad) gegen IPC-Pinkoordinaten (fromKicadPos), Pin-Tausch-Erkennung, Padgeometrie
import json,sys,collections,math
cj=json.load(open(sys.argv[1])); ipc=json.load(open(sys.argv[2]))['components']; parts=json.load(open(sys.argv[3]))['parts']
OX,OY=59.5,-164.9
T=collections.defaultdict(list)
for e in cj: T[e['type']].append(e)
sc={e['source_component_id']:e for e in T['source_component']}
sp={e['source_port_id']:e for e in T['source_port']}
pcbc={e['pcb_component_id']:e for e in T['pcb_component']}
pads=collections.defaultdict(list)
for k in ('pcb_smtpad','pcb_plated_hole'):
    for e in T[k]:
        if e.get('pcb_port_id'): pads[e['pcb_port_id']].append(e)
tp=collections.defaultdict(dict)   # ref -> pin -> list of (x,y,layer,padinfo)
for e in T['pcb_port']:
    s=sp[e['source_port_id']]; c=sc[s['source_component_id']]
    pn=str(s.get('pin_number') or [h for h in s.get('port_hints',[]) if h.isdigit()][0])
    tp[c['name']].setdefault(pn,[]).append((e['x'],e['y'],e.get('layers'),pads.get(e['pcb_port_id'],[]),s['name']))
worst=[];swaps=[];maxd={}
for ref,ci in sorted(ipc.items()):
    md=0
    for pin,pi in ci['pins'].items():
        ex,ey=pi['x_mm']-OX,pi['y_mm']-OY
        cand=tp[ref].get(pin,[])
        if not cand: print('PIN FEHLT',ref,pin); continue
        d=min(math.hypot(x-ex,y-ey) for x,y,*_ in cand)
        md=max(md,d)
        if d>0.5:
            # nearest target pin of same ref
            best=min(((math.hypot(x-ex,y-ey),p2) for p2,l in tp[ref].items() for x,y,*_ in l))
            worst.append((ref,pin,round(d,3),best, parts[ref]['side'], (round(ex,3),round(ey,3)), [(round(x,3),round(y,3)) for x,y,*_ in cand]))
        # side check of pads
        side=pi['side']
        for x,y,lay,pl,nm in cand:
            for p in pl:
                if p['type']=='pcb_smtpad' and side in('top','bottom') and p['layer']!=side: print('PADSEITE',ref,pin,'soll',side,'ist',p['layer'])
    maxd[ref]=md
print('Pads > 0,5 mm:',len(worst))
for w in worst: print(' ',w)
dist=sorted(maxd.items(),key=lambda x:-x[1])[:25]
print('Groesste Max-Abweichung je Bauteil:',[(r,round(d,4)) for r,d in dist])
# Padgeometrie je KiCad-Footprintklasse
geo=collections.defaultdict(set)
for ref,pins in tp.items():
    g=[]
    for pin,l in sorted(pins.items()):
        for x,y,lay,pl,nm in l:
            for p in pl:
                if p['type']=='pcb_smtpad':
                    w,h=(p.get('width'),p.get('height')) if p.get('shape')!='circle' else (p.get('radius'),0)
                    g.append(('smd',round(min(w,h),2),round(max(w,h),2)))
                else:
                    g.append(('pth',p.get('shape'),p.get('hole_diameter') or p.get('hole_width'),p.get('outer_diameter') or p.get('outer_width')))
    geo[parts[ref]['footprint']].add((ref,tuple(sorted(set(g)))))
for fp,s in sorted(geo.items()):
    kinds=collections.defaultdict(list)
    for ref,g in s: kinds[g].append(ref)
    print('\n',fp)
    for g,refs in kinds.items(): print('   ',len(refs),sorted(refs)[:6],g)
```

## Anhang D – lookup.py (Netz eines Pins)

```python
# AP-15-Pruefer: Netz eines Pins im Ziel-circuit.json (Union-Find wie indep_diff.py) inkl. Pinlabel
import json,sys,collections
cj=json.load(open(sys.argv[1]))
comp={e['source_component_id']:e for e in cj if e['type']=='source_component'}
ports={e['source_port_id']:e for e in cj if e['type']=='source_port'}
nets={e['source_net_id']:e['name'] for e in cj if e['type']=='source_net'}
par={}
def f(x):
    par.setdefault(x,x)
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
for e in cj:
    if e['type']=='source_trace':
        ids=e.get('connected_source_port_ids',[])+e.get('connected_source_net_ids',[])
        for i in ids[1:]: par[f(i)]=f(ids[0])
    if e['type']=='source_component_internal_connection':
        ids=e['source_port_ids']
        for i in ids[1:]: par[f(i)]=f(ids[0])
lab={};grp=collections.defaultdict(list);gname={}
for pid,p in ports.items():
    pn=p.get('pin_number') or [h for h in p.get('port_hints',[]) if h.isdigit()][0]
    k='%s.%s'%(comp[p['source_component_id']]['name'],pn); lab[k]=(pid,p['name'])
    grp[f(pid)].append('%s.%s(%s)'%(comp[p['source_component_id']]['name'],pn,p['name']))
for nid,n in nets.items(): gname.setdefault(f(nid),[]).append(n)
for q in sys.argv[2:]:
    pid,nm=lab[q]; r=f(pid)
    print('%-8s %-10s net=%s : %s'%(q,nm,gname.get(r,['-']),' '.join(sorted(grp[r]))[:400]))
```
