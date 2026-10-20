import { expect, test } from 'vitest'
import { greetingAt, longDay } from './home-data.ts'

// The greeting after the device's time (FR-E-14, AC-E-14-1): 2026-10-20 is a Tuesday.
test('AC-E-14-1 the part of the day, Monday morning and Friday afternoon their own, a wording per day', () => {
  expect(greetingAt(new Date(2026, 9, 20, 8, 10))).toMatchObject({ part: 'morning' })
  expect(greetingAt(new Date(2026, 9, 20, 19, 45))).toMatchObject({ part: 'evening' })
  expect(greetingAt(new Date(2026, 9, 20, 13, 0))).toMatchObject({ part: 'afternoon' })
  expect(greetingAt(new Date(2026, 9, 20, 23, 30))).toMatchObject({ part: 'night' })
  expect(greetingAt(new Date(2026, 9, 19, 9, 0))).toEqual({ part: 'monday', variant: 0 })
  expect(greetingAt(new Date(2026, 9, 23, 15, 0))).toEqual({ part: 'friday', variant: 0 })
  const today = greetingAt(new Date(2026, 9, 20, 8, 10))
  const tomorrow = greetingAt(new Date(2026, 9, 21, 8, 10))
  expect(today).not.toEqual(tomorrow)
})

test('the day under the greeting, in the member’s language', () => {
  expect(longDay(new Date(2026, 9, 20), 'en')).toBe('Tuesday, October 20')
  expect(longDay(new Date(2026, 9, 20), 'it')).toBe('Martedì 20 ottobre')
})
