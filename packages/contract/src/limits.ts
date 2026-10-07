// Limits the client needs at run time, kept apart from the schemas so that the client does not load
// Zod for them.

// A document's title, in characters (FR-B-18).
export const documentTitleLimit = 100
