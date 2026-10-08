// The workspace's settings, read by every member and changed by administrators (FR-B-20: emoji icons).
import { z } from 'zod'

export const settings = z.object({ emoji: z.boolean() })

// As members read them, with the deployment's import size, so the browser refuses a larger archive before
// sending it (NFR-017).
export const settingsView = settings.extend({ importLimit: z.number().int() })

export type Settings = z.infer<typeof settings>
export type SettingsView = z.infer<typeof settingsView>
