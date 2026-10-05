// Every setting comes from the environment and is checked at start (NFR-040, decision-8 point 3).
import { z } from 'zod'

type Env = Readonly<Record<string, string | undefined>>
type ReadFile = (path: string) => string

export class ConfigError extends Error {
  readonly problems: readonly string[]

  constructor(problems: readonly string[]) {
    super(`The configuration is not valid:\n${problems.join('\n')}`)
    this.problems = problems
  }
}

const required = z.string().trim().min(1)
const url = z.url({ protocol: /^https?$/ }).transform((value) => new URL(value))

const schema = z.object({
  HOMELAB_PUBLIC_URL: url,
  HOMELAB_DATA_DIR: required,
  HOMELAB_HOST: required.default('0.0.0.0'),
  HOMELAB_PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  HOMELAB_LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug']).default('info'),
  HOMELAB_OIDC_ISSUER: url,
  HOMELAB_OIDC_CLIENT_ID: required,
  HOMELAB_OIDC_CLIENT_SECRET: required,
  HOMELAB_OIDC_GROUPS_CLAIM: required.default('groups'),
  HOMELAB_OIDC_ADMIN_GROUP: required,
})

const secrets = ['HOMELAB_OIDC_CLIENT_SECRET'] as const

// A secret may come from a file named by `<NAME>_FILE`, as container secrets do.
const withSecretFiles = (env: Env, readFile: ReadFile): Env => {
  const resolved: Record<string, string | undefined> = { ...env }
  for (const name of secrets) {
    const file = env[`${name}_FILE`]
    if (env[name] === undefined && file !== undefined) resolved[name] = readFile(file).trim()
  }
  return resolved
}

export const loadConfig = (env: Env, readFile: ReadFile) => {
  const parsed = schema.safeParse(withSecretFiles(env, readFile))
  if (!parsed.success) {
    // Names only: a value may be a secret.
    throw new ConfigError(
      parsed.error.issues.map((issue) => `${issue.path.join('.')}: missing or not valid`),
    )
  }
  const settings = parsed.data
  return {
    publicUrl: settings.HOMELAB_PUBLIC_URL,
    dataDir: settings.HOMELAB_DATA_DIR,
    host: settings.HOMELAB_HOST,
    port: settings.HOMELAB_PORT,
    logLevel: settings.HOMELAB_LOG_LEVEL,
    oidc: {
      issuer: settings.HOMELAB_OIDC_ISSUER,
      clientId: settings.HOMELAB_OIDC_CLIENT_ID,
      clientSecret: settings.HOMELAB_OIDC_CLIENT_SECRET,
      groupsClaim: settings.HOMELAB_OIDC_GROUPS_CLAIM,
      adminGroup: settings.HOMELAB_OIDC_ADMIN_GROUP,
    },
  } as const
}

export type Config = ReturnType<typeof loadConfig>
