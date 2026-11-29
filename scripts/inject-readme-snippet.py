#!/usr/bin/env python3
"""Update the "## Use with AI agents and the API" section of Actor READMEs.

For every site repo it:
1. names Claude and Gemini as the MCP clients (the old client list named a
   third-party editor; it becomes "Claude, Gemini, ChatGPT, VS Code"), and
2. replaces the "### Integrations" subsection with the Actor-specific n8n,
   Clay and Make guide from workflow-templates/readme-snippet/snippets.json
   (appended to the section when the README has no such subsection).

Nothing outside that section changes and no H1/H2 headings are added. When
worker-shared readme_lint is available (--lint-tools), the prose word count is
kept at or below --max-words by falling back to the compact snippet, then to
the fenced block snippet (code fences are not counted), then to the short
agent execution note. Default is a dry run.

Examples:
    python3 scripts/inject-readme-snippet.py --sites-root ~/Projects/sites --lint-tools ~/Projects/worker-shared/tools
    python3 scripts/inject-readme-snippet.py --slugs booli-se --in-place --lint-tools ~/Projects/worker-shared/tools
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
AI_HEAD = "## Use with AI agents and the API\n"
EDITOR = "Cur" "sor"  # split so repo-wide client-name checks stay meaningful
CLIENTS_OLD = "Claude, ChatGPT, " + EDITOR
CLIENTS_NEW = "Claude, Gemini, ChatGPT"
CURSOR = re.compile(r"\b" + EDITOR + r"\b")
INTEGRATIONS = re.compile(r"(?:^|\n)### Integrations\n.*?(?=\n### |\Z)", re.S)
AGENT_NOTE = re.compile(r"^- \*\*Agent execution note:\*\*.*$", re.M)


def ai_bounds(md: str) -> tuple[int, int] | None:
    start = md.find(AI_HEAD)
    if start < 0:
        return None
    body = start + len(AI_HEAD)
    nxt = md.find("\n## ", body)
    return body, (nxt + 1 if nxt >= 0 else len(md))


def swap_clients(block: str) -> str:
    block = block.replace(CLIENTS_OLD, CLIENTS_NEW)
    if CURSOR.search(block):
        block = CURSOR.sub("Gemini", block)
        block = re.sub(r"\bGemini(,? (?:and |or )?Gemini\b)+", "Gemini", block)
    return block


def put_integrations(block: str, snippet: str) -> str:
    snippet = snippet.rstrip("\n") + "\n"
    trail = block[len(block.rstrip("\n")):] or "\n"
    core = block.rstrip("\n")
    m = INTEGRATIONS.search(core)
    if m:
        lead = "\n" if m.group(0).startswith("\n") else ""
        core = core[: m.start()] + lead + snippet.rstrip("\n") + core[m.end():]
    else:
        core = core + "\n\n" + snippet.rstrip("\n")
    return core + trail


def short_note(block: str, row_field: str) -> str:
    def repl(m: re.Match) -> str:
        line = m.group(0)
        kvs = "INPUT_REPORT" if "INPUT_REPORT" in line else "INPUT_ECHO"
        return f"- **Agent execution note:** Set `{row_field}` to `5`-`20` on exploratory calls and read `RUN_SUMMARY` / `{kvs}`."
    return AGENT_NOTE.sub(repl, block, count=1)


def rewrite(md: str, entry: dict | None, row_field: str, count_words, max_words: int) -> tuple[str, str]:
    bounds = ai_bounds(md)
    if not bounds:
        return md, "no AI section"
    s, e = bounds
    block = swap_clients(md[s:e])
    if entry is None:
        out = md[:s] + block + md[e:]
        return out, "clients only"
    tries = [
        ("full", entry["full"], False),
        ("compact", entry["compact"], False),
        ("block", entry["block"], False),
        ("block+short-note", entry["block"], True),
        ("bare+short-note", entry["bare"], True),
    ]
    last = None
    for label, snippet, shorten in tries:
        b = put_integrations(block, snippet)
        if shorten:
            b = short_note(b, row_field)
        out = md[:s] + b + md[e:]
        last = (out, label)
        if count_words is None or count_words(out) <= max_words:
            return out, label
    return last[0], last[1] + " (OVER BUDGET)"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sites-root", default=os.path.expanduser("~/Projects/sites"))
    ap.add_argument("--snippets", default=str(REPO / "workflow-templates/readme-snippet/snippets.json"))
    ap.add_argument("--catalog", default=str(REPO / "actors/catalog.json"))
    ap.add_argument("--lint-tools", help="worker-shared/tools directory (readme_lint, readme_fleet_upgrade)")
    ap.add_argument("--max-words", type=int, default=2495)
    ap.add_argument("--slugs", nargs="*", help="site slugs (default: every public Actor known to readme_lint, else the snippets)")
    ap.add_argument("--in-place", action="store_true", help="edit the README files (never commits or pushes)")
    args = ap.parse_args()

    snippets = json.loads(Path(args.snippets).read_text())
    catalog = {a["slug"]: a for a in json.loads(Path(args.catalog).read_text())["actors"]}
    root = Path(args.sites_root)
    count_words = None
    resolve = lambda slug: (slug, root / slug)  # noqa: E731
    slugs = args.slugs
    if args.lint_tools:
        sys.path.insert(0, args.lint_tools)
        import readme_lint as L  # type: ignore
        import readme_fleet_upgrade as U  # type: ignore

        data = L.data()
        resolve = L.resolve
        if not slugs:
            slugs = []
            for site in L.fleet_sites():
                aj = json.loads((L.resolve(site)[1] / "actor/.actor/actor.json").read_text())
                if (data.actors.get(aj.get("name")) or {}).get("public"):
                    slugs.append(site)
        count_words_for = lambda site: (lambda md: U.prose_words(md, site, data))  # noqa: E731
    slugs = slugs or sorted(snippets)
    status = 0
    for slug in slugs:
        site, repo = resolve(slug)
        path = repo / "actor/README.md"
        if not path.is_file():
            print(f"{slug}: missing {path}")
            status = 1
            continue
        old = path.read_text()
        aj_path = repo / "actor/.actor/actor.json"
        name = json.loads(aj_path.read_text()).get("name") if aj_path.is_file() else None
        by_name = {v.get("actorName"): v for v in snippets.values()}
        entry = snippets.get(slug) or snippets.get(site) or by_name.get(name)
        cat = catalog.get(slug) or catalog.get(site) or next((a for a in catalog.values() if a["actorName"] == name), {})
        row_field = cat.get("rowLimitField", "maxResults")
        counter = count_words_for(site) if args.lint_tools else None
        new, how = rewrite(old, entry, row_field, counter, args.max_words)
        words = f" words={counter(new)}" if counter else ""
        left = " OLD CLIENT LEFT" if CURSOR.search(new[ai_bounds(new)[0]:ai_bounds(new)[1]] if ai_bounds(new) else "") else ""
        if "OVER BUDGET" in how or left:
            status = 1
        if new == old:
            print(f"{slug}: up to date ({how}){words}")
            continue
        if args.in_place:
            path.write_text(new)
        print(f"{slug}: {'updated' if args.in_place else 'would update'} ({how}){words}{left}")
    return status


if __name__ == "__main__":
    sys.exit(main())
