#!/usr/bin/env python3
"""Documentation checks and generators for this repository (stdlib only).

Usage:
    python3 tools/doclint.py check   # links and ID references (make docs)
    python3 tools/doclint.py check --legacy   # and legacy citations (make docs-legacy: needs ../homelab-v2)
    python3 tools/doclint.py trace   # regenerate docs/requirements/traceability.md
    python3 tools/doclint.py trace --check   # fail if traceability.md is stale (no write)
    python3 tools/doclint.py trace --check --strict   # and fail on any capability without a requirement
                                                      # (make g2-exit)

Before G2 there are no requirements (docs/requirements/functional-requirements.md): trace has nothing
to check and passes, except with --strict. During G2 requirements are written one scope area at a time
(owner, 2026-10-02), so a capability without one is a warning; --strict makes it an error.

See AGENTS.md §7.1 for why these checks exist.
"""

from __future__ import annotations

import collections
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEGACY = ROOT.parent / "homelab-v2"
REQ = ROOT / "docs" / "requirements"

ID_PREFIXES = r"(?:KP|OQ|LD|ASM|CON|UC|NFR)-\d{3}|FR-[A-G]-\d{2}|AC-[A-G]-\d{2}-\d|AC-NFR-\d{3}-\d|decision-\d+"
ID_RE = re.compile(rf"\b({ID_PREFIXES})\b")
DEF_TABLE_RE = re.compile(rf"^\|\s*({ID_PREFIXES})\s*\|", re.M)
DEF_HEADING_RE = re.compile(rf"^#+\s*({ID_PREFIXES})\b|^\*\*({ID_PREFIXES}) \(", re.M)
LINK_RE = re.compile(r"\]\(([^)#\s]+)(#[^)]*)?\)")
CITE_RE = re.compile(r"legacy:([\w./-]+?)(?::(\d+)(?:-(\d+))?)?(?=[`\s,;)])")

# Capabilities covered by non-functional requirements, e.g. {"A1": "NFR-001, NFR-002"}; FRs are derived
# from the "Scope" column. Filled in at G2.
NFR_BY_CAPABILITY: dict[str, str] = {
    "A1": "NFR-010, NFR-011, NFR-012",
    "A3": "NFR-015",
    "A5": "NFR-014",
    "B1": "NFR-040",
    "B5": "NFR-031, NFR-032",
    "C1": "NFR-013",
    "C2": "NFR-003, NFR-030",
    "C5": "NFR-013",
    "D2": "NFR-042",
    "F1": "NFR-002, NFR-004",
    "F2": "NFR-001, NFR-020, NFR-050",
    "G1": "NFR-014, NFR-041",
    "G2": "NFR-012, NFR-015",
    "G5": "NFR-021",
}


SKIP_DIRS = {".git", "node_modules", ".pnpm-store", ".venv", "test-results", "playwright-report", "release"}


def markdown_files() -> list[Path]:
    """Every Markdown file in the repository, skipping dependencies and build output."""
    return [p for p in ROOT.rglob("*.md") if not SKIP_DIRS.intersection(p.parts)]


def definitions(text: str) -> list[str]:
    """The IDs a document defines: as the first cell of a table row, a heading or a bold criterion."""
    return [m.group(1) for m in DEF_TABLE_RE.finditer(text)] + [
        g for m in DEF_HEADING_RE.finditer(text) for g in m.groups() if g
    ]


def duplicate_definitions(text: str) -> list[str]:
    """IDs a document defines more than once. Across documents a row may only name an ID, so it is not checked."""
    return sorted(i for i, n in collections.Counter(definitions(text)).items() if n > 1)


def check(*, legacy: bool) -> int:
    """Report broken relative links, undefined or twice-defined IDs and, with ``legacy``, unresolvable legacy citations."""
    defined: set[str] = set()
    refs: list[tuple[str, Path]] = []
    problems: list[str] = []
    for path in markdown_files():
        text = path.read_text(encoding="utf-8")
        rel = path.relative_to(ROOT)
        defined.update(definitions(text))
        problems += [f"id {i} defined twice in {rel}" for i in duplicate_definitions(text)]
        if (decision := re.match(r"(decision-\d+) - ", path.name)) is not None:
            defined.add(decision.group(1))
        refs.extend((m.group(1), rel) for m in ID_RE.finditer(text))
        for m in LINK_RE.finditer(text):
            target = m.group(1)
            if not target.startswith("http") and not (path.parent / target).resolve().exists():
                problems.append(f"broken link {target} in {rel}")
        for m in CITE_RE.finditer(text) if legacy else ():
            cited = LEGACY / m.group(1)
            if not cited.exists():
                problems.append(f"missing legacy file {m.group(1)} in {rel}")
            elif m.group(2) and cited.is_file():
                last = int(m.group(3) or m.group(2))
                length = len(cited.read_text(errors="ignore").splitlines())
                if last > length:
                    problems.append(f"legacy:{m.group(1)} line {last} > {length} in {rel}")
    problems += [f"undefined id {i} referenced in {rel}" for i, rel in refs if i not in defined]
    for line in sorted(set(problems)):
        print(line)
    print(f"{len(defined)} ids defined, {len(refs)} references, {len(set(problems))} problem(s)")
    return 1 if problems else 0


