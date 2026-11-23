// Git credentials encrypted at rest (FR-G-04; decision-28 point 7): AES-256-GCM with a key in the data directory,
// made at the first start, a random nonce per value, the row's identifier as additional data so that a value
// moved to another row does not open. A value is opened only in the call that uses it.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export const credentialsKey = async (dataDir: string): Promise<Buffer> => {
  const path = join(dataDir, 'credentials.key')
  // `wx`: a key already there is never replaced, it would lose every credential.
  if (!existsSync(path)) await writeFile(path, randomBytes(32), { flag: 'wx', mode: 0o600 })
  const key = await readFile(path)
  if (key.length !== 32) throw new Error(`${path} is not a 32-byte key`)
  return key
}

// Nonce, tag and ciphertext, in base64.
export const seal = (key: Buffer, row: string, value: string): string => {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, nonce).setAAD(Buffer.from(row))
  const text = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return Buffer.concat([nonce, cipher.getAuthTag(), text]).toString('base64')
}

export const open = (key: Buffer, row: string, sealed: string): string => {
  const bytes = Buffer.from(sealed, 'base64')
  const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12))
    .setAAD(Buffer.from(row))
    .setAuthTag(bytes.subarray(12, 28))
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8')
}
