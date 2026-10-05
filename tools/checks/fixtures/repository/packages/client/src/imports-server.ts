import { start } from '@homelab/server'
import { listen } from '../../server/src/listen.ts'

export const run = (): void => {
  start()
  listen()
}
