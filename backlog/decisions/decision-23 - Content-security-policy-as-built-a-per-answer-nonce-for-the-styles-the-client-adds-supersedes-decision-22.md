---
id: decision-23
title: >-
  Content security policy as built: a per-answer nonce for the styles the client
  adds; supersedes decision-22
date: '2026-10-12 14:20'
status: proposed
---
## Context

decision-22 (accepted 2026-10-12) settled attachments and a strict content security policy for the whole app.
S3a step 7 ([`docs/plans/s3a-editor-realtime.md`](../../docs/plans/s3a-editor-realtime.md), evidence 7b,
task-74.7) built it, first in report-only with an end-to-end fixture (`e2e/policy.ts`) that fails any test on
any `securitypolicyviolation`. Every test failed, from three sources; two were fixed inside decision-22 (Zod's
`Function('')` probe, turned off in the browser by `jitless`; the browser's `/favicon.ico` request, redirected
to sign-in off the origin, answered by an empty `data:` icon). The third is not possible inside it:

- **React Aria adds `<style>` elements.** In the installed `react-aria` 3.52.1, `usePress` adds one rule for
  every pressable element (`touch-action: pan-x pan-y pinch-zoom`, so a tap is not delayed or zoomed on touch
  screens: `dist/private/interactions/usePress.mjs`), and `usePreventScroll` adds one while a modal is open on
  iOS (`overscroll-behavior: contain`, so the page behind does not scroll: `dist/private/overlays/
  usePreventScroll.mjs`). `style-src 'self'` refuses both, with no error a member sees: presses behave worse on
  touch screens, and on an iPhone or iPad the page scrolls under a dialog.
