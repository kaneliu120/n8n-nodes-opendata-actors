#!/usr/bin/env python3
"""Inject the OpenData integrations snippet into Actor READMEs.

Default is a dry run: it reads each site's README, shows what would change and
writes nothing. Use --out DIR to write patched copies elsewhere, or
--in-place to edit the READMEs themselves (the site repos are not committed
or pushed by this script).

The snippet sits between
    <!-- opendata-integrations:start --> ... <!-- opendata-integrations:end -->
so re-running replaces it instead of adding a second copy. Without markers it
is inserted before the first FAQ/Support/Legal-style heading, or appended.

Examples:
    python3 scripts/inject-readme-snippet.py --sites-root ~/Projects/sites
    python3 scripts/inject-readme-snippet.py --slugs thomasnet-com kompass-com --out /tmp/readme-preview
"""
from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import sys
from pathlib import Path

START = "<!-- opendata-integrations:start -->"
END = "<!-- opendata-integrations:end -->"
TAIL_HEADING = re.compile(
    r"^##\s+(FAQ|Frequently asked questions|Support|Feedback|Legal|Disclaimer|Is it legal|Other|Related|More)\b.*$",
    re.IGNORECASE | re.MULTILINE,
)
REPO = Path(__file__).resolve().parents[1]


def patch(readme: str, snippet: str) -> tuple[str, str]:
    snippet = snippet.rstrip("\n") + "\n"
    if START in readme and END in readme:
        before, rest = readme.split(START, 1)
        _, after = rest.split(END, 1)
        return before + snippet.rstrip("\n") + after, "replaced"
    match = TAIL_HEADING.search(readme)
    if match:
        i = match.start()
        return readme[:i] + snippet + "\n" + readme[i:], f"inserted before '{match.group(0).strip()}'"
    sep = "" if readme.endswith("\n\n") else ("\n" if readme.endswith("\n") else "\n\n")
    return readme + sep + snippet, "appended"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sites-root", default=os.path.expanduser("~/Projects/sites"))
    ap.add_argument("--readme", default="actor/README.md", help="README path inside each site repo")
    ap.add_argument("--snippets", default=str(REPO / "workflow-templates/readme-snippet/snippets.json"))
    ap.add_argument("--slugs", nargs="*", help="site slugs (default: every slug in the snippets file)")
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--out", help="write patched READMEs to DIR/<slug>/README.md")
    mode.add_argument("--in-place", action="store_true", help="edit the README files in the site repos")
    ap.add_argument("--diff", action="store_true", help="print a unified diff for every README")
    args = ap.parse_args()

    snippets = json.loads(Path(args.snippets).read_text())
    slugs = args.slugs or sorted(snippets)
    root = Path(args.sites_root)
    status = 0
    for slug in slugs:
        if slug not in snippets:
            print(f"{slug}: no snippet (add it to actors/actors.config.json and re-run generate-templates)")
            status = 1
            continue
        path = root / slug / args.readme
        if not path.is_file():
            print(f"{slug}: missing {path}")
            status = 1
            continue
        old = path.read_text()
        new, how = patch(old, snippets[slug])
        if new == old:
            print(f"{slug}: up to date")
            continue
        added = sum(1 for line in difflib.ndiff(old.splitlines(), new.splitlines()) if line.startswith("+ "))
        if args.out:
            target = Path(args.out) / slug / "README.md"
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(new)
            print(f"{slug}: {how}, +{added} lines -> {target}")
        elif args.in_place:
            path.write_text(new)
            print(f"{slug}: {how}, +{added} lines (edited in place; commit it in the site repo)")
        else:
            print(f"{slug}: would be {how}, +{added} lines (dry run)")
        if args.diff:
            sys.stdout.writelines(
                difflib.unified_diff(old.splitlines(True), new.splitlines(True), f"a/{slug}/README.md", f"b/{slug}/README.md")
            )
    return status


if __name__ == "__main__":
    sys.exit(main())
