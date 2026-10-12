---
id: decision-22
title: >-
  Attachments: the file as the request body, the type from its first bytes,
  served with sandboxing headers; @fastify/helmet and a strict CSP for the app
date: '2026-10-12 13:30'
status: superseded by decision-23
---
## Context

S3a ([`docs/plans/s3a-editor-realtime.md`](../../docs/plans/s3a-editor-realtime.md), step 6, task-74.6) decides how
attachments are uploaded and served, before step 7 builds them. FR-C-10: an editor attaches images and other
files, up to a configured size (10 MB by default; OQ-018 resolved: images and other files), and sets an image as
a cover; images are shown, other files are offered for download, "never run or shown inline". FR-C-11: an
attachment is shown only to those who may read its document and to its share link's viewers, never served
without that check. NFR-012: uploads are rate limited. NFR-013: what members write, attachments included,
cannot run code in another member's browser. AC-C-10-3: an attached HTML or script file is downloaded, not
shown or run. Decision-3 point 4: attachments are files in the data directory under random identifiers.
Checked as decision-21 was, at primary sources, in three strands (2026-10-12).

### Upload

- **`@fastify/multipart`** 10.1.3 (2026-10-08, Fastify 5): its chain had five high advisories in 2026
  (GHSA-62qx-hpj5-j6hc and GHSA-vmph-573x-85f6 fixed in 10.1.1; in `@fastify/busboy`, GHSA-x8mw-p69m-v3mx and
  GHSA-xjh9-v7x6-24jw fixed in 3.2.1, GHSA-gxm5-99cw-xjw9 in 3.2.2, from 2026-10-02 to 2026-10-05) (OSV); a
  file over `fileSize` is silently truncated if `throwFileSizeLimit` is off and `truncated` unchecked
  ([README](https://github.com/fastify/fastify-multipart)); the Zod type provider describes no multipart body
  (fastify-type-provider-zod issues #69, #160). Docmost uses it with one file per request.
- **The file as the request body**, as the archive import already does (decision-19): a request whose type is
  not form-urlencoded, multipart or text is not "CORS-safelisted", so a cross-site page cannot send it without
  a preflight ([Fetch](https://fetch.spec.whatwg.org/#cors-safelisted-request-header)), unlike a multipart form
  post; Fastify enforces `bodyLimit` only when it parses the body itself, so a streamed body needs our byte
  counter ([ContentTypeParser](https://github.com/fastify/fastify/blob/main/docs/Reference/ContentTypeParser.md)),
  which the import has; a header cannot carry a name outside Latin-1 from `fetch`, a query parameter can.
- **Progress:** `fetch` reports none for uploads, and streaming request bodies are Chrome-only in 2026 (MDN
  browser-compat-data); `XMLHttpRequest.upload` reports it in every browser.
- **On disk:** a temporary file in the data directory, then a rename (atomic on one file system, POSIX
  rename(2)), then the database row; the temporary file removed on any failure, an abort or a full disk.

### The file's type

- **`file-type`** 22.1.1 (2026-09-17, ESM, Node 22 and up) reads magic numbers and does not detect text: HTML
  and SVG give `undefined` ([README](https://www.npmjs.com/package/file-type)); its README calls robustness
  against malformed input best-effort and asks for a worker with a timeout on untrusted files; 2026 brought an
  infinite loop (GHSA-5v7r-6r5c-r473) and a zip bomb (GHSA-j47w-4g3g-c36v), both fixed before 22. A scratch run
  found `GIF89a=1;alert(1)//` detected as a GIF: a polyglot.
- **Our own check:** the WHATWG MIME Sniffing standard (§6.1) gives the image signatures, PNG 8 bytes, JPEG 3,
  GIF 6, WebP 14; AVIF's `ftyp` box with brand `avif` or `avis` in its first 12 bytes. About twenty lines,
  sixteen bytes read, no parser to stall.
- **SVG:** scripts do not run in `<img>`, but they do when its address is opened directly
  ([MDN, SVG as an image](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image)).
- **Polyglots:** with `nosniff`, a file served as an image cannot be loaded as a script or a style (Fetch
  §3.6.1), and opened directly it is drawn as an image; image sniffing never yields a scriptable type (MIME
  Sniffing §7.2).
- **Re-encoding with `sharp`** 0.35.5: about 19 MB of native libraries per platform and their own recurring
  advisories (libvips, libheif, librsvg in 2026); OWASP: rewriting "does not guarantee that all malicious
  content is removed" ([File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)).

### Serving, and the app's own headers

- Google's security team ([2023](https://security.googleblog.com/2023/04/securely-hosting-user-data-in-modern.html)):
  for content that is not HTML or JavaScript a separate domain is no longer needed when the response carries
  `Content-Disposition: attachment`, `Content-Security-Policy: sandbox` with `default-src 'none'`,
  `Cross-Origin-Resource-Policy` and `X-Content-Type-Options: nosniff`; for HTML or SVG, `sandbox` is "likely
  sufficient" short of Spectre-class attacks. `sandbox` gives the file an opaque origin, no script, no cookies,
  in every browser since 2016 ([MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/sandbox)).
  RFC 6266 asks for both `filename` and `filename*`.
- `@fastify/static`'s `sendFile` and `download` (already a dependency, 10.1.5; the route advisories of 2026 are
  fixed by 10.1.2) handle ranges, ETag and last-modified; `reply.send(stream)` does not.
- **Found on the way:** the server sends no security header today, no CSP, no `nosniff`, no `frame-ancestors`,
  although decision-10 named `@fastify/helmet`. `@fastify/helmet` 13.1.2 (2026-10-08, Fastify 5, no OSV
  advisory) sets them, per route if needed; its defaults allow `https:` in `style-src` and `font-src`, a third
  party, so its directives are written out instead.
- **A strict CSP for the app:** `script-src 'self'` holds (Vite's scripts are files; Lucide's icons are
  same-origin imports); `connect-src 'self'` covers the WebSocket (CSP3 §6.7.2: `'self'` matches `wss:` on an
  `https:` page); our editor sets `style` attributes (text alignment, colours, highlight, tables, the
  collaboration cursors, the Twemoji decoration), which `style-src-attr` governs (CSP3 §6.1.15), so it needs
  `'unsafe-inline'` there and only there; CSS cannot run script. Tiptap injects a `<style>` element unless
  `injectCSS: false`.
- **Share links:** the token in the image's path serves as the capability, revoked with the link;
  `Referrer-Policy: no-referrer` keeps it from other sites; the logs already hide share tokens (NFR-014).

### SVG shown inline (owner, 2026-10-12)

The owner asked for SVGs to be shown in documents, for charts and diagrams, and how others do it. At primary
sources (their code, and headers fetched on 2026-10-12):

| Product | How an uploaded SVG is shown | Source |
|---|---|---|
| GitHub (and Gitea, which copied it) | In `<img>`; served as `image/svg+xml` with `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox` and `nosniff` | headers of `raw.githubusercontent.com`, observed; Gitea PR #14101 |
| GitLab | In `<img>`; served with `Content-Disposition: attachment` and `nosniff`; SVG listed as `DANGEROUS_IMAGE_EXT`, "only embedded inline with proper filtering" | `lib/gitlab/file_type_detection.rb`; CVE-2020-13339 and CVE-2020-13271 were SVG XSS |
| Outline, Mattermost, Docmost | In `<img>`, the file served as a download; Outline: SVGs "can contain JS" | `server/storage/files/BaseStorage.ts`; `files.go`; `attachment.controller.ts` |
| Discourse | Off by default; cleaned on the server against an allow-list of 23 elements with an XML parser, served with `CSP: sandbox` | `lib/upload_creator.rb` `clean_svg!`; CVE-2023-30538 |
| MediaWiki | Refused at upload when it holds scripts (a deny-list), thumbnails rasterized by `rsvg-convert` | `includes/Upload/UploadVerification.php` |
| Nextcloud | Preview rasterized by Imagick; refused when it holds any `href` | `lib/private/Preview/SVG.php`; CVE-2024-52515 |
| BookStack, Confluence | Not shown (BookStack's gallery: raster only; CVE-2026-84695 came through its drawings) | `ImageService.php`; CONFSERVER-25873 |

- In `<img>` an SVG runs in "secure animated mode": no script, no external resource (SVG Integration). Opened
  directly, `sandbox` gives it an opaque origin and no script, in every browser since 2016; ignored in `<meta>`
  and in report-only headers (MDN). With `default-src 'none'`, `<use href>` to elsewhere and CSS `url()` load
  nothing; `javascript:` links and `<foreignObject>` scripts need script, which `sandbox` refuses. One escape is
  known, CVE-2021-43543 (Firefox's sandbox, fixed in 95). GitLab shows SVGs in `<img>` though they are served
  `attachment`.
- Cleaning on the server: DOMPurify needs a DOM (its README calls happy-dom "not considered safe"; 21 of its
  ~30 advisories came in 2026); a pure XML allow-list (Discourse's way) needs a parser of its own, and Node's
  are unmaintained (`saxes` 6.0.0, 2021) or advisory-heavy (`@xmldom/xmldom`, 20 in 2026; `fast-xml-parser`,
  entity expansion). Rasterizing: `@resvg/resvg-js` unreleased since 2024-03-26; `sharp`'s librsvg had an
  advisory on 2026-10-06; and a PNG loses text and sharpness.
- The one way an SVG becomes XSS here is reaching the page's DOM other than through `<img>` (`innerHTML`,
  `<object>`, `<embed>`, `<iframe>`, an editor node that inlines markup); a test keeps that from happening.

## Decision

Accepted by the owner on 2026-10-12, with SVG shown inline as GitHub and GitLab do (the owner's request).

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
5. **`@fastify/helmet` 13.1.2 for the whole app**, as decision-10 named it, with written-out directives:
   `default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self'
   data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self';
   frame-ancestors 'none'`, `Referrer-Policy: no-referrer`, frames denied, HSTS in production only; Tiptap with
   `injectCSS: false`, its CSS in the app's own. The attachment routes set the headers of point 3 instead.
   First in report-only, measured on every screen by the end-to-end suite, then enforced in the same step.
   Trusted Types later, as their own step.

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
