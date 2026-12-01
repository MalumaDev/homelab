---
name: homelab
description: A team's knowledge base on warm paper, written in ink with one cobalt pen.
colors:
  accent-cobalt: "#2450d8"
  accent-cobalt-strong: "#1c3fb0"
  on-accent: "#ffffff"
  selection-wash: "#e6ecfc"
  paper: "#faf9f7"
  sheet: "#ffffff"
  desk: "#f1efeb"
  ink: "#1c1b18"
  ink-muted: "#6b675e"
  rule-line: "#e4e1da"
  control-edge: "#8a8478"
  danger-red: "#b3261e"
  on-danger: "#ffffff"
  success-green: "#146c43"
  warning-wash: "#fbeecb"
  presence-violet: "#6d3fc0"
  presence-amber: "#9a4f00"
  on-presence: "#ffffff"
typography:
  display:
    fontFamily: "'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, 'Liberation Serif', 'DejaVu Serif', serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.25
  headline:
    fontFamily: "system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
  body:
    fontFamily: "system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  small:
    fontFamily: "system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  label:
    fontFamily: "system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.025em"
  mono:
    fontFamily: "ui-monospace, 'Cascadia Code', Consolas, Menlo, monospace"
rounded:
  control: "8px"
  panel: "12px"
spacing:
  control-height: "2.25rem"
  target-min: "24px"
  header-height: "52px"
  sidebar-width: "16rem"
  content-padding: "1.75rem"
components:
  button-primary:
    backgroundColor: "{colors.accent-cobalt}"
    textColor: "{colors.on-accent}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "6px 12px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "6px 12px"
  button-secondary-hover:
    backgroundColor: "{colors.desk}"
  button-danger:
    backgroundColor: "{colors.danger-red}"
    textColor: "{colors.on-danger}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "6px 12px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 8px"
    height: "32px"
  menu-panel:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "4px"
  menu-item-focused:
    backgroundColor: "{colors.desk}"
    rounded: "{rounded.control}"
    padding: "6px 8px"
  dialog:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "20px"
---

# Design System: homelab

Status: Written 2026-10-08 from the client's code. Task: task-68.

This file describes the visual system; it does not decide it. The decision is decision-17 (accepted
2026-10-06, `backlog/decisions/`), and the values live in
[packages/client/src/ui/tokens.css](packages/client/src/ui/tokens.css), mapped to Tailwind in
[app.css](packages/client/src/ui/app.css), with the shared class lists in
[styles.ts](packages/client/src/ui/styles.ts). Where this file disagrees with them, they win and this file
is fixed (owner, 2026-10-08). The frontmatter gives the light values; the dark values are in
`tokens.css` and in the sidecar `.impeccable/design.json`.

## Overview

**Creative North Star: "The Team Notebook"**

A notebook the whole team writes in every day: warm paper, dark ink, and one cobalt pen used only where
something can be done. It is a working surface, not a showcase. The documents are the content; the
interface around them is quiet, exact and out of the way, so a runbook read at 3 a.m. and a decision
drafted together at noon both feel at home.

Density is moderate, with a compact layout a member can choose. Titles are set in a book serif, everything
else in the system sans, so the page reads like a document and the controls read like tools. Depth is
mostly tonal: paper, a white sheet on it, a slightly darker desk for hover and sunken areas; shadows only
lift what floats.

**Key Characteristics:**
- Warm paper neutrals, ink text, one cobalt accent; red only for destruction.
- Serif titles over a system sans; system font stacks only, nothing to download.
- Restrained and precise components: thin borders, one filled button per view.
- Light, dark or the device's setting, chosen by each member; the accent is an administrator's setting.
- Every control visibly focusable; every target at least 24 by 24 px.

## Colors

A warm, low-chroma paper palette with a single saturated blue doing all the pointing.

### Primary
- **Cobalt Pen** (accent-cobalt): links, the primary button, the focus ring, the selected item. An
  administrator may change it, light and dark separately; a colour failing AA contrast is refused
  (FR-G-16).
- **Pressed Cobalt** (accent-cobalt-strong): hover and pressed states of cobalt elements; derived from the
  accent.
- **Cobalt Wash** (selection-wash): selected rows and text selection; derived from the accent.

### Neutral
- **Paper** (paper): the page background behind everything.
- **White Sheet** (sheet): raised surfaces: fields, menus, dialogs.
- **Desk** (desk): sunken areas and the hover of quiet controls.
- **Ink** (ink): text and icons.
- **Faded Ink** (ink-muted): secondary text, section labels, icons that are not actions.
- **Ruled Line** (rule-line): dividers and panel edges; too faint to be the only edge of a control.
- **Control Edge** (control-edge): the border of every field and outlined button (3.7:1, WCAG 1.4.11).