- **React Aria takes a nonce for them**: each element gets the nonce returned by `getNonce`, read from a
  `<meta property="csp-nonce">` element's `nonce` (or `content`), else from `__webpack_nonce__`
  (`dist/private/utils/getNonce.mjs`, `getMetaValue.mjs`). The meta element is the convention Vite also uses
  for its own injected styles ([vite#16052](https://github.com/vitejs/vite/pull/16052)).
- **A nonce is safe only if it is new for every response** and comes from a secure random source
  ([MDN, `style-src`](https://developer.mozilla.org/docs/Web/HTTP/Headers/Content-Security-Policy/style-src));
  a fixed one is a known weakness ([Acunetix](https://www.acunetix.com/vulnerabilities/web/static-nonce-identified-in-content-security-policy-csp/)).
  The page is served with `Cache-Control: no-cache`, so no cache hands one response's nonce to another.
- **Alternatives looked at.** An element with React Aria's own identifier (`react-aria-pressable-style`) placed
  in the page makes `usePress` skip its `<style>`, its rule then copied into our CSS; it rests on an internal
  name and leaves the iOS modal unfixed, as `usePreventScroll` has no such check. `'unsafe-inline'` in
  `style-src` would allow any injected `<style>`. Hashes would need every rule's text known in advance and
  kept in step with the library.

Separately, `@fastify/helmet` 13.1.2, named by decision-22, was published 2026-10-08 and is under the 7-day
`minimumReleaseAge` of decision-9 until 2026-10-15; 13.1.1 (2026-08-19, same dependencies and options) is
installed meanwhile.

The owner chose to keep the nonce and record it as a decision superseding decision-22, and to stay on 13.1.1
until 13.1.2 may be installed (2026-10-12).

## Decision

decision-22's points 1 to 4 stand unchanged, restated here so that this decision is whole; point 5 is
replaced.

1. **Upload as the request's body**: `PUT /api/documents/{id}/attachments?name=<name>`, the file itself as the
   body, read through a content-type parser for the accepted types and `application/octet-stream` (never
   `*`, never `text/plain` or `multipart/*`), streamed to a temporary file in the data directory with the byte
   counter of the archive import, capped at `HOMELAB_ATTACHMENT_LIMIT` (10 MB); then renamed to a random
   identifier and recorded with its type, size, name and uploader, with its audit entry; the temporary file
   removed on any failure. Rate limited (NFR-012). The browser sends it with `XMLHttpRequest`, for its
   progress. No `@fastify/multipart`.
2. **The type from the first bytes, by our own check**: PNG, JPEG, GIF, WebP and AVIF by their signatures
   (WHATWG MIME Sniffing §6.1; AVIF's `ftyp` brand), and SVG by its root element (`<svg` in the SVG namespace,
   after an optional XML declaration, comments and doctype, in the first kilobyte). These six are shown in a
   document; the five raster types may also be a cover. Every other file, HTML included, is stored and served
   as `application/octet-stream`, whatever the browser declared. No `file-type`, no re-encoding, no cleaning.
3. **Served with sandboxing headers**, through `@fastify/static`'s `sendFile` after the permission check (FR-C-11):
   `Content-Security-Policy: default-src 'none'; sandbox`, `X-Content-Type-Options: nosniff`,
   `Cross-Origin-Resource-Policy: same-origin`; raster images `Content-Type` as detected and
   `Content-Disposition: inline`, `Cache-Control: private, no-cache` with ETag; **SVG as GitHub and GitLab
   together**: `image/svg+xml`, `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline';
   sandbox` (its own `<style>` may draw it), `Content-Disposition: attachment` (opened directly, it is saved,
   not shown), `nosniff`, `Cache-Control: private, no-cache`; shown in a document only by `<img src>`, never
   inlined into the page, a test holding it; every other file
   `application/octet-stream`, `Content-Disposition: attachment` with `filename` and `filename*`,
   `Cache-Control: private, no-store`. One domain; a separate one for user content only if attachments ever
   become reachable without a session beyond share links.
4. **Share links' images** at `/api/public/shares/{token}/attachments/{id}`, read only when the token is live
   and the attachment belongs to that document.
5. **`@fastify/helmet` for the whole app**, as decision-10 named it: 13.1.1 until 13.1.2 is seven days old
   (2026-10-15, task-78), with written-out directives:
   `default-src 'self'; script-src 'self'; style-src 'self' 'nonce-<n>'; style-src-attr 'unsafe-inline';
   img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none';
   form-action 'self'; frame-ancestors 'none'`, `Referrer-Policy: no-referrer`, frames denied, HSTS only when
   the public address is HTTPS. `<n>` is 16 random bytes from `crypto.randomBytes`, base64, made for each
   answer; the page's handler writes the same value into `<meta property="csp-nonce" nonce="<n>">`, from which
   React Aria sets it on the `<style>` elements it adds. No script gets a nonce: `script-src` stays `'self'`.
   Tiptap with `injectCSS: false`, its base rules in the app's CSS; Zod `jitless` in the browser, set by the
   client's first import; the page's icon an empty `data:` address. The attachment routes set the headers of
   point 3 instead. Enforced after a report-only pass of the end-to-end suite, whose fixture keeps failing any
   test on any violation. Trusted Types later, as their own step.

## Consequences

- No new dependency for uploads or types; one for headers (`@fastify/helmet`), which decision-10 already named.
- An attached HTML or script file is always a download, opened in an opaque origin if opened at all
  (AC-C-10-3); charts and diagrams in SVG show in documents, drawn by `<img>` where no script runs, and their
  address opened directly saves the file in a sandbox (owner, 2026-10-12).
- A product built this way stays safe only while SVGs reach the page through `<img>` alone: the editor's image
  node draws `<img>`, and a test fails if an SVG's markup ever enters the page.
- Every page gets a CSP and the app cannot be framed; a style the CSP blocks shows as a broken screen, which
  the report-only pass and the end-to-end suite catch before enforcing.
- Upload progress needs `XMLHttpRequest` in one place of the client, beside `fetch` everywhere else.
- A polyglot image stays an image; re-encoding and a separate domain are left until attachments are public.
- A style element added by the client runs only with the answer's nonce: what React Aria adds works, and an
  injected `<style>` without it is still refused; scripts gain nothing from it.
- The page cannot be cached with its nonce: it is served `no-cache`, and must stay so.
- A library that adds `<style>` without reading the meta element shows up as a failing end-to-end test, not as
  a silently broken screen.
- decision-22 becomes *superseded by decision-23* when this decision is accepted.
