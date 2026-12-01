// The measured targets' tests (NFR-001 to NFR-004): a short run on every `make verify`, the clients in the server's
// process. The release's measure is `make measure`: the image with set resources, the load from outside
// (`packages/server/measure/load.ts`).

// How long each measures, in seconds.
export const seconds = Number(process.env['NFR_SECONDS'] ?? '10')
// Times the reference load (CON-008): 5 for NFR-004.
export const scale = Number(process.env['NFR_SCALE'] ?? '1')

// A test's name: its criterion's at the reference load; AC-NFR-004-1's at more (NFR-004 runs the others again).
export const measured = (criterion: string, words: string): string =>
  scale === 1
    ? `${criterion} ${words}`
    : `AC-NFR-004-1 at ${String(scale)} times the load, ${criterion} ${words}`

// A fixed sequence of numbers, so that every run writes the same documents and asks the same things.
export const sequence = (seed: number) => {
  let state = seed
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2 ** 31
    return state / 2 ** 31
  }
}

export const percentile = (values: readonly number[], share: number): number => {
  const sorted = values.toSorted((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0
}
