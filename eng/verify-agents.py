#!/usr/bin/env python3
"""Drift checks for the TpdTemplate.Agents SDD suite and the documents it routes through.

  1. links      a relative markdown link that points at nothing
  2. registry   a SKILL.md with no runnable registration, or a registration with no SKILL.md
  3. tools      an `mcp__connector__*` grant or mention naming a tool the server does not implement
  4. server     a connector tool declared but not dispatched, dispatched but not declared, or
                dispatched with no handler
  5. commands   a slash command that neither names a subagent nor points at a manual that exists
  6. naming     folder PascalCase+Agent, `name:` kebab-case, and the two agreeing
  7. specs      a Scenario Matrix scenario with no `Validates: BRx, VRy` line
  8. specmap    a spec missing from the Spec Map (invisible to the provider, which routes through
                that index rather than globbing), and a Map link pointing at a deleted file

Read-only. Exit 0 = clean, 1 = findings, 2 = the checker could not run (bad tree).

    python eng/verify-agents.py            # from the repo root
    python eng/verify-agents.py --verbose  # also list what passed
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AGENTS_DIR = ROOT / "TpdTemplate.Agents"
CLAUDE_AGENTS = ROOT / ".claude" / "agents"
CLAUDE_COMMANDS = ROOT / ".claude" / "commands"
DOCS_DIR = ROOT / "docs"
SERVER = AGENTS_DIR / "ConnectorAgent" / "connector_server.py"

# Folders under TpdTemplate.Agents that are not LLM agents.
NOT_AN_AGENT = {"ConnectorAgent"}
# Agents that intentionally have no .claude/agents registration, with the reason.
NO_REGISTRATION = {
    "orchestrator-agent": "runs in the main session via /tpd-orchestrate",
}

findings: list[tuple[str, str]] = []
passes: list[str] = []


def fail(check: str, message: str) -> None:
    findings.append((check, message))


def ok(message: str) -> None:
    passes.append(message)


def rel(path: Path) -> str:
    try:
        return str(path.relative_to(ROOT)).replace("\\", "/")
    except ValueError:
        return str(path)


def md_files() -> list[Path]:
    """The suite plus docs/: the agents route through both, so a broken link in either is drift."""
    out: list[Path] = [p for p in (ROOT / "CLAUDE.md", ROOT / "README.md") if p.exists()]
    for base in (AGENTS_DIR, CLAUDE_AGENTS, CLAUDE_COMMANDS, DOCS_DIR):
        if base.exists():
            out += [p for p in base.rglob("*.md") if ".venv" not in p.parts]
    return sorted(out)


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace")


def frontmatter_name(text: str) -> str | None:
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n", text, re.S)
    if not m:
        return None
    m2 = re.search(r"^name:\s*(\S+)\s*$", m.group(1), re.M)
    return m2.group(1) if m2 else None


# --------------------------------------------------------------------------- 1. links
LINK_RE = re.compile(r"\]\((?!https?:|mailto:|#)([^)\s]+?)(?:#[^)]*)?\)")


def check_links() -> None:
    checked = 0
    for f in md_files():
        text = read(f)
        for m in LINK_RE.finditer(text):
            target = m.group(1).strip("`")
            if target.startswith("<") or "$" in target:  # templated, not a real path
                continue
            checked += 1
            if not (f.parent / target).resolve().exists():
                line = text[: m.start()].count("\n") + 1
                fail("links", f"{rel(f)}:{line} -> {target} does not exist")
    ok(f"links: {checked} relative links resolve")


# --------------------------------------------------------------------------- 2. registry
def check_registry() -> None:
    skills = {p.parent.name: p for p in AGENTS_DIR.glob("*/SKILL.md")}
    registrations = {}
    if CLAUDE_AGENTS.exists():
        for p in CLAUDE_AGENTS.glob("*.md"):
            if p.name == "SETUP.md":
                continue
            registrations[p.stem] = p

    for folder, skill in sorted(skills.items()):
        name = frontmatter_name(read(skill))
        if not name:
            fail("registry", f"{rel(skill)} has no `name:` in its frontmatter")
            continue
        if name in registrations or name in NO_REGISTRATION:
            continue
        fail("registry", f"{name} ({folder}) has a SKILL.md but no .claude/agents/{name}.md "
                         f"and is not a documented exception")

    skill_names = {frontmatter_name(read(p)) for p in skills.values()}
    for stem, reg in sorted(registrations.items()):
        if stem not in skill_names:
            fail("registry", f"{rel(reg)} registers '{stem}' but no SKILL.md declares that name")
        name = frontmatter_name(read(reg))
        if name and name != stem:
            fail("registry", f"{rel(reg)}: frontmatter name '{name}' != filename '{stem}'")

    for name, reason in NO_REGISTRATION.items():
        if name in registrations:
            fail("registry", f"{name} now HAS a registration, but is listed as an exception "
                             f"({reason}). Remove it from NO_REGISTRATION or delete the file")

    for folder in sorted(p.name for p in AGENTS_DIR.iterdir() if p.is_dir()):
        if folder in NOT_AN_AGENT or folder in {"bin", "obj"}:
            continue
        if not (AGENTS_DIR / folder / "responsibility.md").exists():
            fail("registry", f"{folder}/ has no responsibility.md (the design brief)")

    ok(f"registry: {len(skills)} SKILL.md, {len(registrations)} registrations, all paired")


# --------------------------------------------------------------------------- 3 & 4. connector
def connector_tools() -> tuple[set[str], set[str], set[str]]:
    src = read(SERVER)
    declared = set(re.findall(r'name="([a-z0-9_]+)",\s*\n\s*description', src))
    dispatched = set(re.findall(r'if name == "([a-z0-9_]+)"', src))
    handlers = set(re.findall(r"^async def _([a-z0-9_]+)\(args: dict\)", src, re.M))
    return declared, dispatched, handlers


def check_server(declared: set[str], dispatched: set[str], handlers: set[str]) -> None:
    for t in sorted(declared - dispatched):
        fail("server", f"tool '{t}' is declared in list_tools but never dispatched in call_tool")
    for t in sorted(dispatched - declared):
        fail("server", f"tool '{t}' is dispatched but not declared in list_tools")
    # app_token_status is answered inline, not by an async _handler(args).
    for t in sorted(dispatched - handlers - {"app_token_status"}):
        fail("server", f"tool '{t}' is dispatched but has no `async def _{t}(args)` handler")
    ok(f"server: {len(declared)} connector tools declared, dispatched and handled")


TOOL_REF_RE = re.compile(r"mcp__connector__([a-z0-9_]+)")


def check_tool_refs(declared: set[str]) -> None:
    refs = 0
    for f in md_files():
        text = read(f)
        for m in TOOL_REF_RE.finditer(text):
            tool = m.group(1)
            refs += 1
            if tool not in declared:
                line = text[: m.start()].count("\n") + 1
                fail("tools", f"{rel(f)}:{line} grants/names mcp__connector__{tool}, "
                              f"which the server does not implement")
    ok(f"tools: {refs} mcp__connector__* references all exist in the server")


# --------------------------------------------------------------------------- 5. commands
def check_commands(registered: set[str]) -> None:
    """A command must delegate rather than carry a workflow. Two legal forms:

      - name a registered subagent ("Use the **code-review-agent** subagent…") — the usual case;
      - point at a `TpdTemplate.Agents/**/*.md` manual — the orchestrator, which runs in the main
        session and so has no subagent to name.
    """
    if not CLAUDE_COMMANDS.exists():
        return
    commands = sorted(CLAUDE_COMMANDS.glob("*.md"))
    for cmd in commands:
        text = read(cmd)
        pointers = re.findall(r"`(TpdTemplate\.Agents/[^`]+\.md)`", text)
        for target in pointers:
            if "<" in target or "$" in target:  # a template path, e.g. Locators/<Feature>.md
                continue
            if not (ROOT / target).exists():
                fail("commands", f"{rel(cmd)} points at {target}, which does not exist")
        named = {a for a in registered if a in text}
        if not pointers and not named:
            fail("commands", f"{rel(cmd)} neither names a registered subagent nor points at a "
                             f"TpdTemplate.Agents manual - a command must delegate, not carry its "
                             f"own workflow")
    ok(f"commands: {len(commands)} slash commands delegate to a subagent or a real manual")


# --------------------------------------------------------------------------- 6. naming
def check_naming() -> None:
    for skill in sorted(AGENTS_DIR.glob("*/SKILL.md")):
        folder = skill.parent.name
        if not re.fullmatch(r"([A-Z][a-z0-9]*)+Agent", folder):
            fail("naming", f"folder '{folder}' is not PascalCase + 'Agent' suffix")
        name = frontmatter_name(read(skill))
        if not name:
            continue
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", name):
            fail("naming", f"{rel(skill)}: name '{name}' is not kebab-case")
            continue
        expected = folder[: -len("Agent")]
        collapsed = name.replace("-", "").replace("agent", "")
        if collapsed != expected.lower():
            fail("naming", f"{rel(skill)}: name '{name}' does not match folder '{folder}'")
    ok("naming: folders are PascalCase+Agent, names are kebab-case, and they agree")


# --------------------------------------------------------------------------- 7. spec matrix
SPECS_DIR = ROOT / "docs" / "TpdTemplate.Specs" / "Features"

# Scenarios allowed to have no `Validates:` line. Keep this at 0: every scenario traces to a rule.
# If a bulk import ever makes that impossible, record the measured debt here so that new drift still
# fails, then lower it as specs are migrated (manage-specs-agent, via `/tpd-specs refine`).
UNTRACEABLE_SCENARIO_BASELINE = 0


def check_spec_matrix() -> None:
    """Every Scenario Matrix scenario should carry a `Validates: BRx, VRy` line — the link the
    traceability chain runs on. Without it, "which rules have no case" cannot be computed from the
    spec at all, so a scenario with no `Validates:` is not coverage of a rule.
    """
    if not SPECS_DIR.is_dir():
        return
    untraceable = 0
    total = 0
    worst: list[str] = []
    for spec in sorted(SPECS_DIR.rglob("*.md")):
        lines = read(spec).splitlines()
        starts = [i for i, l in enumerate(lines) if l.startswith("## Scenario Matrix")]
        if not starts:
            continue
        start = starts[0]
        end = next((i for i, l in enumerate(lines) if i > start and l.startswith("## ")), len(lines))
        missing = 0
        for i in range(start + 1, end):
            if not lines[i].startswith("#### "):
                continue
            total += 1
            # `Validates:` may sit on the heading line or within the next two lines.
            window = " ".join(lines[i: min(i + 3, end)])
            if "Validates:" not in window:
                missing += 1
        if missing:
            untraceable += missing
            worst.append(f"{rel(spec)} ({missing})")

    if untraceable > UNTRACEABLE_SCENARIO_BASELINE:
        added = untraceable - UNTRACEABLE_SCENARIO_BASELINE
        fail("specs", f"{added} new scenario(s) with no `Validates:` line "
                      f"({untraceable} total vs baseline {UNTRACEABLE_SCENARIO_BASELINE}). "
                      f"Give each a `Validates: BRx, VRy` line. Worst: {', '.join(worst[:3])}")
    elif untraceable < UNTRACEABLE_SCENARIO_BASELINE:
        fail("specs", f"tighten the ratchet: only {untraceable} untraceable scenario(s) "
                      f"remain (baseline {UNTRACEABLE_SCENARIO_BASELINE}). Set "
                      f"UNTRACEABLE_SCENARIO_BASELINE = {untraceable} in this file to lock the gain in")
    else:
        ok(f"specs: {total} matrix scenarios, {untraceable} untraceable - at the baseline, "
           f"no new drift")


# --------------------------------------------------------------------------- 8. spec map
SPEC_MAP = SPECS_DIR / "README.md"


def check_spec_map() -> None:
    """manage-specs-agent routes `docs/TpdTemplate.Specs` through the Spec Map **on every other
    agent's behalf** — it does not glob `Features/`. So a spec missing from the Map is invisible to
    the provider: a Provide call returns `Coverage: NONE` and recommends authoring a spec that
    already exists. That is a functional bug in the loop, not a documentation nit.
    """
    if not SPEC_MAP.is_file():
        fail("specmap", f"{rel(SPEC_MAP)} is missing - it is the routing index every agent depends on")
        return
    map_text = read(SPEC_MAP)
    specs = [p for p in sorted(SPECS_DIR.rglob("*.md")) if p.name != "README.md"]

    unlisted = [p for p in specs if p.name not in map_text]
    for p in unlisted:
        fail("specmap", f"{rel(p)} is not referenced anywhere in the Spec Map - the spec provider "
                        f"routes through that index, so this spec is invisible to every agent")

    # Map entries pointing at a file that no longer exists. Restricted to markdown links so that
    # prose mentioning an old filename (a changelog line, say) is not a false positive.
    on_disk = {p.name for p in specs}
    for m in re.finditer(r"\]\(([A-Za-z0-9_./-]+\.md)\)", map_text):
        target = m.group(1)
        if target.startswith("../") or target.endswith("README.md"):
            continue
        if Path(target).name not in on_disk:
            line = map_text[: m.start()].count("\n") + 1
            fail("specmap", f"{rel(SPEC_MAP)}:{line} links to {target}, which no longer exists")

    if not unlisted:
        ok(f"specmap: {len(specs)} specs, all listed in the Map")


# --------------------------------------------------------------------------- main
def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--verbose", "-v", action="store_true", help="also list passing checks")
    args = parser.parse_args()

    if not AGENTS_DIR.is_dir():
        print(f"FATAL: {rel(AGENTS_DIR)} not found - run this from the repo root.", file=sys.stderr)
        return 2
    if not SERVER.is_file():
        print(f"FATAL: {rel(SERVER)} not found.", file=sys.stderr)
        return 2

    registered = {p.stem for p in CLAUDE_AGENTS.glob("*.md")} - {"SETUP"} if CLAUDE_AGENTS.exists() else set()
    declared, dispatched, handlers = connector_tools()

    check_links()
    check_registry()
    check_server(declared, dispatched, handlers)
    check_tool_refs(declared)
    check_commands(registered)
    check_naming()
    check_spec_matrix()
    check_spec_map()

    # Every check records a pass line when it finishes; keep only those of checks with no finding.
    failed = {check for check, _ in findings}
    passes[:] = [line for line in passes if line.split(":", 1)[0] not in failed]

    if args.verbose:
        for line in passes:
            print(f"  ok  {line}")

    if not findings:
        print(f"verify-agents: clean - {len(passes)} checks passed over "
              f"{len(md_files())} markdown files and {len(declared)} connector tools.")
        return 0

    print(f"verify-agents: {len(findings)} finding(s)\n")
    width = max(len(c) for c, _ in findings)
    for check, message in findings:
        print(f"  [{check:<{width}}] {message}")
    print("\nEach check is documented at the top of eng/verify-agents.py.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
