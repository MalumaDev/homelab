// A file's type from its first bytes, never from its name or what the browser declared (decision-22 point 2):
// the six images shown in a document, by the WHATWG MIME Sniffing standard's signatures (§6.1), AVIF by its
// `ftyp` brand, SVG by its root element; anything else a file to download.

export interface Found {
  readonly kind: 'image' | 'file'
  readonly type: string
}

const starts = (bytes: Uint8Array, signature: readonly number[], at = 0): boolean =>
  signature.every((byte, index) => bytes[at + index] === byte)

const ascii = (text: string): readonly number[] => Array.from(text, (char) => char.charCodeAt(0))

// An SVG document: after an optional byte order mark, XML declaration, comments and doctype, its root is
// `<svg` in the SVG namespace.
const isSvg = (bytes: Uint8Array): boolean => {
  const head = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes.subarray(0, 1024))
    .replace(/^﻿/, '')
  const root =
    /^\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--[\s\S]*?-->\s*|<!DOCTYPE[^>]*>\s*)*<svg[\s>]/i.exec(head)
  return root !== null && head.includes('http://www.w3.org/2000/svg')
}

export const typeOf = (bytes: Uint8Array): Found => {
  if (starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { kind: 'image', type: 'image/png' }
  if (starts(bytes, [0xff, 0xd8, 0xff])) return { kind: 'image', type: 'image/jpeg' }
  if (starts(bytes, ascii('GIF87a')) || starts(bytes, ascii('GIF89a')))
    return { kind: 'image', type: 'image/gif' }
  if (starts(bytes, ascii('RIFF')) && starts(bytes, ascii('WEBPVP'), 8))
    return { kind: 'image', type: 'image/webp' }
  if (
    starts(bytes, ascii('ftyp'), 4) &&
    (starts(bytes, ascii('avif'), 8) || starts(bytes, ascii('avis'), 8))
  )
    return { kind: 'image', type: 'image/avif' }
  if (isSvg(bytes)) return { kind: 'image', type: 'image/svg+xml' }
  return { kind: 'file', type: 'application/octet-stream' }
}

// A cover is a raster image: an SVG is shown only in `<img>` within the text (decision-22 point 2).
export const isRaster = (type: string): boolean =>
  type.startsWith('image/') && type !== 'image/svg+xml'
