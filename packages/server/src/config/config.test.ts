import { describe, expect, test } from 'vitest'
import { ConfigError, loadConfig } from './config.ts'

const complete = {
  HOMELAB_PUBLIC_URL: 'https://kb.example.test',
  HOMELAB_DATA_DIR: '/data',
  HOMELAB_OIDC_ISSUER: 'https://id.example.test',
  HOMELAB_OIDC_CLIENT_ID: 'homelab',
  HOMELAB_OIDC_CLIENT_SECRET: 'synthetic-secret',
  HOMELAB_OIDC_ADMIN_GROUP: 'kb-admins',
}

const noFiles = (): string => {
  throw new Error('no file expected')
}

const problemsOf = (
  env: Readonly<Record<string, string>>,
  readFile = noFiles,
): readonly string[] => {
  try {
    loadConfig(env, readFile)
  } catch (error: unknown) {
    if (error instanceof ConfigError) return error.problems
    throw error
  }
  return []
}

describe('configuration', () => {
  test('a complete environment gives a typed configuration with defaults', () => {
    const config = loadConfig(complete, noFiles)
    expect(config.oidc?.groupsClaim).toBe('groups')
    expect(config.port).toBe(8080)
    expect(config.publicUrl.href).toBe('https://kb.example.test/')
  })

  test('an incomplete OIDC setting refuses to start, naming every missing value', () => {
    const { HOMELAB_OIDC_ISSUER: _issuer, HOMELAB_OIDC_CLIENT_SECRET: _secret, ...rest } = complete
    const problems = problemsOf(rest)
    expect(problems.join('\n')).toMatch(/HOMELAB_OIDC_ISSUER/)
    expect(problems.join('\n')).toMatch(/HOMELAB_OIDC_CLIENT_SECRET/)
  })

  test('AC-A-02-2 each way of signing in switched on by configuration, at least one; one administrator group for both', () => {
    const {
      HOMELAB_OIDC_ISSUER: _issuer,
      HOMELAB_OIDC_CLIENT_ID: _client,
      HOMELAB_OIDC_CLIENT_SECRET: _secret,
      HOMELAB_OIDC_ADMIN_GROUP: _group,
      ...neither
    } = complete
    expect(problemsOf({ ...neither, HOMELAB_ADMIN_GROUP: 'kb-admins' }).join()).toMatch(
      /HOMELAB_LOCAL_ACCOUNTS/,
    )
    const local = loadConfig(
      { ...neither, HOMELAB_ADMIN_GROUP: 'kb-admins', HOMELAB_LOCAL_ACCOUNTS: 'true' },
      noFiles,
    )
    expect([local.oidc, local.localAccounts, local.adminGroup]).toEqual([
      undefined,
      true,
      'kb-admins',
    ])
    const both = loadConfig({ ...complete, HOMELAB_LOCAL_ACCOUNTS: 'true' }, noFiles)
    expect([both.oidc?.clientId, both.localAccounts, both.adminGroup]).toEqual([
      'homelab',
      true,
      'kb-admins',
    ])
    expect(loadConfig(complete, noFiles).localAccounts).toBe(false)
    expect(problemsOf({ ...neither, HOMELAB_LOCAL_ACCOUNTS: 'true' }).join()).toMatch(
      /HOMELAB_ADMIN_GROUP/,
    )
  })

  test('an invalid value is refused with its name, never its content', () => {
    const problems = problemsOf({ ...complete, HOMELAB_PUBLIC_URL: 'not a url', HOMELAB_PORT: 'x' })
    expect(problems.join('\n')).toMatch(/HOMELAB_PUBLIC_URL/)
    expect(problems.join('\n')).toMatch(/HOMELAB_PORT/)
    expect(problems.join('\n')).not.toMatch(/synthetic-secret/)
  })

  test('a provider over plain HTTP is accepted on this machine, never elsewhere, never in production', () => {
    const local = { ...complete, HOMELAB_OIDC_ISSUER: 'http://127.0.0.1:9000' }
    expect(problemsOf(local)).toEqual([])
    expect(
      problemsOf({ ...complete, HOMELAB_OIDC_ISSUER: 'http://id.example.test' }).join(),
    ).toMatch(/HOMELAB_OIDC_ISSUER/)
    expect(problemsOf({ ...local, NODE_ENV: 'production' }).join()).toMatch(/HOMELAB_OIDC_ISSUER/)
  })

  test('a secret is read from its _FILE variant', () => {
    const { HOMELAB_OIDC_CLIENT_SECRET: _secret, ...rest } = complete
    const config = loadConfig(
      { ...rest, HOMELAB_OIDC_CLIENT_SECRET_FILE: '/run/secrets/oidc' },
      (path) => (path === '/run/secrets/oidc' ? 'from-file\n' : noFiles()),
    )
    expect(config.oidc?.clientSecret).toBe('from-file')
  })

  test('AC-D-10-2 the audit kept forever unless a retention of at least 30 days is set', () => {
    expect(loadConfig(complete, noFiles).auditRetentionDays).toBeUndefined()
    expect(
      loadConfig({ ...complete, HOMELAB_AUDIT_RETENTION_DAYS: '' }, noFiles).auditRetentionDays,
    ).toBeUndefined()
    expect(
      loadConfig({ ...complete, HOMELAB_AUDIT_RETENTION_DAYS: '30' }, noFiles).auditRetentionDays,
    ).toBe(30)
    expect(problemsOf({ ...complete, HOMELAB_AUDIT_RETENTION_DAYS: '29' })).toEqual([
      'HOMELAB_AUDIT_RETENTION_DAYS: missing or not valid',
    ])
  })
})
