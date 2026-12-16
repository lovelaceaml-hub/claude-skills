#!/usr/bin/env python3
"""Lint the skill split and the plugin marketplace.

Checks, for every active skill folder (top level, not hidden, not a symlink):
  - SKILL.md has frontmatter with `name` equal to the folder, a `description`,
    no plain (unquoted) value holding ": " or " #", which YAML rejects or cuts,
    and a `compatibility` (also accepted in inline JSON metadata) that is either cloud-safe or mac-only:
      compatibility: "Cloud-safe: ..."
      compatibility: "macOS, Anthony's Mac only"
  - cloud-safe skills (the ones uploaded to claude.ai and loaded in cloud
    sessions): no file contains `/Users/anthony`, `~/.claude`, an em dash or
    an en dash; frontmatter keys are limited to name, description, license,
    compatibility, metadata and allowed-tools; name <= 64 characters,
    description <= 1024, compatibility <= 500.
  - .claude-plugin/marketplace.json lists every active skill exactly once,
    every listed path exists, and the cloud-safe plugin holds exactly the
    cloud-safe skills.

Usage: python3 scripts/lint_skills.py [repo-root]
Standard library only. This file never contains a literal em or en dash.
"""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

EM_DASH = chr(0x2014)
EN_DASH = chr(0x2013)
CLOUD_PREFIX = "Cloud-safe:"
MAC_ONLY = "macOS, Anthony's Mac only"
UPLOAD_KEYS = {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}
CLOUD_PLUGIN = "anthony-cloud-safe"
FORBIDDEN = [("/Users/anthony", "/Users/anthony path"), ("~/.claude", "~/.claude path"),
             (EM_DASH, "em dash"), (EN_DASH, "en dash")]


def frontmatter(text: str) -> dict[str, str] | None:
    if not text.startswith("---\n"):
        return None
    end = text.find("\n---\n", 4)
    if end < 0:
        return None
    fields: dict[str, str] = {}
    current = None
    for line in text[4:end].splitlines():
        match = re.match(r"^([A-Za-z0-9_-]+):\s*(.*)$", line)
        if match:
            current = match.group(1)
            fields[current] = match.group(2).strip()
        elif current is not None:
            fields[current] = (fields[current] + " " + line.strip()).strip()
    for key, value in fields.items():
        value = re.sub(r"^[>|]-?\s*", "", value)
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        fields[key] = value
    return fields


def plain_value_problems(text: str) -> list[str]:
    """Keys whose unquoted value YAML would reject (a second ": ") or cut short (" #" starts a comment)."""
    end = text.find("\n---\n", 4)
    bad = []
    for line in text[4:end].splitlines() if text.startswith("---\n") and end >= 0 else []:
        match = re.match(r"^([A-Za-z0-9_-]+):[ \t]+(.+)$", line)
        if not match or match.group(2)[0] in "\"'>|[{":
            continue
        if ": " in match.group(2) or " #" in match.group(2) or match.group(2).endswith(":"):
            bad.append(match.group(1))
    return bad


def active_skills(root: Path) -> list[Path]:
    out = []
    for entry in sorted(root.iterdir()):
        if entry.name.startswith(".") or not entry.is_dir() or entry.is_symlink():
            continue
        if (entry / "SKILL.md").is_file():
            out.append(entry)
    return out


