---
target: the document page
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:E:\\projects\\homelab\\packages\\client\\src\\routes\\documents.$documentId.tsx"
target_fingerprint: "sha256:b42120a4a665c63a1953b299d471e83077d894a182494c041e29d7c382f56c72"
target_path: "E:\\projects\\homelab\\packages\\client\\src\\routes\\documents.$documentId.tsx"
timestamp: 2026-12-01T16-57-34Z
slug: lient-src-routes-documents-documentid-tsx-bb01d699
---
Method: dual-agent (A: design review; B: detector and browser evidence)

## Design Health Score
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Saving/Saved clear; no presence, git sync state or last editor |
| 2 | Match system / real world | 3 | Plain copy; "Linked from 0", "Comments 0" read as counters |
| 3 | User control and freedom | 2 | Escape does not close the selection toolbar; History compares current with itself |
| 4 | Consistency and standards | 2 | Bottom row mixes outlined buttons and a bare ellipsis; collection page's New document form unstyled |
| 5 | Error prevention | 3 | Trash red, last, reversible; Lock and Public link give no consequence hint |
| 6 | Recognition rather than recall | 2 | Toolbar icons unlabelled, no shortcut hints, appears only on selection |
| 7 | Flexibility and efficiency | 2 | Slash menu and Ctrl K good; no skip link; Pin/Follow two clicks deep |
| 8 | Aesthetic and minimalist design | 3 | Calm measured column; six-button footer and duplicate breadcrumb add noise |
| 9 | Error recovery | 2 | Bare "Something went wrong... give this code to an administrator" |
| 10 | Help and documentation | 2 | Good empty states; no shortcut sheet, no "/" hint |
| Total | | 24/40 | Acceptable |

## Design specificity
Partly authored (serif title on warm paper, restrained cobalt, honest Saved), mostly category-interchangeable below the title. No authorship, agents or git ownership visible on the page. Detector: 104 advisory design-system-font-size findings (81 at 13px, a de-facto size missing from DESIGN.md; strays at 10px, 11px, 17px, 1.05rem, 1.4rem; icon-picker 20px likely a false positive). Browser detect.js: no anti-patterns on 3 views, editor body not loaded (dev proxy without ws, since fixed).

## Priority issues
- [P0] Selection toolbar clipped at 360 px (Link, Highlight, Comment, More off screen; no Escape). Fix: clamp to viewport, dock at bottom under 600 px, close on Escape. adapt, harden.
- [P1] Document actions misplaced and inverted (Export/Print/Git first-class, Pin/Follow buried, below the content). Fix: Share button, Pin/Follow toggle and one grouped menu in the title row. layout, distill.
- [P1] Keyboard path weak: no skip link (editor is the 15th tab stop), toolbar unreachable by keyboard. Fix: skip link, Alt+F10, aria-keyshortcuts. harden.
- [P1] History diff loses structure (list items merged, headings flattened), compares current with itself, US date. Fix: editor styles in the diff, previous vs current by default, localised date, author person/agent. clarify, polish.
- [P2] Authorship, presence and ownership invisible. Fix: meta line under the title, presence stack, git chip. bolder (restrained).

## Persona red flags
- Alex: Pin/Follow two clicks; 15-item ungrouped slash menu; no shortcut hints; no in-place rename.
- Sam: 14 tab stops before the editor; toolbar not keyboard-reachable; toggle states to verify; Outline lacks current section.
- Writing team member: no link/comment on phone; no "/" hint; Escape leaves an empty paragraph; History unreadable; share/pin below the content.

## Minor observations
Body 15px vs decision-17's 16px; breadcrumb repeats the title; orphaned ellipsis at 360; side panels end short; disabled Comment reads as weak primary; placeholder contrast to check; doc bar wraps at 360; 13px to record in DESIGN.md.

## Questions
- Reading-first view for runbooks read at 3 a.m.?
- People and agents together as the page's headline; agent edits marked in the text?
- Export as HTML on every document, when the text already lives as markdown in the team's repository?