def trace(check_only: bool = False, strict: bool = False) -> int:
    """Regenerate the traceability matrix from scope, FRs, use cases and acceptance criteria.

    A capability without a requirement is a warning, and an error with ``strict``.
    """
    if not (REQ / "functional-requirements.md").exists():
        print("no docs/requirements/functional-requirements.md yet (before G2): nothing to trace")
        return 1 if strict else 0
    scope = (REQ / "scope.md").read_text(encoding="utf-8")
    frs = (REQ / "functional-requirements.md").read_text(encoding="utf-8")
    ucs = (REQ / "use-cases.md").read_text(encoding="utf-8")
    acs = (REQ / "acceptance-criteria.md").read_text(encoding="utf-8")

    caps = {
        m.group(1): (m.group(2), m.group(3).strip(), m.group(4).strip())
        for m in re.finditer(r"^\| ([A-G]\d+) \| (.+?) \| ([^|]+) \| ([^|]+) \|$", scope, re.M)
    }
    fr_by_cap = collections.defaultdict(list)
    for m in re.finditer(r"^\| (FR-[A-G]-\d\d) \| .+? \| ([^|]+) \| [^|]+ \|$", frs, re.M):
        for cap in re.findall(r"\b[A-G]\d+\b", m.group(2)):
            fr_by_cap[cap].append(m.group(1))
    # an AC may cite several requirements, "(FR-G-01, NFR-053)": each one it cites gets it
    ac_by_fr = collections.defaultdict(list)
    for m in re.finditer(r"\*\*(AC-(?:[A-G]-\d\d|NFR-\d{3})-\d) \(([^)]*)\)", acs):
        for requirement in re.findall(r"FR-[A-G]-\d\d|NFR-\d{3}", m.group(2)):
            ac_by_fr[requirement].append(m.group(1))
    uc_by_fr = collections.defaultdict(set)
    for section in re.split(r"^## ", ucs, flags=re.M)[1:]:
        uc_id = section.split()[0]
        for fr in re.findall(r"FR-[A-G]-\d\d", section):
            uc_by_fr[fr].add(uc_id)

    lines = [
        "# Traceability",
        "",
        "Status: generated by `python3 tools/doclint.py trace`. Do not edit by hand.",
        "Chain: legacy evidence / owner decision → scope capability → FR/NFR → UC / AC.",
        "Tests name the criterion they verify: its ID starts the test's name (AGENTS.md §12.1).",
        "",
        "| Capability | Prov. | Origin | FRs | NFRs | Use cases | Acceptance criteria |",
        "|---|---|---|---|---|---|---|",
    ]
    gaps: list[str] = []
    for cap, (desc, prov, origin) in caps.items():
        cap_frs = fr_by_cap.get(cap, [])
        nfrs = NFR_BY_CAPABILITY.get(cap, "—")
        if not cap_frs and nfrs == "—":
            gaps.append(cap)
        short = desc if len(desc) <= 70 else desc[:70] + "…"
        use_cases = sorted({u for fr in cap_frs for u in uc_by_fr[fr]})
        cap_nfrs = re.findall(r"NFR-\d{3}", nfrs)
        criteria = list(dict.fromkeys(a for req in [*cap_frs, *cap_nfrs] for a in ac_by_fr[req]))
        lines.append(
            f"| **{cap}** {short} | {prov} | {origin} | {', '.join(cap_frs) or '—'} | {nfrs} "
            f"| {', '.join(use_cases) or '—'} | {', '.join(criteria) or '—'} |"
        )
    lines += ["", f"Capabilities with neither FR nor NFR: {len(gaps)}.", ""]
    target = REQ / "traceability.md"
    content = "\n".join(lines)
    if gaps:
        print(f"{'error' if strict else 'warning'}: capabilities without a requirement: {', '.join(gaps)}")
    failed_gaps = strict and bool(gaps)
    if check_only:
        stale = not target.exists() or target.read_text(encoding="utf-8") != content
        print(
            "traceability.md is stale: run `python3 tools/doclint.py trace`" if stale else "traceability.md up to date"
        )
        return 1 if stale or failed_gaps else 0
    target.write_text(content, encoding="utf-8")
    print(f"traceability.md regenerated ({len(caps)} capabilities, {len(gaps)} gap(s))")
    return 1 if failed_gaps else 0


if __name__ == "__main__":
    args = sys.argv[1:]
    if args in (["check"], ["check", "--legacy"]):
        sys.exit(check(legacy="--legacy" in args))
    if args in (["trace"], ["trace", "--check"], ["trace", "--check", "--strict"]):
        sys.exit(trace(check_only="--check" in args, strict="--strict" in args))
    print(__doc__)
    sys.exit(2)