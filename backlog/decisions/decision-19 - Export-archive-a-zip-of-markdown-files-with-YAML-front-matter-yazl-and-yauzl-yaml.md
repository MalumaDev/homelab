---
id: decision-19
title: >-
  Export archive: a zip of markdown files with YAML front matter, yazl and
  yauzl, yaml
date: '2026-10-08 12:00'
status: proposed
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

## Decision

1. **The archive is a zip**, one per collection export, named after the collection and the date.
2. **Each document is a `.md` file**: front matter between `---` lines, then the body in markdown. A
   document with children is `<name>.md` beside a folder `<name>/` holding them, so the tree is the folder
   structure. `<name>` is the title with the characters no file system takes replaced, and a number added
   when two siblings would share it.
3. **The front matter holds what FR-B-02 lists**, as git collections will: `id` (FR-B-15), `title`, `order`
   (among its siblings), `status` (`active` or `archived`; trashed documents are never exported), `tags`,
   `icon` (FR-B-20). Nothing else: no permissions, comments or authors (FR-B-02).
4. **`yazl` writes the zip and `yauzl` reads it**, with their `@types` packages, exact versions (decision-9);
   the export is streamed to the response, compressed with deflate.
5. **An import is checked before anything is written**: yauzl's own name and size checks, plus at most
   10,000 entries, 20 MB a file and 500 MB in all by the sizes the archive declares, read one entry at a time
   (`lazyEntries`); an archive failing any of these is refused whole. The limits are constants of the
   server; they become settings when a team needs more.
6. **`yaml` reads and writes the front matter**, the core schema, `maxAliasCount` at its default; a file whose
   front matter does not parse is skipped and reported (FR-B-14).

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
