---
id: decision-19
title: >-
  Export archive: a zip of markdown files with YAML front matter, yazl and
  yauzl, yaml
date: '2026-10-08 12:00'
status: accepted
---
## Context

FR-B-13 and FR-B-14 ask for "one archive of markdown files with their metadata, in the tree's folder
structure", exported from a collection and imported into one; AC-B-14-1 asks that an export imported into an
empty collection gives back the same documents, tree and metadata. The S2b plan
(`docs/plans/s2b-sharing-organising.md`, step 3, task-70.3) decides the format and the libraries before
step 12 builds it. Two more needs shape the choice:

- **Git collections (S3) store the same thing.** FR-B-02: every document a markdown file with its identifier
  (FR-B-15), title, place in the tree, order, tags and status in the file's metadata; the repository readable
  without the system. An export in the same file format means one writer and one reader for both.
- **An import is untrusted input.** The step's verification: an archive with `..` in a name, an absolute path,
  too many files or too many bytes is refused before anything is written (NFR-012 rate limits the upload).

What the legacy project does [LF]: a zip of `<path>.md` files, front matter joined and split by the same
functions as its git store, folder structure as the collection's, trashed items left out, built in memory
with JSZip (`legacy:server/routes/api.ts:548-570`); its import takes the zip as a base64 data URL, skips
files that cannot be created and reports only a count (`legacy:server/routes/api.ts:572-608`).

### The container: zip or tar

Zip opens with a double click on Windows, macOS and Linux file managers, which a team member exporting
"their" knowledge expects (PRODUCT.md, positioning). A gzipped tar does not on Windows. Node.js 26 has
neither in its standard library; it has `zlib` (deflate, `crc32`) only. Zip it is, as in the legacy project.

### Zip libraries at primary sources (npm registry, 2026-10-08)

