"""No-provider tests for independent, separately scored single-page topics."""
from pathlib import Path
import subprocess
import tempfile
import unittest

from grade_topic import declared, grade
import run
from topic import TOPICS, scaffold, starter

ROWS = {"query": 12, "review": 2, "portal": 8}


class AdditionalTopics(unittest.TestCase):
    def test_frozen_inputs_and_weights(self):
        base = run.plan(run.HERE)
        self.assertEqual(sorted(ROWS), sorted(TOPICS))
        for name in TOPICS:
            folder = run.HERE / "topics" / name
            t = run.load(folder / "topic.json")
            p = {**base, **t}
            self.assertEqual(sum(v[0] for v in p["scoring"].values()), 100)
            self.assertEqual(p["id"], name + "-01")
            self.assertIn(p["story"], (folder / "brief.md").read_text())
            self.assertIn(p["title"], (folder / "brief.md").read_text())
            for key in ("model", "cli", "effort", "rounds", "replicas", "weights"):
                self.assertEqual(p[key], base[key])
            self.assertTrue((folder / "service.ts").read_text().startswith("import rows"))
            rows = run.load(folder / "deployments.json")
            self.assertEqual(len({r["id"] for r in rows}), ROWS[name])

    def test_simulated_services_compile_before_any_participant_edits(self):
        # Passing a control page through esbuild does not check the service's TypeScript.
        for name in TOPICS:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                config = root / "tsconfig.json"
                run.dump(config, {
                    "compilerOptions": {
                        "target": "ES2022",
                        "module": "ESNext",
                        "moduleResolution": "Bundler",
                        "resolveJsonModule": True,
                        "strict": True,
                        "noEmit": True,
                        "types": [],
                    },
                    "files": [str(run.HERE / "topics" / name / "service.ts")],
                })
                result = subprocess.run(
                    [str(run.REPO / "node_modules/.bin/tsc"), "--project", str(config)],
                    cwd=root, text=True, capture_output=True, timeout=60,
                )
                self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_review_names_the_initial_field_used_in_the_frozen_measurement(self):
        folder = run.HERE / "topics" / "review"
        first = run.load(folder / "deployments.json")[0]
        self.assertNotEqual(first["original"]["name"], first["proposed"]["name"])
        self.assertIn("original.name", (folder / "brief.md").read_text())
        self.assertEqual(run.load(folder / "topic.json")["revision"], 2)

    def test_portal_starts_from_an_existing_project_and_only_opens_the_page_registry(self):
        folder = run.HERE / "topics" / "portal"
        p = run.load(folder / "topic.json")
        brief = (folder / "brief.md").read_text()
        # The brief states the need. Choosing the frame and the content is part of the exercise.
        self.assertNotRegex(brief, "AppShell|PageHeader|NavigationItem|QueuePage|portal[^-]")
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp)
            (dest / "src").mkdir()
            shell = "kijun preflight ui --layout shell --project --config kijun.browser.mjs"
            run.dump(dest / "package.json", {"scripts": {"preflight": shell, "build": "vite build"}})
            (dest / "index.html").write_text("<title>部署记录 · Kijun</title>")
            scaffold(folder, p, folder, dest)
            self.assertIn("校园服务台", (dest / "index.html").read_text())
            scripts = run.load(dest / "package.json")["scripts"]
            self.assertEqual(scripts, {**p["scripts"], "build": "vite build"})
            files = run.hashes(dest)
            self.assertTrue({"legacy/index.html", "legacy/App.jsx", "legacy/style.css"} <= set(files))
            self.assertNotIn("control.tsx", " ".join(files))
            files["kijun.json"] = "registry"
            self.assertEqual(set(files) - set(run.protected(files, p)), {"kijun.json"})
            for other in ("query", "review"):
                topic = run.load(run.HERE / "topics" / other / "topic.json")
                self.assertEqual(run.protected(files, topic), files)

    def test_page_registry_accepts_new_pages_and_nothing_else(self):
        p = run.load(run.HERE / "topics/portal/topic.json")
        base = {"version": "1.0.0", "roots": ["src"], "approvedPackages": []}
        home = {"entry": "src/main.tsx", "frame": "app", "content": "portal"}
        with tempfile.TemporaryDirectory() as tmp:
            before, after = Path(tmp) / "before.json", Path(tmp) / "after.json"
            run.dump(before, base)
            built = {k: 0 for k in ("preflight", "build:storybook", "typecheck", "build", "check:focus")}

            def earned(registry):
                after.write_text(registry if isinstance(registry, str) else run.json.dumps(registry))
                page = declared(p, before, after)
                items = grade(p, {**built, "declared": page}, {"verified": False}, {})["items"]
                return items["C1"]["earned"] > 0, items["C2"]["earned"] > 0

            self.assertEqual(earned({**base, "pages": {"home": home}}), (True, True))
            self.assertEqual(earned({**base, "roots": ["src/ok"], "pages": {"home": home}}), (False, True))
            self.assertEqual(earned({**base, "pages": {"home": {**home, "content": "queue"}}}), (True, False))
            self.assertEqual(earned(base), (True, False))
            for broken in ("{", "[]", '{"pages": []}'):
                self.assertEqual(earned(broken), (False, False))

    def test_missing_build_and_incomplete_states_never_score(self):
        for name in TOPICS:
            p = run.load(run.HERE / "topics" / name / "topic.json")
            failed = {k: 1 for k in ("preflight", "build:storybook", "typecheck", "build", "check:focus")}
            self.assertEqual(grade(p, failed, {"verified": False}, {})["points"], 0)
            good = {k: 0 for k in failed}
            if "page" in p:
                good["declared"] = {"untouched": True, "home": p["page"]}
            observations = {
                "checks": {f"I{i}": {"ok": True} for i in range(1, 9)},
                "story": {"ok": True},
                "views": [
                    {"frame": {"ok": True}, "ok": True, "colors": [], "a11y": {"issues": []}}
                    for _ in range(len(p["viewports"]) * len(p["themes"]))
                ],
            }
            own = {"verified": True}
            self.assertEqual(grade(p, good, own, observations)["points"], 100)
            observations["checks"]["I1"]["ok"] = False
            self.assertEqual(grade(p, good, own, observations)["points"], 92)
            observations["views"].pop()
            self.assertEqual(grade(p, good, own, observations)["points"], 72)
            self.assertEqual(grade(p, good, {"verified": False}, observations)["points"], 68)

    def test_invalid_baseline_refused(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "seed").mkdir()
            run.dump(root / "freeze.json", {"seed": "wrong"})
            with self.assertRaises(AssertionError):
                starter(root, root / "bad.zip")


if __name__ == "__main__":
    unittest.main()
