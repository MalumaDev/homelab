// Ordering a list by moving some of its items before or after another, shared by the server, which applies
// it to the order a member has now, and the client (FR-B-22). Kept apart from the schemas, so that the
// client does not load Zod for it.

export type Position = 'before' | 'after'

// The ids with the moved ones put before or after the target, the others keeping their order.
export const reordered = (
  ids: readonly string[],
  moved: readonly string[],
  target: string,
  position: Position,
): string[] => {
  if (moved.includes(target)) return [...ids]
  const rest = ids.filter((id) => !moved.includes(id))
  const at = rest.indexOf(target) + (position === 'after' ? 1 : 0)
  return [...rest.slice(0, at), ...moved, ...rest.slice(at)]
}
