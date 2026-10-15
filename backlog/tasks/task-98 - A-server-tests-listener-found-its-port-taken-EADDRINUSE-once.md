---
id: TASK-98
title: 'A server test''s listener found its port taken (EADDRINUSE), once'
status: To Do
assignee: []
created_date: '2026-10-15 13:44'
updated_date: '2026-10-15 13:44'
labels:
  - bug
dependencies: []
ordinal: 178000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
2026-10-15, make check of a commit of documents only: git-realtime.test.ts AC-D-01-3 timed out at 20 s, and Vitest reported an unhandled EADDRINUSE on 127.0.0.1:58308 (listen). A port in the ephemeral range taken twice suggests a test choosing a port itself rather than asking for port 0, or two listeners racing. Next: find which helper listens on a port it chose, as lesson L-023 says.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The listener that chose a taken port is found and asks the system for a free one, or the failure is not seen in 20 full runs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-15, likely cause read in the code: packages/server/src/test/identity-provider.ts probes a free port (listen on 0, close) and then the test provider listens on that number (oidc-provider.ts:139): between the close and the listen, another test file running at the same time can take it. Fix to try: let the provider listen on 0 itself and read its port back.
<!-- SECTION:NOTES:END -->
