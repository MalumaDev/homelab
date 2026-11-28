import { describe, expect, test } from 'vitest'
import { ApiError, createApi, StaleRelease } from './api.ts'

const answer = (status: number, body: unknown, release = '1.0.0') =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'x-release': release },
  })

const recording = (responses: readonly Response[]) => {
  const calls: string[] = []
  const queue = [...responses]
  const fetcher = async (path: string): Promise<Response> => {
    calls.push(path)
    const next = queue.shift()
    if (next === undefined) throw new Error('no answer left')
    return Promise.resolve(next)
  }
  return { calls, fetcher }
}

describe('the api module', () => {
  test('an answer of the same release is returned as it is', async () => {
    const { calls, fetcher } = recording([answer(200, { id: 'm1' })])
    const api = createApi({ release: '1.0.0', fetcher })
    expect(await api.me()).toEqual({ id: 'm1' })
    expect(calls).toEqual(['/api/me'])
  })

  test('callers reach the server only through typed endpoints, never a free-typed request', () => {
    const api = createApi({ release: '1.0.0', fetcher: recording([]).fetcher })
    expect(Object.keys(api).toSorted()).toEqual([
      'addCredential',
      'adminCollections',
      'adminMembers',
      'answerInvitation',
      'appearance',
      'approveHost',
      'approveSharing',
      'archiveCollection',
      'askAccess',
      'askSharing',
      'audit',
      'auditExportAddress',
      'bind',
      'binding',
      'bindings',
      'capabilities',
      'changeAccount',
      'changeBinding',
      'changePassword',
      'checkBinding',
      'checkCollection',
      'children',
      'collab',
      'collectionDescription',
      'collectionInvitations',
      'collections',
      'colourTag',
      'createChild',
      'createCollection',
      'createDocument',
      'createTemplate',
      'credentials',
      'declineSharing',
      'deleteComment',
      'deleteCredential',
      'deleteDocument',
      'deleteTemplate',
      'deleteThread',
      'directory',
      'disableAccount',
      'document',
      'documentExportAddress',
      'documentShare',
      'documents',
      'emergencyShares',
      'endEmergency',
      'exportAddress',
      'follow',
      'giveCollection',
      'home',
      'importArchive',
      'invitations',
      'invite',
      'leave',
      'linkedFrom',
      'lock',
      'makeAccount',
      'makeToken',
      'me',
      'notifications',
      'orderCollections',
      'overlaps',
      'passwordSignIn',
      'permissions',
      'person',
      'personalCollections',
      'pin',
      'pinned',
      'placeDocument',
      'publicShare',
      'react',
      'readAllNotifications',
      'readNotification',
      'removeHost',
      'removeLogo',
      'renameCollection',
      'renameCredential',
      'renameDocument',
      'reply',
      'resolveOverlap',
      'resolveThread',
      'restoreVersion',
      'revokeEmergencyShare',
      'revokeShare',
      'revokeToken',
      'roles',
      'scanHost',
      'search',
      'setAccents',
      'setCollectionDescription',
      'setCollectionIcon',
      'setCover',
      'setDensity',
      'setDocumentIcon',
      'setLanguage',
      'setPermissions',
      'setRoles',
      'setSettings',
      'setStatus',
      'setSystemName',
      'setTags',
      'setTheme',
      'setTitles',
      'setUp',
      'settings',
      'setupNeeded',
      'share',
      'shareCredential',
      'shares',
      'sharingRequest',
      'sharingRequests',
      'signInWays',
      'signOut',
      'sshHosts',
      'startEmergency',
      'startThread',
      'statusList',
      'subscription',
      'tags',
      'templates',
      'temporaryPassword',
      'threads',
      'tokens',
      'unbind',
      'unlock',
      'uploadAttachment',
      'uploadLogo',
      'version',
      'versions',
      'withdrawInvitation',
    ])
  })

  test('an identifier in a path is encoded', async () => {
    const { calls, fetcher } = recording([answer(200, {})])
    await createApi({ release: '1.0.0', fetcher }).document('a/b?c')
    expect(calls).toEqual(['/api/documents/a%2Fb%3Fc'])
  })

  test('an error answer becomes an ApiError with its code, violations and request ID', async () => {
    const body = {
      status: 400,
      code: 'bad_request',
      violations: [{ path: 'body/title', code: 'too_small' }],
      requestId: 'r-1',
    }
    const { fetcher } = recording([answer(400, body)])
    const api = createApi({ release: '1.0.0', fetcher })
    const failure = await api
      .createCollection({ name: '', kind: 'personal' })
      .catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ status: 400, code: 'bad_request', requestId: 'r-1' })
  })

  test('AC-NFR-044-1 a newer server asks to reload, and no request is sent after that answer', async () => {
    const { calls, fetcher } = recording([answer(200, {}, '1.1.0')])
    const stale: string[] = []
    const api = createApi({
      release: '1.0.0',
      fetcher,
      onStale: (served) => {
        stale.push(served)
      },
    })
    await expect(api.me()).rejects.toBeInstanceOf(StaleRelease)
    expect(stale).toEqual(['1.1.0'])
    await expect(api.collections()).rejects.toBeInstanceOf(StaleRelease)
    expect(calls).toEqual(['/api/me'])
  })
})
