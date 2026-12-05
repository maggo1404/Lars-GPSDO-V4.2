#!/usr/bin/env python3
"""Self-test for tools/netlist_diff.py (AP-03). Run: python3 tools/test_netlist_diff.py -v

Uses artificially manipulated copies of the AP-02 reference netlist. Also checks the AP-02 output format
independently (consistency of the JSON and an independent re-parse of the IPC files per
docs/03_verification_plan.md §0).
"""
import contextlib
import copy
import io
import json
import os
import shutil
import sys
import tempfile
import unittest
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import netlist_diff as nd  # noqa: E402

REF = os.path.join(ROOT, "hardware", "reference", "v4_2_netlist.json")
REF_JLC = os.path.join(ROOT, "hardware", "reference", "v4_2_netlist_jlc.json")
TEMPLATE = os.path.join(ROOT, "hardware", "intended_changes.json")
IPC = {REF: ("GPSDO V4_2.GERBER.zip", "PCBWay_netlist.ipc"),
       REF_JLC: ("JLCPCB_production.zip", "JLCPCB_production/netlist.ipc")}


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def to_simple(doc):
    """AP-02 format -> simple target format {"nets": {name: ["REF.PIN", ...]}}."""
    return {"nets": {k: ["%s.%s" % (p["ref"], p["pin"]) for p in v["pins"]] for k, v in doc["nets"].items()}}


class Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.doc = load(REF)
        cls.simple = to_simple(cls.doc)
        cls.tmp = tempfile.mkdtemp(prefix="netlist_diff_test_")

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def target(self):
        return copy.deepcopy(self.simple)

    def write(self, name, obj):
        p = os.path.join(self.tmp, name)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(obj, f)
        return p

    def check(self, tgt, changes=None, strict_nc=False, restrict=False):
        tp = self.write("target.json", tgt)
        cp = self.write("chg.json", {"changes": changes}) if changes is not None else None
        code, report, det = nd.run(REF, tp, cp, strict_nc, restrict)
        return code, report, det

    def counts(self, res):
        return {k: len(res[k]) for k in nd.DEVIATION_KEYS if res[k]}


class TestReferenceFormat(unittest.TestCase):
    """Independent check of the AP-02 output."""

    def test_json_consistent(self):
        for path in (REF, REF_JLC):
            doc = load(path)
            self.assertEqual(nd.validate_reference_doc(doc), [], path)
            s = doc["summary"]
            self.assertEqual((s["nets"], s["pins"], s["components"]), (161, 476, 189))

    def test_independent_ipc_parse(self):
        """Re-parse the IPC per §0 (net [3:17], ref [20:26], pin [26:31], ignore VIA) and compare pin sets."""
        for path, (zname, member) in IPC.items():
            with zipfile.ZipFile(os.path.join(ROOT, zname)) as z:
                text = z.read(member).decode("utf-8", "replace")
            nets = {}
            for line in text.splitlines():
                if line[:3] not in ("317", "327"):
                    continue
                ref = line[20:26].strip()
                if ref == "VIA":
                    continue
                net, pin = line[3:17].strip(), line[26:31].strip().lstrip("-")
                nets.setdefault(net, set()).add((ref, pin))
            doc = load(path)
            got = {k: {(p["ref"], p["pin"]) for p in v["pins"]} for k, v in doc["nets"].items()}
            self.assertEqual(got, nets, path)
            self.assertEqual(len(nets), 161)
            self.assertEqual(sum(len(v) for v in nets.values()), 476)


class TestIdentity(Base):
    def test_self_ap02_format(self):
        code, report, det = nd.run(REF, REF, None)
        self.assertEqual(code, 0)
        self.assertEqual(nd.count_deviations(det["result"]), 0)
        self.assertEqual(det["result"]["name_hints"], [])
        self.assertIn("PASS", report)

    def test_self_simple_format(self):
        code, _, det = self.check(self.target())
        self.assertEqual(code, 0)
        self.assertEqual(nd.count_deviations(det["result"]), 0)

    def test_jlc_self(self):
        self.assertEqual(nd.run(REF_JLC, REF_JLC, None)[0], 0)

    def test_pcbway_vs_jlc_only_rv2(self):
        code, _, det = nd.run(REF, REF_JLC, None)
        self.assertEqual(code, 1)
        res = det["result"]
        self.assertEqual(self.counts(res), {"moved_pins": 2})
        self.assertEqual(sorted(m["pin"] for m in res["moved_pins"]), ["RV2.1", "RV2.3"])

    def test_cli_with_template(self):
        tp = self.write("t.json", self.target())
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(nd.main([tp, "--changes", TEMPLATE]), 0)
            self.assertEqual(nd.main([REF_JLC, "--changes", "none"]), 1)
            self.assertEqual(nd.main([os.path.join(self.tmp, "missing.json")]), 2)


