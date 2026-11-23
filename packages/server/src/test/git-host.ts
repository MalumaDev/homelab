// A git host over HTTPS for the tests of bindings (FR-G-01 to FR-G-04): git's own `git http-backend` behind a Node
// server, with a certificate made for the test and trusted by the test's git only (`GIT_SSL_CAINFO`); a request
// is let in with one token, as `Authorization: Basic`, and refused otherwise. Repositories are bare, made empty or
// from files, and read back with git.
import { execFile, execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:https'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { onTestFinished } from 'vitest'

const git = async (args: readonly string[], cwd?: string): Promise<string> =>
  new Promise((resolve, reject) => {
    execFile(
      'git',
      args,
      { cwd, env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } },
      (error, stdout, stderr) => {
        if (error === null) resolve(stdout.trim())
        else reject(new Error(`${args.join(' ')}: ${stderr}`))
      },
    )
  })

// One certificate for every test of a run, for `127.0.0.1`.
let certificate: { key: string; cert: string; file: string } | undefined
const certified = () => {
  if (certificate !== undefined) return certificate
  const dir = mkdtempSync(join(tmpdir(), 'homelab-cert-'))
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=127.0.0.1',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
      '-keyout',
      join(dir, 'key.pem'),
      '-out',
      join(dir, 'cert.pem'),
    ],
    { stdio: 'ignore' },
  )
  certificate = {
    key: readFileSync(join(dir, 'key.pem'), 'utf8'),
    cert: readFileSync(join(dir, 'cert.pem'), 'utf8'),
    file: join(dir, 'cert.pem'),
  }
  process.env['GIT_SSL_CAINFO'] = certificate.file
  return certificate
}

export const gitHost = async (token: string) => {
  const { key, cert } = certified()
  const root = mkdtempSync(join(tmpdir(), 'homelab-host-'))
  const calls: string[] = []
  const state = { refusing: false }
  const server = createServer({ key, cert }, (request, response) => {
    const url = new URL(request.url ?? '/', 'https://127.0.0.1')
    const given = request.headers.authorization ?? ''
    const user = given.startsWith('Basic ')
      ? Buffer.from(given.slice(6), 'base64').toString().split(':')[0]
      : ''
    calls.push(`${request.method ?? ''} ${url.pathname}${url.search} ${user ?? ''}`)
    const expected = `Basic ${Buffer.from(`git:${token}`).toString('base64')}`
    const anyUser =
      given.startsWith('Basic ') &&
      Buffer.from(given.slice(6), 'base64').toString().endsWith(`:${token}`)
    if (!anyUser && given !== expected) {
      response.writeHead(401, { 'www-authenticate': 'Basic realm="test"' }).end()
      return
    }
    // A host refusing every push, as one does whose token can no longer write.
    if (state.refusing && `${url.pathname}${url.search}`.includes('git-receive-pack')) {
      response.writeHead(403).end()
      return
    }
    const cgi = spawn('git', ['http-backend'], {
      env: {
        ...process.env,
        GIT_PROJECT_ROOT: root,
        GIT_HTTP_EXPORT_ALL: '1',
        PATH_INFO: url.pathname,
        QUERY_STRING: url.search.slice(1),
        REQUEST_METHOD: request.method ?? 'GET',
        CONTENT_TYPE: request.headers['content-type'] ?? '',
        REMOTE_USER: 'git',
        REMOTE_ADDR: '127.0.0.1',
      },
    })
    request.pipe(cgi.stdin)
    let head = Buffer.alloc(0)
    let started = false
    cgi.stdout.on('data', (chunk: Buffer) => {
      if (started) {
        response.write(chunk)
        return
      }
      head = Buffer.concat([head, chunk])
      const end = head.indexOf('\r\n\r\n')
      if (end === -1) return
      started = true
      let status = 200
      const headers: Record<string, string> = {}
      for (const line of head.subarray(0, end).toString().split('\r\n')) {
        const at = line.indexOf(':')
        const name = line.slice(0, at).trim()
        const value = line.slice(at + 1).trim()
        if (name.toLowerCase() === 'status') status = Number(value.split(' ')[0])
        else headers[name] = value
      }
      response.writeHead(status, headers)
      response.write(head.subarray(end + 4))
    })
    cgi.stdout.on('end', () => {
      response.end()
    })
  })
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve)
  })
  onTestFinished(
    async () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve()
        })
      }),
  )
  const listening = server.address()
  const port = typeof listening === 'object' && listening !== null ? listening.port : 0
  const bare = (name: string) => join(root, `${name}.git`)
  return {
    calls,
    refuse: (on: boolean) => {
      state.refusing = on
    },
    address: (name: string) => `https://127.0.0.1:${String(port)}/${name}.git`,
    // An empty repository, or one whose branch `main` holds these files.
    repository: async (name: string, files: Readonly<Record<string, string>> = {}) => {
      await git(['init', '--quiet', '--bare', '--initial-branch=main', bare(name)])
      await git(['config', 'http.receivepack', 'true'], bare(name))
      if (Object.keys(files).length === 0) return
      const work = mkdtempSync(join(tmpdir(), 'homelab-work-'))
      await git(['init', '--quiet', '--initial-branch=main', work])
      for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(work, path)), { recursive: true })
        writeFileSync(join(work, path), text)
      }
      await git(['add', '--all'], work)
      await git(
        [
          '-c',
          'user.name=Someone',
          '-c',
          'user.email=someone@example.test',
          'commit',
          '--quiet',
          '--message',
          'Start',
        ],
        work,
      )
      await git(['push', '--quiet', bare(name), 'main'], work)
    },
    // A file on the branch, or nothing.
    file: async (name: string, path: string, branch = 'main') =>
      git(['--git-dir', bare(name), 'show', `${branch}:${path}`]).catch(() => undefined),
    log: async (name: string, branch = 'main') =>
      git(['--git-dir', bare(name), 'log', '--format=%an|%s', branch]),
    // A commit made on the branch by someone outside the system.
    commit: async (name: string, files: Readonly<Record<string, string>>, branch = 'main') => {
      const work = mkdtempSync(join(tmpdir(), 'homelab-work-'))
      await git(['clone', '--quiet', '--branch', branch, bare(name), work])
      for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(work, path)), { recursive: true })
        writeFileSync(join(work, path), text)
      }
      await git(['add', '--all'], work)
      await git(
        [
          '-c',
          'user.name=Someone',
          '-c',
          'user.email=someone@example.test',
          'commit',
          '--quiet',
          '--message',
          'Outside',
        ],
        work,
      )
      await git(['push', '--quiet', 'origin', branch], work)
    },
  }
}