### Status
- **Danger Red** (danger-red): every destructive action, its trigger and its confirmation alike.
- **Success Green** (success-green), **Warning Wash** (warning-wash): confirmations and warnings.
- **Presence Violet / Amber** (presence-violet, presence-amber): other people's carets and name labels in
  a shared document (FR-C-04).

### Hues of Tags and Icons
Eight warm hues (owner, 2026-10-08): stone gray, brick red, clay orange, ochre yellow, sage green, a warm teal,
blue and plum. Each has a tint (`--hue-<name>-tint`: OKLCH 92.5% lightness, 31% in dark), a text colour on it
(`--hue-<name>-ink`: 40%, 87% in dark) and a swatch tone (`--hue-<name>-swatch`: 70%, the same in both themes);
every tint and text pair is at least 7:1, measured by `packages/client/src/ui/tokens.test.ts`. A tag is a
full-round chip in its tint with its text. The colour picker shows eight plain round swatches, the chosen one
ringed in ink with a gap. A new tag's hue comes from its name.

**The Edit On Purpose Rule.** Tags are shown, never changed, until the editor presses a small pencil (or "Add
tags" when there are none); only then do the remove buttons, the colour picker and the field appear, and "Done"
puts them away.

### Named Rules
**The One Pen Rule.** Cobalt marks only what can be acted on or what is selected. Nothing decorative is
ever cobalt.

**The Red Means Gone Rule.** Red is reserved for destruction, the button that starts it and the one that
confirms it. Errors that destroy nothing use text and an icon, not a red fill.

## Typography

**Display Font:** Iowan Old Style, Palatino, Georgia, then Liberation Serif and DejaVu Serif (system serif
stack)
**Body Font:** system-ui (system sans stack)
**Mono Font:** ui-monospace, Cascadia Code, Consolas, Menlo

**Character:** a book serif for the names of things, the system's own sans for the work. No font files are
bundled, licensed or cached offline.

### Hierarchy
- **Display** (600, 1.875rem, 1.25): page and document titles (`h1`); the app name in the header at 1.25rem.
- **Headline** (600, 1.125rem): section headings (`h2`).
- **Body** (400, 15px, 1.5): interface text. Document text is 16px at about 72 characters a line
  (decision-17).
- **Control** (600, 14px): button labels; field text is 14px at 400.
- **Small** (400, 13px): what sits beside the work, quieter than it: a document's byline and save state, its
  tools' row, breadcrumbs, menus' notes, field hints and errors.
- **Label** (600, 12px, tracked, uppercase): section labels in the sidebar.

### Named Rules
**The Serif Names Things Rule.** The serif is for titles only: pages, documents, collections. Controls,
labels and body never use it.

## Layout

A header 52 px tall across the top; under it a sidebar 16rem wide with a right rule, and the content with
1.75rem padding. Below 900 px the sidebar becomes a drawer: a menu button at the start of the top bar opens
it from the left (at most 19rem or 85% of the width), over a scrim, on the dialog shadow; it slides in over
180 ms, and simply appears when reduced motion is asked for. No horizontal scroll at 320 px. Long tree titles stay on one
line and scroll to their end while pointed at or focused, or wrap by the member's choice (FR-F-11).

Spacing follows Tailwind's 4 px steps. The compact layout (FR-F-10) scales spacing by 0.8 through
`--dens`, never below the 24 px target.

## Elevation & Depth

Tonal first: paper, white sheet, desk. Two shadows only, for what floats above the page.

### Shadow Vocabulary
- **Raise** (`0 2px 8px rgb(28 27 24 / 0.08)`): menus and popovers.
- **Dialog** (`0 12px 32px rgb(28 27 24 / 0.18)`): modal dialogs.

### Named Rules
**The Two Shadows Rule.** No third shadow, no glow, no coloured shadow. A surface that does not float has
none.

## Shapes

Gently rounded: 8 px on controls, 12 px on panels, menus and dialogs. Edges are 1 px borders: control-edge
on anything you type into or press, rule-line on panels and dividers. Icons are Lucide outlines, imported
by name; an icon-only button carries its label.

## Components

Restrained and precise: thin edges, flat fills, state shown by a change of tone and a visible ring.

### Buttons
- **Shape:** gently rounded (8 px), 14px semibold label, 6 px by 12 px padding.
- **Primary:** cobalt fill, white label. One per view.
- **Secondary and actions:** outlined in control-edge, ink label, desk on hover; actions may lead with an
  icon.
- **Danger:** red fill, the destructive action's trigger and its confirmation.
- **Focus:** a 2 px cobalt ring on every interactive element. Every control ships default, hover, focus,
  active, disabled, loading, error and selected states (decision-17); disabled is 60% opacity.

### Inputs / Fields
- **Style:** white sheet, 1 px control-edge border, 8 px radius, at least 32 px tall, 14px text.
- **Focus:** the 2 px cobalt ring.

### Navigation
- **Header:** paper, a rule underneath, the app name in the serif.
- **Sidebar:** uppercase 12px section labels in faded ink; a tree whose rows show their actions on hover
  or focus; the focused row on desk. A collection's row, and a document's for an editor, shows a grip at its
  start on hover or focus, the only place it is dragged from; where it would land, a 2 px cobalt line. A
  document dropped under another document or at the collection's top asks first, in a small dialog that
  names the destination, Cancel outlined and Move in cobalt; into another collection it adds, in semibold,
  that the people who may read it can change.

### Notices and Pages Outside the Shell
- **Archived or trashed document:** a notice above the title, 12 px radius, an icon at its start: archived on
  desk with a rule-line edge; trashed with a danger edge and a red trash icon. Restore or Unarchive outlined;
  Delete permanently red, its confirmation red too, inline in the notice.
- **A share link's page:** no top bar, no sidebar; a muted line with a globe ("Shared with you to read, without
  signing in"), the serif title, the content at about 72 characters, a muted footer; nothing to press.
- **A link that no longer works:** centred, a muted unlink icon (32 px), the serif title, one muted line.
- **Lists of links, archived and trashed documents:** a bordered list with rule-line dividers, never a scrolled
  table, so they fit at 320 px; each row's destructive action red, confirmed inline.

### Icons and Emoji
- **Icons:** a document's or a collection's icon is a Lucide outline at the row's 16 px, or 26 px beside a
  page title; in a hue it sits on that hue's tint, a 5 px rounded tile, in the hue's text colour; without a
  hue it is faded ink, like the defaults (a page, a folder for what holds documents). An emoji icon is its
  Twemoji drawing at the same size, with no tile and no hue, so it sits beside product icons at their size.
- **Icon picker:** whoever may change an icon presses it beside the title; a popover holds a search field, a
  grid of 36 px choices (the first 60 found, the chosen one on the selection fill), the eight swatches and
  "No colour" under it, and an outlined "Remove icon". With emoji on, two tabs, Icons and Emoji, on a
  segmented control like the theme's; the emoji tab ends with Twemoji's credit in small faded text.
- **Emoji in text:** every emoji in a title, a name or a tag is a Twemoji image, as Twemoji's own library
  and Mastodon draw them: 1 em square, 0.1 em before and 0.05 em after, 0.1 em below the baseline, its `alt`
  the character itself, so copying gives the emoji back and a screen reader names it; a drawing that does not
  load shows the character (FR-C-15).

### Export and Import
- **On a collection's page:** an outlined "Export" link (a download icon) for every reader and an outlined
  "Import an archive" button (an upload icon) for who may edit, side by side under the documents. What an
  import did follows as plain text, "Documents imported: N.", and the files skipped as a faded bulleted list,
  each its path and why. A refusal is an alert in text, never a red fill: what was wrong, and that nothing was
  imported.

### The Editor
- **The text:** a reading measure of 72 characters, line height 1.6, headings in the display face at 1.6rem,
  1.25rem and 1.05rem; code and code blocks on desk, quotes and callouts with a 3 px left edge (accent, or
  danger for warnings and cautions), tables with rule-line cells and desk headers, mentions on the selection
  fill. A link carries 0.15em of padding above and below, so alone on its line it is still a 24 px target.
- **The bar above it:** a line of faded text, whether it is saved (a success check), saving, offline, read-only,
  or that the member may no longer write (a danger triangle); then the faces of who else is here, three at most,
  and their names, an agent marked as one.
- **The floating bar:** over a selection, a white sheet with the raise shadow and 32 px icon buttons, the active
  ones on the selection fill: bold, italic, underline, strike-through, code, link, highlight, and More (colours,
  superscript, subscript, alignment, indent) as a menu.
- **"/" and "@":** a list under the caret, 14rem wide, its active option on desk, the text keeping the focus.
- **Others' cursors:** a 2 px line in the member's colour, their name above it in white on that colour.

### Menus and Dialogs
- **Menus:** white sheet, rule-line edge, 12 px radius, 4 px inset, raise shadow; items 8 px radius,
  desk when focused.
- **Dialogs:** white sheet, 12 px radius, 20 px padding, dialog shadow, a sans 1.125rem title, at most 28rem (36rem for the permission
  lists).

## Do's and Don'ts

### Do:
- **Do** take every colour, font, radius and shadow from `tokens.css`; never a literal value in a view.
- **Do** keep one primary action per view; everything else is outlined.
- **Do** give every interactive element the 2 px cobalt focus ring and a target of at least 24 by 24 px.
- **Do** check every text fits in both English and Italian.
- **Do** keep document text at 16px and about 72 characters a line.

### Don't:
- **Don't** fill a secondary action; outlined, never filled.
- **Don't** use red for anything but destruction.
- **Don't** add a third shadow level, gradients or glows.
- **Don't** use emoji anywhere in the interface.
- **Don't** use the serif outside titles, or bundle a font file.