class TestDetection(Base):
    def test_merge(self):
        t = self.target()
        t["nets"]["+12V"] += t["nets"].pop("+8V")
        code, report, det = self.check(t)
        self.assertEqual(code, 1)
        self.assertEqual(self.counts(det["result"]), {"merged": 1})
        self.assertIn("Zusammengelegte Netze", report)

    def test_merge_nc_into_net(self):
        t = self.target()
        t["nets"]["GND"] += t["nets"].pop("3-SFOUT-PAD10)")
        self.assertEqual(self.counts(self.check(t)[2]["result"]), {"merged": 1})

    def test_split(self):
        t = self.target()
        g = sorted(t["nets"]["GND"])
        t["nets"]["GND"], t["nets"]["GND2"] = g[:40], g[40:]
        code, report, det = self.check(t)
        self.assertEqual(code, 1)
        self.assertEqual(self.counts(det["result"]), {"split": 1})
        self.assertIn("Aufgespaltene Netze", report)

    def test_split_two_pin_net(self):
        t = self.target()
        name = next(k for k, v in self.doc["nets"].items() if v["pin_count"] == 2)
        a, b = t["nets"][name]
        t["nets"][name], t["nets"]["NEW"] = [a], [b]
        self.assertEqual(self.counts(self.check(t)[2]["result"]), {"split": 1})

    def test_moved_pin(self):
        t = self.target()
        p = sorted(t["nets"]["GND"])[5]
        t["nets"]["GND"].remove(p)
        t["nets"]["+12V"].append(p)
        res = self.check(t)[2]["result"]
        self.assertEqual(self.counts(res), {"moved_pins": 1})
        self.assertEqual(res["moved_pins"][0]["pin"], p)

    def test_missing_pin(self):
        t = self.target()
        p = t["nets"]["+12V"].pop()
        res = self.check(t)[2]["result"]
        self.assertEqual(self.counts(res), {"missing_pins": 1})
        self.assertEqual(res["missing_pins"][0]["pin"], p)

    def test_extra_pin(self):
        t = self.target()
        t["nets"]["GND"].append("U13.17")
        res = self.check(t)[2]["result"]
        self.assertEqual(self.counts(res), {"extra_pins": 1})
        self.assertEqual(res["extra_pins"][0]["pin"], "U13.17")

    def test_missing_part(self):
        t = self.target()
        for k in t["nets"]:
            t["nets"][k] = [p for p in t["nets"][k] if not p.startswith("R85.")]
        res = self.check(t)[2]["result"]
        self.assertEqual(self.counts(res), {"missing_parts": 1})
        self.assertEqual(res["missing_parts"][0]["ref"], "R85")

    def test_extra_part(self):
        t = self.target()
        t["nets"]["GND"].append("X99.1")
        t["nets"]["+12V"].append("X99.2")
        res = self.check(t)[2]["result"]
        self.assertEqual(self.counts(res), {"extra_parts": 1})
        self.assertEqual(res["extra_parts"][0]["ref"], "X99")

    def test_extra_part_without_pins_declared(self):
        t = self.target()
        t["components"] = ["MECH1"]
        self.assertEqual(self.counts(self.check(t)[2]["result"]), {"extra_parts": 1})

    def test_renamed_ref_detected(self):
        t = self._rename(self.target(), "R85", "R185")
        self.assertEqual(self.counts(self.check(t)[2]["result"]), {"missing_parts": 1, "extra_parts": 1})

    def test_nc_lenient_and_strict(self):
        t = self.target()
        del t["nets"]["3-SFOUT-PAD10)"]
        code, _, det = self.check(t)
        self.assertEqual(code, 0)
        self.assertEqual(det["result"]["nc_info"][0]["pin"], "U13.10")
        code, _, det = self.check(t, strict_nc=True)
        self.assertEqual(code, 1)
        self.assertEqual(self.counts(det["result"]), {"missing_pins": 1})

    def test_name_is_only_a_hint(self):
        t = self.target()
        t["nets"]["P12V"] = t["nets"].pop("+12V")
        t["nets"]["VCC_LOGIC"] = t["nets"].pop("VCC?LOGIC")
        t["nets"]["CONTROLLER/1MHZ"] = t["nets"].pop("ONTROLLER/1MHZ")
        code, report, det = self.check(t)
        self.assertEqual(code, 0)
        hints = det["result"]["name_hints"]
        self.assertEqual(len(hints), 1)  # VCC_LOGIC and the full 1MHZ name match; P12V does not
        self.assertIn("P12V", hints[0]["target_net"])
        self.assertIn("Namenshinweise", report)

    def test_pin_name_normalisation(self):
        t = self.target()
        t["nets"]["GND"] = [p.split(".")[0] + ".pin" + p.split(".")[1] for p in t["nets"]["GND"]]
        self.assertEqual(self.check(t)[0], 0)

    def test_restrict_to_target_parts(self):
        keep = {"R16", "R17", "R18", "U5", "Q1"}
        t = {"nets": {}}
        for k, pins in self.simple["nets"].items():
            sel = [p for p in pins if p.split(".")[0] in keep]
            if sel:
                t["nets"][k] = sel
        self.assertEqual(self.check(t)[0], 1)  # whole board: many missing parts
        self.assertEqual(self.check(t, restrict=True)[0], 0)
        t["nets"]["GND"].append("U5.99")
        self.assertEqual(self.counts(self.check(t, restrict=True)[2]["result"]), {"extra_pins": 1})

    def test_all_kinds_at_once(self):
        t = self.target()
        t["nets"]["+12V"] += t["nets"].pop("+8V")                       # merge
        g = sorted(t["nets"]["GND"])
        t["nets"]["GND"], t["nets"]["GND2"] = g[:40], g[40:]            # split
        mv = t["nets"]["CLK"].pop()                                     # move
        t["nets"]["MISO"].append(mv)
        t["nets"]["SS"].pop()                                           # missing pin
        t["nets"]["RESET"].append("U13.17")                             # extra pin
        for k in t["nets"]:
            t["nets"][k] = [p for p in t["nets"][k] if not p.startswith("C1.")]  # missing part
        t["nets"]["1PPS"].append("X1.1")                                # extra part
        res = self.check(t)[2]["result"]
        self.assertEqual(set(self.counts(res)), set(nd.DEVIATION_KEYS))

    @staticmethod
    def _rename(t, old, new, pin_map=None):
        pin_map = pin_map or {}
        for k, pins in t["nets"].items():
            out = []
            for p in pins:
                r, n = p.split(".", 1)
                out.append("%s.%s" % (new, pin_map.get(n, n)) if r == old else p)
            t["nets"][k] = out
        return t


