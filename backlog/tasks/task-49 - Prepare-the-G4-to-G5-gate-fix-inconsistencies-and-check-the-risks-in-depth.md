---
id: TASK-49
title: 'Prepare the G4 to G5 gate: fix inconsistencies and check the risks in depth'
status: In Progress
assignee: []
created_date: '2026-10-05 13:55'
updated_date: '2026-10-05 13:59'
labels:
  - process
dependencies: []
ordinal: 62000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The G4 to G5 gate report (2026-10-05) found inconsistencies: AGENTS.md section 12.1 and other documents name tests test_ac_..., while decision-12 and docs/engineering/testing.md put the criterion ID in the test name; frontend.md still says no technology is chosen. The owner asked to fix them and to check the gate's risks in depth at primary sources.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 every document names tests the same way as decision-12
- [x] #2 frontend.md status and introduction match the accepted decisions
- [x] #3 each gate risk is checked at primary sources, with findings recorded
- [x] #4 make verify passes
<!-- AC:END -->
