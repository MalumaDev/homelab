// Every setting comes from the environment and is checked at start (NFR-040, decision-8 point 3).
import { fileURLToPath } from 'node:url'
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
// Plain HTTP only for a provider on this machine, as in development and tests; never in production
// (owner, 2026-10-06), checked below.
const issuerUrl = url.refine(
  (value) =>
    value.protocol === 'https:' || ['127.0.0.1', 'localhost', '[::1]'].includes(value.hostname),
  { message: 'must use https unless the provider runs on this machine' },
)
const list = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item !== ''),
  )

const schema = z
  .object({
    HOMELAB_PUBLIC_URL: url,
    HOMELAB_DATA_DIR: required,
    // The browser client's build; by default the one built in this repository.
    HOMELAB_CLIENT_DIR: required.default(
      fileURLToPath(new URL('../../../client/dist', import.meta.url)),
    ),
    HOMELAB_HOST: required.default('0.0.0.0'),
    HOMELAB_PORT: z.coerce.number().int().min(1).max(65535).default(8080),
    HOMELAB_LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug']).default('info'),
    // Forwarded headers are believed only from these addresses (decision-8 point 2).
    HOMELAB_TRUSTED_PROXIES: list,
    HOMELAB_SESSION_HOURS: z.coerce
      .number()
      .positive()
      .max(24 * 30)
      .default(8),
    // Sign-in attempts per address and minute (NFR-012, decision-5 point 5).
    HOMELAB_SIGN_IN_LIMIT: z.coerce.number().int().positive().default(20),
    // Opens of share links per address and minute (NFR-012).
    HOMELAB_SHARE_LIMIT: z.coerce.number().int().positive().default(60),
    // How long an administrator's emergency access to a personal collection lasts, in minutes (FR-A-20).
    HOMELAB_EMERGENCY_MINUTES: z.coerce
      .number()
      .int()
      .positive()
      .max(24 * 60)
      .default(60),
    // The largest archive a member may import, in bytes (NFR-017, decision-19 point 7): 500 MB.
    HOMELAB_IMPORT_LIMIT: z.coerce.number().int().positive().default(500_000_000),
    // Real-time tickets per address and minute: one each time a member opens a document (NFR-012).
    HOMELAB_COLLAB_RATE: z.coerce.number().int().positive().default(120),
    // The largest attachment, in bytes (FR-C-10): 10 MB.
    HOMELAB_ATTACHMENT_LIMIT: z.coerce.number().int().positive().default(10_000_000),
    // The address git collections' commits carry as their committer, the system (decision-25 point 4).
    HOMELAB_GIT_COMMITTER_EMAIL: z.email().optional(),
    // Uploads per address and minute (NFR-012).
    HOMELAB_UPLOAD_RATE: z.coerce.number().int().positive().default(60),
    // A version recorded at most this often while a document is edited (FR-D-02).
    HOMELAB_VERSION_MINUTES: z.coerce.number().positive().default(5),
    // How long after a change real-time editing stores the document, in milliseconds (decision-21 point 5).
    HOMELAB_COLLAB_DEBOUNCE_MS: z.coerce.number().int().positive().default(2000),
    // How long audit entries are kept, in days, at least 30; empty or unset, forever (FR-D-10).
    HOMELAB_AUDIT_RETENTION_DAYS: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().min(30).optional(),
    ),
    // Imports per address and minute (NFR-012).
    HOMELAB_IMPORT_RATE: z.coerce.number().int().positive().default(10),
    HOMELAB_OIDC_ISSUER: issuerUrl,
    HOMELAB_OIDC_CLIENT_ID: required,
    HOMELAB_OIDC_CLIENT_SECRET: required,
    HOMELAB_OIDC_GROUPS_CLAIM: required.default('groups'),
    HOMELAB_OIDC_ADMIN_GROUP: required,
    HOMELAB_OIDC_SCOPES: required.default('openid profile email groups'),
    NODE_ENV: z.string().optional(),
  })
  .refine(
    (settings) =>
      settings.NODE_ENV !== 'production' || settings.HOMELAB_OIDC_ISSUER.protocol === 'https:',
    { path: ['HOMELAB_OIDC_ISSUER'], message: 'must use https in production' },
  )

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
    clientDir: settings.HOMELAB_CLIENT_DIR,
    host: settings.HOMELAB_HOST,
    port: settings.HOMELAB_PORT,
    logLevel: settings.HOMELAB_LOG_LEVEL,
    trustedProxies: Object.freeze(settings.HOMELAB_TRUSTED_PROXIES),
    sessionHours: settings.HOMELAB_SESSION_HOURS,
    signInLimit: settings.HOMELAB_SIGN_IN_LIMIT,
    shareLimit: settings.HOMELAB_SHARE_LIMIT,
    emergencyMinutes: settings.HOMELAB_EMERGENCY_MINUTES,
    importLimit: settings.HOMELAB_IMPORT_LIMIT,
    importRate: settings.HOMELAB_IMPORT_RATE,
    collabRate: settings.HOMELAB_COLLAB_RATE,
    versionMinutes: settings.HOMELAB_VERSION_MINUTES,
    attachmentLimit: settings.HOMELAB_ATTACHMENT_LIMIT,
    gitCommitter: {
      name: 'homelab',
      email:
        settings.HOMELAB_GIT_COMMITTER_EMAIL ??
        `noreply@${new URL(settings.HOMELAB_PUBLIC_URL).hostname}`,
    },
    uploadRate: settings.HOMELAB_UPLOAD_RATE,
    collabDebounce: settings.HOMELAB_COLLAB_DEBOUNCE_MS,
    auditRetentionDays: settings.HOMELAB_AUDIT_RETENTION_DAYS,
    oidc: {
      issuer: settings.HOMELAB_OIDC_ISSUER,
      clientId: settings.HOMELAB_OIDC_CLIENT_ID,
      clientSecret: settings.HOMELAB_OIDC_CLIENT_SECRET,
      groupsClaim: settings.HOMELAB_OIDC_GROUPS_CLAIM,
      adminGroup: settings.HOMELAB_OIDC_ADMIN_GROUP,
      scopes: settings.HOMELAB_OIDC_SCOPES,
    },
  } as const
}

export type Config = ReturnType<typeof loadConfig>