class TestChanges(Base):
    def assertPass(self, tgt, changes):
        code, report, det = self.check(tgt, changes)
        self.assertEqual(code, 0, report)
        self.assertTrue(all(ok for _, ok, _ in det["changes"]), det["changes"])
        self.assertGreater(nd.count_deviations(det["raw"]), 0)  # there really was a deviation
        return det

    def assertFailChange(self, tgt, changes):
        code, report, det = self.check(tgt, changes)
        self.assertEqual(code, 1)
        self.assertFalse(all(ok for _, ok, _ in det["changes"]))
        self.assertIn("FEHLER", report)

    def test_template(self):
        doc = load(TEMPLATE)
        self.assertEqual(nd.load_changes(TEMPLATE), [])
        self.assertEqual(doc["changes"], [])
        for ex in doc["_examples"]:
            self.assertIn(ex["type"], nd.CHANGE_TYPES)
            self.assertTrue(ex["id"] and ex["reason"])

    def test_remove_part(self):
        t = self.target()
        for k in t["nets"]:
            t["nets"][k] = [p for p in t["nets"][k] if not p.startswith("U10.")]
        self.assertPass(t, [{"id": "C1", "type": "remove_part", "ref": "U10"}])
        self.assertFailChange(self.target(), [{"type": "remove_part", "ref": "U10"}])  # not realized
        self.assertFailChange(t, [{"type": "remove_part", "ref": "U10"}, {"type": "remove_part", "ref": "ZZ9"}])

    def test_add_part(self):
        t = self.target()
        t["nets"]["GND"].append("U20.2")
        t["nets"]["+12V"].append("U20.1")
        t["nets"]["EFC_NEW"] = ["U20.3"]
        self.assertPass(t, [{"type": "add_part", "ref": "U20"}])
        self.assertFailChange(self.target(), [{"type": "add_part", "ref": "U20"}])
        self.assertFailChange(t, [{"type": "add_part", "ref": "U20"}, {"type": "add_part", "ref": "R85"}])

    def test_add_part_does_not_hide_merge(self):
        t = self.target()
        t["nets"]["GND"].append("U20.1")
        t["nets"]["+12V"].append("U20.1")  # same pin in two nets -> short
        code, _, det = self.check(t, [{"type": "add_part", "ref": "U20"}])
        self.assertEqual(code, 1)
        self.assertEqual(self.counts(det["result"]), {"merged": 1})

    def test_rename_ref(self):
        t = TestDetection._rename(self.target(), "R85", "R185")
        self.assertPass(t, [{"type": "rename_ref", "from": "R85", "to": "R185"}])
        self.assertFailChange(self.target(), [{"type": "rename_ref", "from": "R85", "to": "R185"}])

    def test_rename_ref_with_pin_map(self):
        t = TestDetection._rename(self.target(), "Q1", "Q101", {"1": "2", "2": "1"})
        code, _, _ = self.check(t, [{"type": "rename_ref", "from": "Q1", "to": "Q101"}])
        self.assertEqual(code, 1)  # pins swapped -> not explained without pin_map
        self.assertPass(t, [{"type": "rename_ref", "from": "Q1", "to": "Q101", "pin_map": {"1": "2", "2": "1"}}])

    def test_move_pin(self):
        t = self.target()
        t["nets"]["GND"].remove("U13.8")
        t["nets"]["+12V"].append("U13.8")
        self.assertPass(t, [{"type": "move_pin", "pin": "U13.8", "from_net": "GND", "to_net": "+12V"}])
        self.assertPass(t, [{"type": "move_pin", "pin": "U13.8", "from_net": "pin:A1.4",
                             "to_net": "pin:" + self.simple["nets"]["+12V"][0]}])
        self.assertFailChange(t, [{"type": "move_pin", "pin": "U13.8", "from_net": "+8V", "to_net": "+12V"}])
        self.assertFailChange(t, [{"type": "move_pin", "pin": "U13.8", "to_net": "GND"}])  # no effect
        # change listed but target unchanged -> residual deviation
        code, _, det = self.check(self.target(), [{"type": "move_pin", "pin": "U13.8", "to_net": "+12V"}])
        self.assertEqual(code, 1)
        self.assertEqual(self.counts(det["result"]), {"moved_pins": 1})

    def test_rv2_jlc_variant(self):
        chg = [{"type": "move_pin", "pin": "RV2.1", "to_net": "pin:R103.2"},
               {"type": "move_pin", "pin": "RV2.3", "to_net": "pin:R104.1"}]
        cp = self.write("rv2.json", {"changes": chg})
        code, report, _ = nd.run(REF, REF_JLC, cp)
        self.assertEqual(code, 0, report)

    def test_add_net(self):
        t = self.target()
        for p in ("U13.8", "R85.1"):
            for k in t["nets"]:
                if p in t["nets"][k]:
                    t["nets"][k].remove(p)
        t["nets"]["EFC"] = ["U13.8", "R85.1"]
        self.assertPass(t, [{"type": "add_net", "net": "EFC", "pins": ["U13.8", "R85.1"]}])
        self.assertFailChange(t, [{"type": "add_net", "net": "GND", "pins": ["U13.8"]}])

    def test_add_net_with_added_part(self):
        t = self.target()
        t["nets"]["GND"].remove("U13.8")
        t["nets"]["EFC"] = ["U13.8", "U20.3"]
        t["nets"]["+12V"].append("U20.1")
        self.assertPass(t, [{"type": "add_part", "ref": "U20"},
                            {"type": "add_net", "net": "EFC", "pins": ["U13.8", "U20.3"]}])

    def test_merge_nets_truncated_name(self):
        t = self.target()
        t["nets"]["+12V"] += t["nets"].pop("5V?OCXO")
        self.assertPass(t, [{"type": "merge_nets", "nets": ["+12V", "5V OCXO"]}])
        t = self.target()
        t["nets"]["GND"] += t["nets"].pop("ONTROLLER/1MHZ")
        self.assertPass(t, [{"type": "merge_nets", "nets": ["GND", "controller/1mhz"]}])
        self.assertFailChange(t, [{"type": "merge_nets", "nets": ["GND", "NOPE"]}])

    def test_only_listed_deviation_suppressed(self):
        t = self.target()
        t["nets"]["GND"].remove("U13.8")
        t["nets"]["+12V"].append("U13.8")
        t["nets"]["SS"].pop()
        code, _, det = self.check(t, [{"type": "move_pin", "pin": "U13.8", "to_net": "+12V"}])
        self.assertEqual(code, 1)
        self.assertEqual(self.counts(det["result"]), {"missing_pins": 1})

    def test_bad_change_file(self):
        p = self.write("bad.json", {"changes": [{"type": "explode"}]})
        with self.assertRaises(nd.InputError):
            nd.load_changes(p)


if __name__ == "__main__":
    unittest.main()
