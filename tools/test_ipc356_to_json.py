#!/usr/bin/env python3
"""Self-test for tools/ipc356_to_json.py (AP-02). Run: python3 tools/test_ipc356_to_json.py -v

The IPC files are read directly from the zips in the repo root
(``GPSDO V4_2.GERBER.zip`` -> ``PCBWay_netlist.ipc``, ``JLCPCB_production.zip`` -> ``JLCPCB_production/netlist.ipc``).
"""
import collections
import json
import os
import sys
import unittest
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import ipc356_to_json as conv  # noqa: E402

REF_DIR = os.path.join(ROOT, "hardware", "reference")
POS = [os.path.join(ROOT, "GPSDO V4_2-top.pos"), os.path.join(ROOT, "GPSDO V4_2-bottom.pos")]
BOM = os.path.join(ROOT, "GPSDO V4_2-BOM.csv")

# Expected counts. docs/03_verification_plan.md §0 states "161 Bauteil-Refs"; the IPC, the BOM and
# the .pos files all contain 189 refs (161 is the net count). 189 is the verified value.
EXP_NETS, EXP_PINS, EXP_COMPONENTS, EXP_VIAS = 161, 476, 189, 117


def _read_zip(zname, member):
    with zipfile.ZipFile(os.path.join(ROOT, zname)) as z:
        return z.read(member).decode("utf-8", "replace")


def _load(text, src):
    recs, vias, _ = conv.parse_ipc356(text)
    return conv.build_netlist(recs, vias, src)


def _pinsets(nl):
    return {n: frozenset((p["ref"], p["pin"]) for p in v["pins"]) for n, v in nl["nets"].items()}


class TestIPC(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pcbway = _load(_read_zip("GPSDO V4_2.GERBER.zip", "PCBWay_netlist.ipc"),
                           "GPSDO V4_2.GERBER.zip:PCBWay_netlist.ipc")
        cls.jlc = _load(_read_zip("JLCPCB_production.zip", "JLCPCB_production/netlist.ipc"),
                        "JLCPCB_production.zip:netlist.ipc")
        with open(BOM, encoding="utf-8-sig") as f:
            cls.bom = conv.parse_bom(f.read())
        cls.pos = collections.OrderedDict()
        for p in POS:
            with open(p, encoding="utf-8") as f:
                cls.pos.update(conv.parse_pos(f.read()))

    def test_counts(self):
        for nl in (self.pcbway, self.jlc):
            s = nl["summary"]
            self.assertEqual(s["nets"], EXP_NETS)
            self.assertEqual(s["pins"], EXP_PINS)
            self.assertEqual(s["components"], EXP_COMPONENTS)
            self.assertEqual(s["via_records_ignored"], EXP_VIAS)
            self.assertEqual(s["pin_net_conflicts"], [])
            self.assertEqual(sum(v["pin_count"] for v in nl["nets"].values()), EXP_PINS)
            self.assertEqual(sum(c["pin_count"] for c in nl["components"].values()), EXP_PINS)

    def test_heater_parts(self):
        comps = self.pcbway["components"]
        r = ["R%d" % i for i in range(22, 76)]
        q = ["Q%d" % i for i in range(1, 10)]
        self.assertEqual(len(r), 54)
        for ref in r + q:
            self.assertIn(ref, comps)
            self.assertTrue(all(p["side"] == "bottom" for p in comps[ref]["pins"].values()), ref)
            self.assertEqual(self.bom[ref]["value"], "68R" if ref.startswith("R") else "AO3400A")

    def test_names_and_classes(self):
        nets = self.pcbway["nets"]
        for n in ("GND", "+12V", "VCC?OCXO", "ONTROLLER/1MHZ", "VC", "F-ADJUST", "V-REF"):
            self.assertIn(n, nets)
        self.assertEqual(nets["VCC?OCXO"]["name"], "VCC OCXO")
        self.assertTrue(all(len(n) <= 14 for n in nets))
        self.assertEqual(nets["CTED-(H3-PAD1)"]["kind"], "unconnected")
        self.assertEqual(nets["NET-(Q1-G)"]["kind"], "auto")
        self.assertEqual(nets["+5C"]["kind"], "named")
        self.assertTrue(nets["+5C"]["single_pin"])
        vc = {(p["ref"], p["pin"]) for p in nets["VC"]["pins"]}
        self.assertEqual(vc, {("C32", "1"), ("L1", "2"), ("TP1", "1"), ("U10", "5"), ("U11", "1")})
        # mounting hole with 3 pad records (THT + top + bottom ring) -> one THT pin
        h3 = self.pcbway["components"]["H3"]
        self.assertEqual(h3["pin_count"], 1)
        self.assertEqual(h3["pins"]["1"]["type"], "THT")
        # unit conversion: A1 pad 1 X = 40900 * 0.00254 mm = 103.886 mm (= A1 PosX in top.pos)
        self.assertAlmostEqual(self.pcbway["components"]["A1"]["pins"]["1"]["x_mm"], 103.886, places=3)

    def test_pcbway_vs_jlc(self):
        a, b = _pinsets(self.pcbway), _pinsets(self.jlc)
        self.assertEqual(set(a), set(b))
        diff = sorted(n for n in a if a[n] != b[n])
        # only known difference: RV2 rotated, ends 1/3 swapped (see hardware/reference/README.md)
        self.assertEqual(diff, ["ET-(R103-PAD2)", "ET-(R104-PAD1)"])
        self.assertIn(("RV2", "3"), a["ET-(R103-PAD2)"])
        self.assertIn(("RV2", "1"), b["ET-(R103-PAD2)"])

    def test_bom_pos_ipc_consistent(self):
        refs = set(self.pcbway["components"])
        self.assertEqual(set(self.bom), refs)
        self.assertEqual(set(refs) - set(self.pos), {"H1", "H2", "H3", "H4"})
        self.assertEqual(set(self.pos) - refs, set())
        # same footprint -> same pad count
        fp = collections.defaultdict(set)
        for ref, c in self.pcbway["components"].items():
            fp[self.bom[ref]["footprint"]].add(c["pin_count"])
        self.assertTrue(all(len(v) == 1 for v in fp.values()), dict(fp))
        # bottom .pos X is mirrored: board x = -PosX
        parts = conv.merge_parts(self.bom, self.pos, self.pcbway)
        c32 = parts["C32"]
        self.assertEqual(c32["side"], "bottom")
        self.assertAlmostEqual(c32["x_mm"], self.pcbway["components"]["C32"]["pins"]["1"]["x_mm"], places=2)

    def test_reference_files_up_to_date(self):
        for fname, nl in (("v4_2_netlist.json", self.pcbway), ("v4_2_netlist_jlc.json", self.jlc)):
            path = os.path.join(REF_DIR, fname)
            with open(path, encoding="utf-8") as f:
                ref = json.load(f)
            self.assertEqual(ref["summary"], json.loads(json.dumps(nl["summary"])), fname)
            self.assertEqual(ref["nets"], json.loads(json.dumps(nl["nets"])), fname)
        with open(os.path.join(REF_DIR, "v4_2_parts.json"), encoding="utf-8") as f:
            parts = json.load(f)
        self.assertEqual(parts["count"], EXP_COMPONENTS)


if __name__ == "__main__":
    unittest.main()
