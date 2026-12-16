#!/usr/bin/env python3
"""Behavior test for lint_skills.py on synthetic skill trees (temp folders only)."""
import importlib.util
import json
import sys
import tempfile
from pathlib import Path

spec = importlib.util.spec_from_file_location("lint_skills", Path(__file__).with_name("lint_skills.py"))
ls = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ls)

EM = chr(0x2014)
CLOUD = 'compatibility: "Cloud-safe: anywhere"'
MAC = "compatibility: \"macOS, Anthony's Mac only\""


def build(root: Path, skills: dict, plugins: dict) -> None:
    for name, (compat, body) in skills.items():
        (root / name).mkdir()
        (root / name / "SKILL.md").write_text(
            f"---\nname: {name}\ndescription: Does {name}.\n{compat}\n---\n\n{body}\n", encoding="utf-8")
    (root / ".claude-plugin").mkdir()
    (root / ".claude-plugin" / "marketplace.json").write_text(json.dumps({
        "name": "t", "owner": {"name": "t"},
        "plugins": [{"name": p, "source": "./", "strict": False, "skills": ["./" + s for s in ss]}
                    for p, ss in plugins.items()]}), encoding="utf-8")


def run(skills, plugins):
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        build(root, skills, plugins)
        return ls.lint(root)


checks = []
good = {"alpha": (CLOUD, "Use $PROJECTS_ROOT."), "beta": (MAC, "Runs /Users/anthony/x " + EM + " fine on the Mac.")}
plugins = {"anthony-cloud-safe": ["alpha"], "anthony-mac": ["beta"]}
problems, kinds = run(good, plugins)
checks.append(("clean tree passes (mac-only may keep Mac paths and dashes)", problems == []))
checks.append(("kinds detected", kinds == {"alpha": "cloud-safe", "beta": "mac-only"}))

problems, _ = run({"alpha": (CLOUD, "See ~/.claude/x and /Users/anthony/y " + EM)}, {"anthony-cloud-safe": ["alpha"]})
checks.append(("cloud-safe path and dash hits", len(problems) == 3))

problems, _ = run({"alpha": ("", "x")}, {"anthony-cloud-safe": ["alpha"]})
checks.append(("missing compatibility fails", any("compatibility must" in p for p in problems)))

problems, _ = run(good, {"anthony-cloud-safe": ["alpha", "beta"]})
checks.append(("mac-only skill in cloud plugin fails", any("beta is mac-only" in p for p in problems)))

problems, _ = run(good, {"anthony-cloud-safe": ["alpha"]})
checks.append(("unlisted skill fails", any("beta is not listed" in p for p in problems)))

problems, _ = run({"alpha": (CLOUD + "\nversion: 1.0.0", "x")}, {"anthony-cloud-safe": ["alpha"]})
checks.append(("non-upload key in cloud-safe fails", any("not allowed for upload" in p for p in problems)))

problems, _ = run(good, {"anthony-cloud-safe": ["alpha", "gamma"], "anthony-mac": ["beta"]})
checks.append(("missing skill path fails", any("missing skill path ./gamma" in p for p in problems)))

problems, _ = run({"alpha": (CLOUD + "\nlicense: MIT: see notes", "x")}, {"anthony-cloud-safe": ["alpha"]})
checks.append(("unquoted ': ' in a frontmatter value fails", any("license needs quotes" in p for p in problems)))

problems, _ = run({"alpha": (CLOUD + '\nlicense: "MIT: see notes"', "x")}, {"anthony-cloud-safe": ["alpha"]})
checks.append(("quoted ': ' in a frontmatter value passes", problems == []))

codex = 'metadata: {"compatibility": "Cloud-safe: portable"}'
problems, kinds = run({"alpha": (codex, "OK")}, {"anthony-cloud-safe": ["alpha"]})
checks.append(("Codex metadata passes", not problems and kinds == {"alpha": "cloud-safe"}))
problems, _ = run({"alpha": (codex, "See ~/.claude/foo")}, {"anthony-cloud-safe": ["alpha"]})
checks.append(("Codex still checks paths", any("path" in p for p in problems)))
problems, _ = run({"alpha": (MAC + "\n" + codex, "x")}, {"anthony-cloud-safe": ["alpha"]})
checks.append(("ambiguous compatibility fails", any("one compatibility" in p for p in problems)))

failed = [name for name, ok in checks if not ok]
for name in failed:
    print(f"FAIL: {name}")
print(f"test_lint_skills: {len(checks) - len(failed)}/{len(checks)} passed")
sys.exit(1 if failed else 0)
