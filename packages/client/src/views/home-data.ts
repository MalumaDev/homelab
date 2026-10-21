// Values the home needs that are not words of the interface (frontend.md: the translation lint checks every word
// of the views): which greeting the device's time calls for (FR-E-14), as the prototype has it.

export interface Greeting {
  readonly part: 'monday' | 'friday' | 'morning' | 'afternoon' | 'evening' | 'night'
  // Which of the part's three wordings; Monday morning and Friday afternoon have one.
  readonly variant: 0 | 1 | 2
}

// The part of the day on the device; Monday morning and Friday afternoon their own; otherwise one of three
// wordings, changing from day to day.
export const greetingAt = (at: Date): Greeting => {
  const hour = at.getHours()
  const part =
    hour >= 5 && hour < 12
      ? 'morning'
      : hour >= 12 && hour < 18
        ? 'afternoon'
        : hour >= 18 && hour < 23
          ? 'evening'
          : 'night'
  if (at.getDay() === 1 && part === 'morning') return { part: 'monday', variant: 0 }
  if (at.getDay() === 5 && part === 'afternoon') return { part: 'friday', variant: 0 }
  const dayOfYear = Math.floor(
    (at.getTime() - new Date(at.getFullYear(), 0, 0).getTime()) / 86_400_000,
  )
  const variant = dayOfYear % 3
  return { part, variant: variant === 0 ? 0 : variant === 1 ? 1 : 2 }
}

// Whether a document is pinned, as the client caches it (FR-E-12).
export const pinKey = (documentId: string) => ['pin', documentId]

// The day under the greeting, as the member's language writes it, its first letter a capital.
export const longDay = (at: Date, locale: string): string =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' })
    .format(at)
    .replace(/^./, (first) => first.toLocaleUpperCase(locale))
