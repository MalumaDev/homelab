---
id: decision-20
title: 'Emoji: Twemoji SVGs served from our own origin, names from emojibase-data'
date: '2026-10-08 15:00'
status: accepted
---
## Context

FR-B-20 (owner, 2026-10-07): where an administrator turns emoji on (off by default), a document's or a
collection's icon may be an emoji "found by name in the member's language, drawn from one open emoji set so
that it looks the same on every device, with the attribution its licence asks for"; AC-B-20-2: "a chosen emoji
is drawn the same on Windows, Android and Apple devices". The product's own interface uses no emoji
(decision-17). task-59 asks for the set and its names to be checked at primary sources and proposed in S2b;
the S2b plan (`docs/plans/s2b-sharing-organising.md`, step 4, task-70.4) does it before step 11 builds the
picker. Constraints from the rest of the system: offline use (CON-003), a strict Content-Security-Policy with
no third-party origin at run time (NFR-013), Italian and English (CON-007).

### The set, at primary sources (repositories and npm registry, 2026-10-08)

| Set | Graphics licence | Latest release | Emoji version | SVG set |
|---|---|---|---|---|
| **Twemoji**, the maintained fork [jdecked/twemoji](https://github.com/jdecked/twemoji) | CC BY 4.0 (code MIT) | v17.0.3, 2026-06-01 | 17.0 | 4,009 files, 10.1 MB, about 2 KB each; skin tones and ZWJ sequences included |
| Noto Emoji ([googlefonts/noto-emoji](https://github.com/googlefonts/noto-emoji)) | images Apache-2.0, fonts OFL-1.1 | 2026-09-24 | 18.0 | 3,750 files, 42.2 MB, about 7.7 KB each; flags as PNG only |
| OpenMoji ([hfg-gmuend/openmoji](https://github.com/hfg-gmuend/openmoji)) | CC BY-SA 4.0 | 17.0.0, 2026-04-23 | 17.0 | a deliberately "open" drawing style, unlike the emoji members know |
| Fluent Emoji ([microsoft/fluentui-emoji](https://github.com/microsoft/fluentui-emoji)) | MIT | no releases; assets unchanged since 2025-01-30 | not stated | no flags |

- **A colour font does not meet AC-B-20-2.** Noto's bitmap font (CBDT) "is supported by Android and
  Chrome/Chromium OS… On macOS, only Chrome supports it" (its README), and its COLRv1 font renders in Chrome,
  Edge and Firefox but in no version of Safari ([caniuse, COLRv1](https://caniuse.com/colr-v1)). Images are
  needed.
- **Twemoji's terms.** Graphics under CC BY 4.0, which asks to name the creator, link the licence and say
  whether the work was changed (§3(a)), and asks no share-alike; the README "will accept a mention in a project
  README or an 'About' section or footer". OpenMoji's CC BY-SA would bind any changed graphics to the same
  licence.
- **Twemoji's npm packages lag**: `@twemoji/api` 17.0.3 is only the text parser, pointing at a CDN by default;
  `@twemoji/svg` stops at 15.0.0. The current SVGs are in the repository's tagged release.
- **What others do**: Mastodon serves a Twemoji SVG set from its own origin, one file per code point
  (`public/emoji/1f600.svg`); Discord shows Twemoji, from the same fork (Emojipedia, not Discord's own
  documentation); Slack and GitHub show each device's own emoji, which differ from one device to another.

### The owner's review (2026-10-08)

The owner accepted the proposal with one change: Twemoji everywhere, not only for icons. A member's emoji
typed in a title, a document or a comment would otherwise look different on each device, the very thing
FR-B-20 avoids for icons. FR-C-15 and AC-C-15-1 now ask it.

### The names, at primary sources (npm registry, 2026-10-08)

| Package | Version, licence, released | Italian | Emoji version | Data |
|---|---|---|---|---|
| **`emojibase-data`** ([milesj/emojibase](https://github.com/milesj/emojibase)) | 17.0.0, MIT, 2025-11-17 | yes, from CLDR 48: 🚀 is "razzo", keywords "astronave, spazio, viaggio…"; groups translated | 17 | per locale `compact.json`: Italian 95 KB and English 83 KB gzipped; skin tones nested; plain JSON |
| `@emoji-mart/data` | 1.2.1, MIT, 2024-04-25 | no: English keywords, `it.json` holds the picker's own words only | 15 | — |
| `unicode-emoji-json`, `emojilib` | 0.9.0 and 4.0.3, MIT, 2026-04-18 | no | 17 | English only |
| `cldr-annotations-full` | 48.2.0, Unicode-3.0, 2026-03-18 | yes | — | names and keywords only: no groups, no order, no skin tones |

emojibase's own `fetchEmojis` loads from a CDN, which offline use and our CSP rule out; its README also
documents importing the JSON files directly. Its labels come from Unicode CLDR, under the Unicode License v3.

## Decision

Accepted by the owner on 2026-10-08, with Twemoji everywhere (point 7).

1. **Twemoji** is the emoji set, from the jdecked fork, at an exact release (v17.0.3): one SVG file per emoji,
   named by its code points.
2. **Served from our own origin**: the build copies the release's SVG folder into the client's static files
   (`/emoji/<code points>.svg`); the release is installed as a pinned tarball of its tag, its checksum in the
   lockfile, never fetched at run time. Emoji are drawn with `<img>` from our origin, so the CSP needs nothing
   new. An emoji is fetched only when shown; the service worker keeps those fetched for offline use. No
   Twemoji package is shipped to the browser.
3. **Names from `emojibase-data`** 17.0.0, exact version: `it/compact.json` and `en/compact.json` with their
   `messages.json` (group names), loaded when the picker first opens, as chunks of their own, never in the main
   bundle. A search matches the label and keywords in the member's language, then in English, without
   accents or case.
4. **What is stored is the emoji itself**, as text (its Unicode sequence), never a file name; the server accepts
   an icon emoji only when it is one emoji (`\p{RGI_Emoji}` in a `v`-flag regular expression), so nothing else
   can be stored as one. The client maps it to its Twemoji file, dropping U+FE0F as Twemoji's names do.
5. **Attribution**, in the picker's emoji tab and on the product's About page: "Emoji graphics: Twemoji, by
   Twitter, Inc. and other contributors (github.com/jdecked/twemoji), licensed under CC BY 4.0
   (creativecommons.org/licenses/by/4.0). Unmodified." The third-party notices also list emojibase-data (MIT)
   and the Unicode CLDR data in it (Unicode License v3).
6. **When Unicode adds emoji**, a newer Twemoji release and `emojibase-data` are taken together, so that every
   name found has a drawing.
7. **Twemoji everywhere** (FR-C-15): every emoji in what members and agents write (titles, names, document
   text, comments, reactions, tags) is drawn as its Twemoji image, whatever the emoji setting, which governs
   only the picker's emoji tab. One shared component finds emoji in text (`\p{RGI_Emoji}`) and draws each as an
   `<img>` whose `alt` is the emoji itself, so it copies and is read aloud as itself; the text stored never
   changes. The editor (S3) draws them the same way without changing the document; the public page of a share
   link too. The product's own words still use no emoji (decision-17).

## Consequences

- About 10 MB of SVG files in the container image and the client's static files; a member's browser downloads
  only the emoji it shows (about 2 KB each), and about 180 KB of names the first time the picker opens.
- Two development dependencies and no production one on the server: the Twemoji release tarball (assets only)
  and `emojibase-data`. The tarball is outside npm, so the 7-day minimum release age (decision-9) does not
  apply to it: a new release is taken by hand, after it is a week old.
- Every emoji looks the same on every device, icons and text alike (AC-B-20-2, AC-C-15-1); a member types
  them with their own keyboard and sees them drawn as Twemoji.
- More emoji images are fetched than icons alone, each once, then kept by the service worker.
- S2b draws them in titles and names (step 10, with the icons); S3 in the editor and the share link's page;
  S5 in comments and reactions.
- Twemoji is at Emoji 17.0, Noto already at 18.0: Emoji 18 arrives when Twemoji publishes it.
- Step 11 of S2b builds the emoji tab with the attribution; `DESIGN.md` records how an emoji icon sits beside a
  product icon.