| Package | Version, licence, released | Dependencies | Notes |
|---|---|---|---|
| **`yazl`** (write) | 3.3.1, MIT, 2024-11-23 | `buffer-crc32` 1.0.0 (MIT, no dependencies) | Output is a stream "piped to a slow destination" with back-pressure; deflate through Node's `zlib`; ZIP64 automatic; names with `..`, a leading `/` or a drive letter refused; types in `@types/yazl` 3.3.1 ([README](https://github.com/thejoshwolfe/yazl)) |
| **`yauzl`** (read) | 3.4.0, MIT, 2026-06-07 | `pend` 1.2.0 (MIT, no dependencies) | Same author as yazl. A name that "starts with `/` or a drive letter, or contains `..` path segments or `\\`" is an error, not an entry; `validateEntrySizes` "ensures that an entry's reported uncompressed size matches its actual uncompressed size", "implemented here as a security feature"; zip-bomb heuristics left to the caller; `lazyEntries` reads one entry at a time, as recommended to keep memory "under control"; ZIP64 read; tests on Node 12 and up; types in `@types/yauzl` 3.4.0 ([README](https://github.com/thejoshwolfe/yauzl)) |
| `fflate` | 0.8.3, MIT, 2026-05-16 | none | Zip and unzip, browser and Node; an unzip filter sees each file's `originalSize` before inflating it; the README says nothing of path validation, and lists "files up to 4GB" ([README](https://github.com/101arrowz/fflate)) |
| `@zip.js/zip.js` | 2.23.0, BSD-3-Clause, 2026-10-03 | none | Web-streams API for browsers first; 8.7 MB unpacked; releases almost daily |
| `jszip` | 3.10.2, MIT or GPL-3.0, 2026-09-08 | `lie`, `pako`, `setimmediate`, `readable-stream` | The legacy project's; whole archive in memory; one release since 2022 |
| `adm-zip` | 0.6.1, MIT, 2026-09-11 | none | Synchronous, whole archive in memory |
| `archiver` | 8.0.0, MIT, 2026-05-08 | nine, among them `async`, `readdir-glob`, `tar-stream` | Writes only |

yazl and yauzl are a matched pair, small, with one tiny dependency each and no install scripts, and yauzl
already refuses the unsafe names step 12 must refuse. fflate is the closest alternative, without
dependencies, but its unzip leaves name checks to the caller and reads the whole archive into memory.

### Front matter: YAML at primary sources (npm registry, 2026-10-08)

| Package | Version, licence, released | Dependencies | Notes |
|---|---|---|---|
| **`yaml`** | 2.9.1, ISC, 2026-09-11 | none | YAML 1.2, "the default schema is the `'core'` schema"; `YAML.parse` and `YAML.stringify` "just as you'd use `JSON.parse`"; `maxAliasCount` "prevent[s] exponential entity expansion attacks"; typings included ([documentation](https://eemeli.org/yaml/)) |
| `js-yaml` | 5.4.3, MIT, 2026-10-05 | `argparse` (its command line) | Version 5 released in September 2026; types included |
| `gray-matter` | 4.0.3, MIT, 2021-04-24 | `js-yaml`, `kind-of`, `section-matter`, `strip-bom-string` | Front matter wrapper; no release for five years |

Splitting `---` front matter from the body is a few lines; a YAML library is still needed to read metadata a
person wrote by hand in a git repository (S3), where JSON would not be what they expect. `yaml` has no
dependencies and a guard against alias expansion.

### Deeper check, asked by the owner (2026-10-08)

The owner asked what happens above 500 MB, and how to export or import anyway. Three questions, checked at
primary sources.

**How large an export can be.** The export has no size limit: the zip is written while it is downloaded. ZIP
needs its ZIP64 extension once an entry or the archive passes 4 GiB, or the archive holds more than 65,535
entries ([PKWARE APPNOTE 6.3.10](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT), 4.3.9.2,
4.4.1.4); yazl switches to it by itself above `2^32 - 2` bytes or 65,534 files, and only then
([yazl](https://github.com/thejoshwolfe/yazl)). Info-ZIP UnZip 6.0, libarchive (`bsdtar`) and current 7-Zip
read ZIP64 ([libarchive-formats(5)](https://man.freebsd.org/cgi/man.cgi?query=libarchive-formats&sektion=5));
macOS Archive Utility "does not understand ZIP64 format" (yazl's README); for Windows Explorer no Microsoft
source was found. Split ("spanned") zips are poorly supported: "Multi-part archives are not yet supported"
([unzip(1)](https://linux.die.net/man/1/unzip)). Large services split instead into independent archives
(Google Takeout: "Zip: These files can be opened on almost any computer", a 50 GB part recommended,
[Google](https://support.google.com/accounts/answer/3024190)) or prepare the export in the background and send
a link (Notion: "Exports can take up to 30 hours", the link expiring "after 7 days",
[Notion](https://www.notion.com/help/export-your-content)). A zip written on the fly has no stable bytes, so a
broken download cannot resume; for that it must first be written to disk (RFC 9110 section 14 makes ranges
optional; the rest is our inference). Proxies: nginx buffers responses unless the server sends
`X-Accel-Buffering: no`, and waits 60 s between two reads
([nginx](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)); Caddy and Traefik set no response
timeout by default ([Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy),
[Traefik](https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/)). Today an export is
text only (FR-B-13); it reaches 4 GiB only if attachments (FR-C-10) join it, which no requirement asks yet.

**How large an import can be.** Fastify refuses bodies over its `bodyLimit`, 1 MiB by default
([Fastify](https://fastify.dev/docs/latest/Reference/Server/)); a content-type parser receives the body as a
stream, which can be written to a temporary file instead of memory
([Fastify](https://fastify.dev/docs/latest/Reference/ContentTypeParser/)). In front, nginx accepts 1 MB by
default and answers 413 with a page "browsers cannot correctly display"
([nginx](https://nginx.org/en/docs/http/ngx_http_core_module.html)); Traefik's `readTimeout`, 60 s by default,
is "the maximum duration for reading the entire request, including the body", so a slow upload of hundreds of
megabytes fails unless it is raised; self-hosted NetBird puts Traefik in front, and documents no body limit of
its own ([NetBird](https://docs.netbird.io/selfhosted/reverse-proxy)); Caddy sets none. Comparable products:
Outline makes the import limit a setting (`FILE_STORAGE_WORKSPACE_IMPORT_MAX_SIZE`, "these can be especially
large", [Outline](https://raw.githubusercontent.com/outline/outline/main/.env.sample)); Notion takes "up to
5 GB per ZIP" and advises splitting archives of 10,000 files or more
([Notion](https://www.notion.com/help/import-data-into-notion)); Confluence Data Center says uploading "is only
suitable for small spaces" and has the administrator place large ones in a server folder
([Atlassian](https://confluence.atlassian.com/doc/restoring-a-site-152036.html)). Resumable uploads (the tus
protocol, `@tus/server` 2.4.5, MIT, with a Fastify example, [tus](https://github.com/tus/tus-node-server))
pass any proxy limit by sending parts, at the cost of a protocol, an endpoint and temporary state to clean up.
The browser shows upload progress through `XMLHttpRequest`
([MDN](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/upload)); `fetch` has no upload
progress.

**Reading an untrusted archive safely.** yauzl's `open()` reads the archive from a file by random access, so
memory stays bounded; `fromBuffer()` needs it all in memory. yauzl does not detect overlapping entries, the
"non-recursive zip bomb" with a ratio above 28 million
([Fifield, WOOT 2019](https://www.usenix.org/conference/woot19/presentation/fifield)); since it enforces each
declared size, a cap on the sum of declared sizes holds, and overlapping byte spans can be refused as Info-ZIP
does since CVE-2019-13232. Its one advisory, GHSA-gmq8-994r-jv83, is fixed since 3.2.1. fflate needs the whole
archive in memory, allocates from declared sizes without checking the output, and had GHSA-px8p-9vwx-vf98
(fixed in 0.8.3). Others are worse: `adm-zip` had eight advisories in 2026 besides its Zip Slip, and
`extract-zip` two symbolic-link advisories with no fix ([OSV](https://osv.dev)). The
[OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
asks that sizes be judged after decompression, names validated after decoding, NUL and `:` refused and name
lengths limited. `yaml` 2.9.1: `maxAliasCount` 100, `uniqueKeys` and no merge keys by default, no code from
tags, `__proto__` keys set as plain properties; its 2026 advisory GHSA-48c2-rrv3-qjmp (a stack overflow on deep
nesting, raised as a `RangeError`) is fixed since 2.8.3. `js-yaml` had about seven denial-of-service advisories
in 2026.

## Decision

Accepted by the owner on 2026-10-08, after the deeper check above. NFR-017 and AC-B-14-3 hold points 6 to 8.

1. **The archive is a zip**, one per collection export, named after the collection and the date.
2. **Each document is a `.md` file**: front matter between `---` lines, then the body in markdown. A
   document with children is `<name>.md` beside a folder `<name>/` holding them, so the tree is the folder
   structure. `<name>` is the title with the characters no file system takes replaced, and a number added
   when two siblings would share it.
3. **The front matter holds what FR-B-02 lists**, as git collections will: `id` (FR-B-15), `title`, `order`
   (among its siblings), `status` (`active` or `archived`; trashed documents are never exported), `tags`,
   `icon` (FR-B-20). Nothing else: no permissions, comments or authors (FR-B-02).
4. **`yazl` writes the zip and `yauzl` reads it**, with their `@types` packages, exact versions (decision-9).
5. **An export has no size limit.** It is streamed to the member as it is written, deflated, with
   `X-Accel-Buffering: no` so a proxy does not hold it back; yazl uses ZIP64 only where the format needs it,
   never forced, so ordinary exports open everywhere. An export that will need ZIP64 (over 4 GiB or 65,534
   files) is still made, and the member is told first that macOS's built-in tool cannot open it and which
   ones can. Splitting a large export into several independent archives, or preparing it in the background
   behind a link, waits for the requirement that puts attachments in exports.
6. **An import is streamed to a temporary file, never held in memory**, and read with yauzl's `open()` one
   entry at a time; the file is deleted when the import ends, however it ends.
7. **An import's size is a setting**, 500 MB by default, which an administrator may raise (a deployment
   setting, decision-8); the deployment guide says that the proxy's body limit and timeouts must be raised
   with it (nginx's 1 MB, Traefik's 60 s). Above it, the import is refused before it is sent: the browser
   checks the file's size, the server the declared length; the message names the limit and says to split the
   archive or ask an administrator.
8. **An import is checked whole before anything is written**, and refused whole if any check fails: at most
   10,000 entries; at most 20 MB declared for one file and the setting's size declared in all; no entry
   expanding more than 100 times; no two entries overlapping in the archive, nor an entry overlapping the
   central directory; names checked by yauzl (`strictFileNames`) and also refused when empty, with NUL, `:` or
   control characters, longer than 255 bytes a segment or 1,024 in all, or equal to another after Unicode NFC
   and case folding; no symbolic links, no encrypted entries, compression stored or deflate only; only `.md`
   files and folders. The bytes actually read are counted as well.
9. **Names in the archive never become paths on the server**: every entry becomes a database record.
10. **`yaml` reads and writes the front matter**, the core schema, `uniqueKeys`, no merge keys,
    `maxAliasCount` at most 100, front matter at most 64 KB; every error is caught, a stack overflow included;
    only the keys of point 3 are read, checked against a schema. A file whose front matter fails is skipped and
    reported (FR-B-14).
11. **Deferred**, each to come with the need that asks for it: resumable uploads (tus), an administrator's
    import from a folder on the server, and imports from a git repository (S3's git collections).

## Consequences

- Step 12 of S2b and git collections (S3) share one writer and one reader of document files; the format is
  written once, in the architecture's data model.
- Four production dependencies for the server, none for the client: `yazl`, `yauzl`, `yaml`, and through
  them `buffer-crc32` and `pend`; plus `@types/yazl` and `@types/yauzl` for development.
- yazl's last release is from November 2024: the format is stable, but its "error handling isn't very well
  tested" (its 3.1.0 notes), so step 12 tests a broken output stream. yazl 4 will drop `dateToDosDateTime`,
  which we do not use.
- An archive made elsewhere imports if it follows point 2; one without front matter imports its files as
  documents titled after their names.
- The owner's deployment, behind NetBird and so Traefik, needs Traefik's `readTimeout` raised before large
  imports work; checked at installation with the other open points of decision-8.
- The checks of point 8 are written as tests with crafted archives: a `..` name, an absolute name, a symbolic
  link, an overlapping bomb, a ratio bomb, a declared size that lies, duplicate names after normalisation.
- A new setting, the import size, joins the deployment's settings and the deployment guide.
