---
id: TASK-117
title: The full gate passes without failures that come and go
status: In Progress
assignee: []
created_date: '2026-11-25 10:12'
updated_date: '2026-11-27 13:54'
labels:
  - bug
dependencies: []
ordinal: 261000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On 2026-11-25 the full gate (make check) failed three times in a row on a commit of documents only, each time on a different test that passes alone: (1) packages/server/src/access/invitations.test.ts AC-A-19-1 timed out after an unhandled 'listen EADDRINUSE 127.0.0.1:<port>' (a local port taken during the run); (2) e2e/s3b-exit.spec.ts:85 on firefox-desktop, the notice 'also changed outside homelab' not visible within 5 s after 'Check for updates now' (seen before, now and then); (3) packages/server/src/git/ssh-docker.test.ts AC-G-05-1, the 'docker build' of the test SSH server failing within the run, while it builds alone. To measure each before changing anything: which test or server takes the port in (1), whether the check in (2) arrives later than 5 s or not at all, and what docker build printed in (3).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each of the three causes measured and shown, and the full gate passing five times in a row with whatever change it leads to, agreed by the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-25, measured and parked by the owner's choice to move on: (1) a probed port taken before it is listened on (identity-provider.ts freePort, then startProvider) was not reproduced in 14,000 tries, one process and eight at once; Windows does not hand back a just-closed port. (2) and (3) not seen in five full gates in a row on unchanged code (13 to 14.5 min each). Those five gates gave four green and one other failure: e2e/s9b-exit.spec.ts:347 on firefox-360px, the option 'Nina Example' not visible 5 s after pressing New owner; its trace was overwritten by the next run. Next time: keep test-results of each failed run.

2026-11-27, measured again and closed by the owner's choice: (2) the notice 'also changed outside homelab' measured with a temporary probe in e2e/s3b-exit.spec.ts (since removed) in five full gates in a row, every browser and size: it arrived 230 to 980 ms after 'Check for updates now', 30 of 30, never later than 5 s; the earlier failure is not reproduced and nothing was changed. (1) and (3) not seen in these five gates either. The five gates gave four green and one other failure, e2e/s8-exit.spec.ts:238 on firefox-360px (an agent's presence not shown), its trace kept; it is task-121. Acceptance criterion: the three causes measured as above; five green gates in a row not reached because of task-121, which carries that criterion on (owner, 2026-11-27).
<!-- SECTION:NOTES:END -->
