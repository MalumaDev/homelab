import { readFileSync } from 'node:fs'
import { listen } from '@homelab/server'

export const load = (): string => {
  listen()
  return readFileSync('x', 'utf8')
}