def lint(root: Path) -> tuple[list[str], dict[str, str]]:
    problems: list[str] = []
    kinds: dict[str, str] = {}
    for skill in active_skills(root):
        name = skill.name
        text = (skill / "SKILL.md").read_text(encoding="utf-8")
        fields = frontmatter(text)
        if fields is None:
            problems.append(f"{name}: SKILL.md has no frontmatter")
            continue
        for key in plain_value_problems(text):
            problems.append(f"{name}: frontmatter {key} needs quotes (plain value with ': ' or ' #' is not valid YAML)")
        if fields.get("name") != name:
            problems.append(f"{name}: frontmatter name is {fields.get('name')!r}")
        if not fields.get("description"):
            problems.append(f"{name}: missing description")
        # The Codex schema accepts metadata, but no top-level compatibility key.
        if fields.get("metadata", "").startswith("{"):
            try:
                nested = json.loads(fields["metadata"]).get("compatibility")
            except ValueError:
                problems.append(f"{name}: malformed inline metadata")
                continue
            if nested is not None:
                if not isinstance(nested, str) or "compatibility" in fields:
                    problems.append(f"{name}: expected one compatibility string")
                    continue
                fields["compatibility"] = nested
        compat = fields.get("compatibility", "")
        if compat.startswith(CLOUD_PREFIX):
            kinds[name] = "cloud-safe"
        elif compat == MAC_ONLY:
            kinds[name] = "mac-only"
        else:
            problems.append(f"{name}: compatibility must start with {CLOUD_PREFIX!r} or equal {MAC_ONLY!r}")
            continue
        if kinds[name] != "cloud-safe":
            continue
        extra = set(fields) - UPLOAD_KEYS
        if extra:
            problems.append(f"{name}: frontmatter keys not allowed for upload: {', '.join(sorted(extra))}")
        for key, limit in (("name", 64), ("description", 1024), ("compatibility", 500)):
            if len(fields.get(key, "")) > limit:
                problems.append(f"{name}: {key} longer than {limit} characters")
        for dirpath, _dirs, files in os.walk(skill):
            for file_name in files:
                path = Path(dirpath) / file_name
                try:
                    text = path.read_text(encoding="utf-8")
                except (UnicodeDecodeError, OSError):
                    continue
                for number, line in enumerate(text.splitlines(), 1):
                    for needle, label in FORBIDDEN:
                        if needle in line:
                            problems.append(f"{path.relative_to(root)}:{number}: {label}")
    problems += lint_marketplace(root, kinds)
    return problems, kinds


def lint_marketplace(root: Path, kinds: dict[str, str]) -> list[str]:
    path = root / ".claude-plugin" / "marketplace.json"
    if not path.is_file():
        return [".claude-plugin/marketplace.json is missing"]
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except ValueError as exc:
        return [f"marketplace.json is not valid JSON: {exc}"]
    problems = []
    for key in ("name", "owner", "plugins"):
        if key not in data:
            problems.append(f"marketplace.json: missing {key}")
    seen: dict[str, str] = {}
    for plugin in data.get("plugins", []):
        pname = plugin.get("name", "?")
        for entry in plugin.get("skills", []):
            skill = entry.rstrip("/").split("/")[-1]
            if not (root / entry).joinpath("SKILL.md").is_file():
                problems.append(f"marketplace.json: {pname} lists missing skill path {entry}")
            if skill in seen:
                problems.append(f"marketplace.json: {skill} listed in {seen[skill]} and {pname}")
            seen[skill] = pname
            want_cloud = pname == CLOUD_PLUGIN
            if skill in kinds and (kinds[skill] == "cloud-safe") != want_cloud:
                problems.append(f"marketplace.json: {skill} is {kinds[skill]} but sits in {pname}")
    for skill in kinds:
        if skill not in seen:
            problems.append(f"marketplace.json: {skill} is not listed in any plugin")
    return problems


def main(argv: list[str]) -> int:
    root = Path(argv[0]) if argv else Path(__file__).resolve().parent.parent
    problems, kinds = lint(root)
    for problem in problems:
        print("FAIL " + problem)
    cloud = sorted(k for k, v in kinds.items() if v == "cloud-safe")
    mac = sorted(k for k, v in kinds.items() if v == "mac-only")
    print(f"lint_skills: {len(cloud)} cloud-safe, {len(mac)} mac-only, {len(problems)} problem(s)")
    print("cloud-safe: " + ", ".join(cloud))
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
