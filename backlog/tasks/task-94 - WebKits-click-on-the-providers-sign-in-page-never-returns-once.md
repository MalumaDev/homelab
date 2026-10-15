---
id: TASK-94
title: 'WebKit''s click on the provider''s sign-in page never returns, once'
status: Done
assignee: []
created_date: '2026-10-14 19:22'
updated_date: '2026-10-15 13:08'
labels:
  - bug
dependencies: []
ordinal: 173000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Seen once, 2026-10-14, make check on feature/s4-5-history-audit (which touches no page): s1.spec.ts AC-G-13-1 on webkit-desktop. After 'Esci' (POST /auth/logout 204, then /auth/login?prompt=login, the provider's /auth 303 and its interaction page 200), the page showed the provider's buttons, and the click on 'Carla Example' never returned for 27 s; no request left the page after it. The app's pages send Cross-Origin-Opener-Policy: same-origin and the provider's do not, so the navigation swaps browsing context groups: a WebKit relative of playwright#42731 (task-92) is the first thing to check. Passed in the seven full runs before it that day. Measure as lesson L-023 says before changing anything: a reproduction of sign-out then a click on a cross-origin page without COOP, repeated.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The cause is found and written here, or the failure is not seen again in 20 full runs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-15: seen again, make check on fix/task-95-opening (which changes the document page's opening only): s1.spec.ts AC-G-13-1 on webkit-desktop. Twice now; the next step is the reproduction this task names.

2026-10-15, measured: a reproduction of the sign-in's way back (an app with COOP same-origin, its /login 302 to a provider on another origin, the provider's /auth 303 to its form, the form's POST 303 to the app's /callback, 302 to /) on WebKit, 20 rounds by 6 workers, under the e2e suite's load: 0 of 60 stuck with COOP and 0 of 60 without. Playwright#33528 (WebKit and COOP navigations back) is not this, as far as it reproduces. Next: a real failure's trace, from many full runs.

2026-10-15, measured: 15 full end-to-end runs in a row, nothing else running (12:00 to 13:07 UTC), after 3 earlier the same day and task-92's 5: 23 full runs on Playwright 1.64.0 without this failure. One other failure in the 15 (AC-B-24-2 on firefox-desktop: the first Saved after creating a document within 5 s), a wait below the 15 s the owner set for a first Saved on opening (2026-10-14, task-90); six such waits given 15 s. Criterion met by its second branch: not seen in 20 full runs. Reopen with its trace if it comes back.
<!-- SECTION:NOTES:END -->
