// The one way the client talks to the server (frontend.md §3): the error shape, the request ID, and
// the release guard (NFR-044). Responses are typed by the contract and not validated again here: the
// server already checks every one before it leaves (decision-15 point 4).
import type {
  Collection,
  CollectionOrder,
  DocumentStatus,
  Collections,
  Document,
  Documents,
  NewCollection,
  NewDocument,
  PendingInvitations,
  DocumentView,
  DocumentLock,
  NewLock,
  Created,
  DocumentPermissionViews,
  DocumentPermissions,
  InvitationViews,
  NewInvitation,
  Role,
  RoleViews,
  StatusList,
  TemplateList,
  CollectionDescription,
} from '@homelab/contract/content'
import type { Binding, BindingChange, BindingList } from '@homelab/contract/bindings'
import type { ApprovedHost, HostScan } from '@homelab/contract/ssh-hosts'
import type {
  CredentialList,
  CredentialSharing,
  NewCredential,
} from '@homelab/contract/credentials'
import type { ErrorResponse } from '@homelab/contract/errors'
import type { NewToken, TokenList, TokenSummary } from '@homelab/contract/tokens'
import type { DocumentShare, ShareLink, ShareList, SharedDocument } from '@homelab/contract/shares'
import type {
  Capabilities,
  Density,
  Directory,
  Language,
  Me,
  SignInWays,
  Theme,
  Titles,
} from '@homelab/contract/identity'
import type { Hue, TagList } from '@homelab/contract/tags'
import type { Icon } from '@homelab/contract/icons'
import type { SettingsChange, SettingsView } from '@homelab/contract/settings'
import type { Accents, Appearance } from '@homelab/contract/appearance'
import type { EmergencyWindow, PersonalCollections } from '@homelab/contract/admin-emergency'
import type { ImportResult } from '@homelab/contract/archive'
import type { Attachment } from '@homelab/contract/attachments'
import type { Overlap } from '@homelab/contract/overlaps'
import type { Version, VersionList, VersionSummary } from '@homelab/contract/history'
import type { AuditFilters, AuditList } from '@homelab/contract/audit'
import type { Passage, ReactionKind, Thread, ThreadList } from '@homelab/contract/comments'
import type { NotificationList, Subscription } from '@homelab/contract/notifications'
import type { PersonCard } from '@homelab/contract/people'
import type { AdminMembers } from '@homelab/contract/admin-members'
import type { AdminCollections } from '@homelab/contract/admin-collections'
import type { Home, LinkedFrom, Pin } from '@homelab/contract/home'
import type { SearchQuery, SearchResults } from '@homelab/contract/search'
import type {
  OwnerRequest,
  SharingAnswer,
  SharingRequestList,
} from '@homelab/contract/sharing-requests'

type Fetcher = (path: string, init: RequestInit) => Promise<Response>

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

const text = (value: unknown): string => (typeof value === 'string' ? value : '')

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly violations: ErrorResponse['violations']
  readonly requestId: string

  // Read field by field from the server's error shape (interfaces.md, Errors).
  constructor(status: number, body: unknown) {
    super(`${status} ${text(field(body, 'code'))}`)
    const violations = field(body, 'violations')
    this.status = status
    this.code = text(field(body, 'code'))
    this.violations = Array.isArray(violations)
      ? violations.map((item: unknown) => {
          const limit = field(item, 'limit')
          const measured = field(item, 'measured')
          return {
            path: text(field(item, 'path')),
            code: text(field(item, 'code')),
            ...(typeof limit === 'number' ? { limit } : {}),
            ...(typeof measured === 'number' ? { measured } : {}),
          }
        })
      : []
    this.requestId = text(field(body, 'requestId'))
  }
}

// The server runs a newer release than this page: reload before calling it again.
export class StaleRelease extends Error {}

interface ApiOptions {
  readonly release: string
  readonly fetcher?: Fetcher
  readonly onStale?: (served: string) => void
}

interface Reply {
  readonly status: number
  readonly served: string | null
  readonly parsed: unknown
}

// A file sent as it is, with its progress, which fetch does not report: the client's one XMLHttpRequest
// (decision-22 point 1).
const sent = async (
  path: string,
  file: Blob,
  onProgress: (share: number) => void,
): Promise<Reply> => {
  const xhr = new XMLHttpRequest()
  const finished = new Promise<void>((resolve, reject) => {
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total)
    })
    xhr.addEventListener('load', () => {
      resolve()
    })
    xhr.addEventListener('error', () => {
      reject(new TypeError('the upload failed'))
    })
  })
  xhr.open('PUT', path)
  xhr.setRequestHeader('content-type', 'application/octet-stream')
  xhr.send(file)
  await finished
  return {
    status: xhr.status,
    served: xhr.getResponseHeader('x-release'),
    parsed: xhr.responseText === '' ? undefined : JSON.parse(xhr.responseText),
  }
}

// Filters as a query, those not set left out.
const queryOf = (
  filters: AuditFilters | SearchQuery,
  more: Readonly<Record<string, string>> = {},
): string =>
  new URLSearchParams({
    ...Object.fromEntries(
      Object.entries(filters).filter((entry): entry is [string, string] => entry[1] !== undefined),
    ),
    ...more,
  }).toString()

// What a binding is of (FR-G-01): a git collection, or a database collection's subtree by its bound document.
export interface BindingTarget {
  readonly kind: 'collections' | 'documents'
  readonly id: string
}
const bindingPath = (target: BindingTarget): string =>
  `/api/${target.kind}/${encodeURIComponent(target.id)}/binding`

export const createApi = ({ release, fetcher = fetch, onStale }: ApiOptions) => {
  let stale = false

  const fetched = async (method: string, path: string, body?: unknown): Promise<Reply> => {
    const response = await fetcher(path, {
      method,
      credentials: 'same-origin',
      ...(body === undefined
        ? {}
        : body instanceof Blob
          ? { headers: { 'content-type': 'application/zip' }, body }
          : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    })
    return {
      status: response.status,
      served: response.headers.get('x-release'),
      parsed: response.status === 204 ? undefined : await response.json(),
    }
  }

  const request = async <Answer>(
    method: string,
    path: string,
    body?: unknown,
    onProgress?: (share: number) => void,
  ): Promise<Answer> => {
    if (stale) throw new StaleRelease()
    const { status, served, parsed } =
      onProgress !== undefined && body instanceof Blob
        ? await sent(path, body, onProgress)
        : await fetched(method, path, body)
    if (served !== null && served !== release) {
      stale = true
      onStale?.(served)
      throw new StaleRelease()
    }
    if (status < 200 || status > 299) throw new ApiError(status, parsed)
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the trust boundary of decision-15 point 4: the server validated this answer against the contract
    return parsed as Answer
  }

  const id = encodeURIComponent

  // Each endpoint names its path and its answer's type once, from the contract; no caller picks a type.
  return {
    me: async () => request<Me>('GET', '/api/me'),
    // What this installation offers: local mode, the computer's git (FR-G-23, FR-G-25).
    capabilities: async () => request<Capabilities>('GET', '/api/capabilities'),
    signOut: async () => request<undefined>('POST', '/auth/logout'),
    // Signing in with a local account, its first administrator, its password (FR-A-21 to FR-A-23).
    signInWays: async () => request<SignInWays>('GET', '/auth/ways'),
    passwordSignIn: async (account: { readonly username: string; readonly password: string }) =>
      request<undefined>('POST', '/auth/password', account),
    setupNeeded: async () => request<{ needed: boolean }>('GET', '/auth/setup'),
    setUp: async (first: {
      readonly code: string
      readonly username: string
      readonly name: string
      readonly password: string
    }) => request<undefined>('POST', '/auth/setup', first),
    changePassword: async (change: { readonly current: string; readonly password: string }) =>
      request<undefined>('PUT', '/api/me/password', change),
    setLanguage: async (language: Language) =>
      request<undefined>('PUT', '/api/me/language', { language }),
    setTheme: async (theme: Theme) => request<undefined>('PUT', '/api/me/theme', { theme }),
    setTitles: async (titles: Titles) => request<undefined>('PUT', '/api/me/titles', { titles }),
    setDensity: async (density: Density) =>
      request<undefined>('PUT', '/api/me/density', { density }),
    collections: async () => request<Collections>('GET', '/api/collections'),
    orderCollections: async (body: CollectionOrder) =>
      request<undefined>('PUT', '/api/me/collection-order', body),
    createCollection: async (body: NewCollection) =>
      request<Collection>('POST', '/api/collections', body),
    documents: async (collectionId: string) =>
      request<Documents>('GET', `/api/collections/${id(collectionId)}/documents`),
    createDocument: async (collectionId: string, body: NewDocument) =>
      request<Document>('POST', `/api/collections/${id(collectionId)}/documents`, body),
    document: async (documentId: string) =>
      request<DocumentView>('GET', `/api/documents/${id(documentId)}`),
    children: async (documentId: string) =>
      request<Documents>('GET', `/api/documents/${id(documentId)}/documents`),
    createChild: async (documentId: string, body: NewDocument) =>
      request<Document>('POST', `/api/documents/${id(documentId)}/documents`, body),
    renameDocument: async (documentId: string, title: string) =>
      request<undefined>('PUT', `/api/documents/${id(documentId)}/title`, { title }),
    placeDocument: async (
      documentId: string,
      parentId: string | null,
      index: number,
      collectionId?: string,
    ) =>
      request<undefined>('PUT', `/api/documents/${id(documentId)}/place`, {
        parentId,
        index,
        ...(collectionId === undefined ? {} : { collectionId }),
      }),
    // A lock on a document, taken or extended, and ended (FR-C-16).
    lock: async (documentId: string, lock: NewLock) =>
      request<DocumentLock>('PUT', `/api/documents/${id(documentId)}/lock`, lock),
    unlock: async (documentId: string) =>
      request<undefined>('DELETE', `/api/documents/${id(documentId)}/lock`),
    setStatus: async (documentId: string, status: DocumentStatus) =>
      request<undefined>('PUT', `/api/documents/${id(documentId)}/status`, { status }),
    deleteDocument: async (documentId: string) =>
      request<undefined>('DELETE', `/api/documents/${id(documentId)}`),
    statusList: async (status: 'archived' | 'trashed') =>
      request<StatusList>('GET', `/api/documents?status=${status}`),
    share: async (documentId: string) =>
      request<ShareLink>('POST', `/api/documents/${id(documentId)}/share`),
    documentShare: async (documentId: string) =>
      request<DocumentShare>('GET', `/api/documents/${id(documentId)}/share`),
    shares: async () => request<ShareList>('GET', '/api/shares'),
    setTags: async (documentId: string, tags: readonly string[]) =>
      request<undefined>('PUT', `/api/documents/${id(documentId)}/tags`, { tags }),
    tags: async () => request<TagList>('GET', '/api/tags'),
    search: async (query: SearchQuery) =>
      request<SearchResults>('GET', `/api/search?${queryOf(query)}`),
    setDocumentIcon: async (documentId: string, icon: Icon | null) =>
      request<undefined>('PUT', `/api/documents/${id(documentId)}/icon`, { icon }),
    // Its collection administrators rename a collection; a personal one, its owner (FR-A-07).
    renameCollection: async (collectionId: string, name: string) =>
      request<undefined>('PUT', `/api/collections/${id(collectionId)}/name`, { name }),
    setCollectionIcon: async (collectionId: string, icon: Icon | null) =>
      request<undefined>('PUT', `/api/collections/${id(collectionId)}/icon`, { icon }),
    // A ticket that opens one document in real time once (FR-C-03, FR-C-12).
    collab: async (documentId: string) =>
      request<{ token: string; readOnly: boolean }>(
        'POST',
        `/api/documents/${id(documentId)}/collab`,
      ),
    // A file attached to a document, its progress told as it goes (FR-C-10).
    uploadAttachment: async (documentId: string, file: File, onProgress: (share: number) => void) =>
      request<Attachment>(
        'PUT',
        `/api/documents/${id(documentId)}/attachments?name=${encodeURIComponent(file.name)}`,
        file,
        onProgress,
      ),
    // The audit, for administrators (FR-D-11): a page of entries before a number, and the address of what the
    // same filters export as CSV.
    audit: async (filters: AuditFilters, before?: number) =>
      request<AuditList>(
        'GET',
        `/api/audit?${queryOf(filters, before === undefined ? {} : { before: String(before) })}`,
      ),
    auditExportAddress: (filters: AuditFilters) => `/api/audit/export?${queryOf(filters)}`,
    // A document's history (FR-D-03 to FR-D-05): its newest versions, one version's content, one restored.
    versions: async (documentId: string) =>
      request<VersionList>('GET', `/api/documents/${id(documentId)}/versions?limit=200`),
    version: async (versionId: string) => request<Version>('GET', `/api/versions/${id(versionId)}`),
    restoreVersion: async (versionId: string) =>
      request<VersionSummary>('POST', `/api/versions/${id(versionId)}/restore`),
    // A document's comments (FR-E-01 to FR-E-03, FR-E-16): its threads, one started on a passage or on the
    // whole document, a reply, a reaction given and taken back, a comment or a whole thread deleted, a thread
    // resolved and reopened.
    threads: async (documentId: string) =>
      request<ThreadList>('GET', `/api/documents/${id(documentId)}/comments`),
    startThread: async (documentId: string, words: string, passage?: Passage) =>
      request<Thread>('POST', `/api/documents/${id(documentId)}/comments`, {
        text: words,
        ...(passage === undefined ? {} : { passage }),
      }),
    reply: async (threadId: string, words: string) =>
      request<Thread>('POST', `/api/threads/${id(threadId)}/replies`, { text: words }),
    react: async (commentId: string, kind: ReactionKind, given: boolean) =>
      request<undefined>(
        given ? 'PUT' : 'DELETE',
        `/api/comments/${id(commentId)}/reactions/${kind}`,
      ),
    deleteComment: async (commentId: string) =>
      request<undefined>('DELETE', `/api/comments/${id(commentId)}`),
    deleteThread: async (threadId: string) =>
      request<undefined>('DELETE', `/api/threads/${id(threadId)}`),
    resolveThread: async (threadId: string, resolved: boolean) =>
      request<undefined>('PUT', `/api/threads/${id(threadId)}/resolved`, { resolved }),
    // The member's notifications, one or all marked read (FR-E-09); following a document (FR-E-10).
    notifications: async () => request<NotificationList>('GET', '/api/notifications'),
    readNotification: async (notificationId: string) =>
      request<undefined>('PUT', `/api/notifications/${id(notificationId)}/read`),
    readAllNotifications: async () => request<undefined>('PUT', '/api/notifications/read'),
    subscription: async (documentId: string) =>
      request<Subscription>('GET', `/api/documents/${id(documentId)}/subscription`),
    follow: async (documentId: string, following: boolean) =>
      request<undefined>(
        following ? 'PUT' : 'DELETE',
        `/api/documents/${id(documentId)}/subscription`,
      ),
    // A personal collection made shared (FR-B-21): its owner's request, and the administrators' answers.
    sharingRequest: async (collectionId: string) =>
      request<OwnerRequest>('GET', `/api/collections/${id(collectionId)}/sharing-request`),
    askSharing: async (collectionId: string) =>
      request<SharingAnswer>('POST', `/api/collections/${id(collectionId)}/sharing-request`),
    sharingRequests: async () => request<SharingRequestList>('GET', '/api/admin/sharing-requests'),
    adminMembers: async () => request<AdminMembers>('GET', '/api/admin/members'),
    // Local accounts administered (FR-A-21, FR-A-22).
    makeAccount: async (account: {
      readonly username: string
      readonly name: string
      readonly groups: readonly string[]
      readonly password: string
    }) => request<Created>('POST', '/api/admin/accounts', account),
    changeAccount: async (
      memberId: string,
      change: { readonly name: string; readonly groups: readonly string[] },
    ) => request<undefined>('PUT', `/api/admin/accounts/${id(memberId)}`, change),
    disableAccount: async (memberId: string, disabled: boolean) =>
      request<undefined>('PUT', `/api/admin/accounts/${id(memberId)}/disabled`, { disabled }),
    temporaryPassword: async (memberId: string, password: string) =>
      request<undefined>('POST', `/api/admin/accounts/${id(memberId)}/password`, { password }),
    adminCollections: async () => request<AdminCollections>('GET', '/api/admin/collections'),
    approveSharing: async (requestId: string) =>
      request<undefined>('POST', `/api/admin/sharing-requests/${id(requestId)}/approve`),
    declineSharing: async (requestId: string, reason: string | null) =>
      request<undefined>(
        'POST',
        `/api/admin/sharing-requests/${id(requestId)}/decline`,
        reason === null ? {} : { reason },
      ),
    // Access asked for a document (FR-A-14); the answer is the same whatever the server found.
    askAccess: async (documentId: string, note: string) =>
      request<undefined>(
        'POST',
        `/api/documents/${id(documentId)}/access-requests`,
        note === '' ? {} : { note },
      ),
    // The member's home, and a document pinned and unpinned (FR-E-12, FR-E-13).
    home: async () => request<Home>('GET', '/api/home'),
    pinned: async (documentId: string) =>
      request<Pin>('GET', `/api/documents/${id(documentId)}/pin`),
    pin: async (documentId: string, pinning: boolean) =>
      request<undefined>(pinning ? 'PUT' : 'DELETE', `/api/documents/${id(documentId)}/pin`),
    // The member's git credentials (FR-G-18): theirs and those shared with them, never a value.
    credentials: async () => request<CredentialList>('GET', '/api/credentials'),
    addCredential: async (credential: NewCredential) =>
      request<{ id: string }>('POST', '/api/credentials', credential),
    renameCredential: async (credentialId: string, name: string) =>
      request<undefined>('PUT', `/api/credentials/${id(credentialId)}`, { name }),
    shareCredential: async (credentialId: string, sharing: CredentialSharing) =>
      request<undefined>('PUT', `/api/credentials/${id(credentialId)}/sharing`, sharing),
    deleteCredential: async (credentialId: string) =>
      request<undefined>('DELETE', `/api/credentials/${id(credentialId)}`),
    // The member's tokens for agents (FR-G-10): the token itself only in the answer that made it.
    tokens: async () => request<TokenList>('GET', '/api/tokens'),
    makeToken: async (token: NewToken) =>
      request<TokenSummary & { token: string }>('POST', '/api/tokens', token),
    revokeToken: async (tokenId: string) =>
      request<undefined>('DELETE', `/api/tokens/${id(tokenId)}`),
    // A bound part's git mark (FR-G-17), and a check for updates now (FR-G-03): a collection's, or a subtree's by its
    // bound document.
    binding: async (target: BindingTarget) => request<Binding>('GET', bindingPath(target)),
    checkBinding: async (target: BindingTarget) =>
      request<undefined>('POST', `${bindingPath(target)}/check`),
    // Binding a git collection or a database collection's subtree, changing its binding and removing it (FR-G-01);
    // the shared ones listed for the administration.
    bind: async (target: BindingTarget, change: BindingChange) =>
      request<{ id: string; hookSecret: string }>('POST', bindingPath(target), change),
    changeBinding: async (target: BindingTarget, change: BindingChange) =>
      request<undefined>('PUT', bindingPath(target), change),
    unbind: async (target: BindingTarget) => request<undefined>('DELETE', bindingPath(target)),
    bindings: async () => request<BindingList>('GET', '/api/bindings'),
    // Trusted SSH hosts, for administrators (FR-G-05).
    sshHosts: async () => request<{ hosts: readonly ApprovedHost[] }>('GET', '/api/ssh-hosts'),
    scanHost: async (host: string, port: number) =>
      request<HostScan>('POST', '/api/ssh-hosts/scan', { host, port }),
    approveHost: async (host: string, port: number, fingerprints: readonly string[]) =>
      request<undefined>('POST', '/api/ssh-hosts', { host, port, fingerprints }),
    removeHost: async (hostId: string) =>
      request<undefined>('DELETE', `/api/ssh-hosts/${id(hostId)}`),
    // The documents linking to one, those the member may read (FR-F-14).
    linkedFrom: async (documentId: string) =>
      request<LinkedFrom>('GET', `/api/documents/${id(documentId)}/links`),
    // A person's card, with their role in the collection the member is in (FR-E-15).
    person: async (memberId: string, collectionId?: string) =>
      request<PersonCard>(
        'GET',
        `/api/people/${id(memberId)}${collectionId === undefined ? '' : `?collection=${encodeURIComponent(collectionId)}`}`,
      ),
    // A git document's overlaps with changes from outside, one resolved, and a collection checked for those
    // changes now (FR-C-06, decision-25 points 9 and 11).
    overlaps: async (documentId: string) =>
      request<{ overlaps: Overlap[] }>('GET', `/api/documents/${id(documentId)}/overlaps`),
    resolveOverlap: async (overlapId: string) =>
      request<undefined>('PUT', `/api/overlaps/${id(overlapId)}/resolved`),
    checkCollection: async (collectionId: string) =>
      request<undefined>('POST', `/api/collections/${id(collectionId)}/check`),
    setCover: async (documentId: string, attachmentId: string | null) =>
      request<undefined>('PUT', `/api/documents/${id(documentId)}/cover`, { attachmentId }),
    // A collection's archive is downloaded by the browser itself, from this address (FR-B-13).
    exportAddress: (collectionId: string) => `/api/collections/${id(collectionId)}/export`,
    // A collection's description (FR-B-19).
    collectionDescription: async (collectionId: string) =>
      request<CollectionDescription>('GET', `/api/collections/${id(collectionId)}/description`),
    setCollectionDescription: async (
      collectionId: string,
      content: Readonly<CollectionDescription['content']>,
    ) => request<undefined>('PUT', `/api/collections/${id(collectionId)}/description`, { content }),
    // A collection's templates (FR-B-11, FR-B-12).
    templates: async (collectionId: string) =>
      request<TemplateList>('GET', `/api/collections/${id(collectionId)}/templates`),
    createTemplate: async (collectionId: string, title: string) =>
      request<Created>('POST', `/api/collections/${id(collectionId)}/templates`, { title }),
    deleteTemplate: async (templateId: string) =>
      request<undefined>('DELETE', `/api/templates/${id(templateId)}`),
    // A document as one HTML file, downloaded by the browser itself (FR-B-24).
    documentExportAddress: (documentId: string) => `/api/documents/${id(documentId)}/export.html`,
    importArchive: async (collectionId: string, archive: Blob) =>
      request<ImportResult>('POST', `/api/collections/${id(collectionId)}/import`, archive),
    settings: async () => request<SettingsView>('GET', '/api/settings'),
    setSettings: async (settings: SettingsChange) =>
      request<undefined>('PUT', '/api/settings', settings),
    // The system's name, accent colours and logo, read without a session (FR-G-16, FR-G-19); changed by administrators.
    appearance: async () => request<Appearance>('GET', '/api/appearance'),
    setSystemName: async (name: string) =>
      request<undefined>('PUT', '/api/appearance/name', { name }),
    setAccents: async (accents: Accents) =>
      request<undefined>('PUT', '/api/appearance/accent', accents),
    uploadLogo: async (file: File) =>
      request<undefined>('PUT', '/api/appearance/logo', file, () => undefined),
    removeLogo: async () => request<undefined>('DELETE', '/api/appearance/logo'),
    // Personal collections for administrators, opened only through emergency access (FR-A-20, FR-A-18).
    personalCollections: async () =>
      request<PersonalCollections>('GET', '/api/admin/personal-collections'),
    startEmergency: async (collectionId: string, reason: string) =>
      request<EmergencyWindow>(
        'POST',
        `/api/admin/personal-collections/${id(collectionId)}/emergency`,
        { reason },
      ),
    endEmergency: async (collectionId: string) =>
      request<undefined>('DELETE', `/api/admin/personal-collections/${id(collectionId)}/emergency`),
    emergencyShares: async (collectionId: string) =>
      request<ShareList>('GET', `/api/admin/personal-collections/${id(collectionId)}/shares`),
    revokeEmergencyShare: async (collectionId: string, shareId: string) =>
      request<undefined>(
        'DELETE',
        `/api/admin/personal-collections/${id(collectionId)}/shares/${id(shareId)}`,
      ),
    giveCollection: async (collectionId: string, to: string, reason: string) =>
      request<undefined>('POST', `/api/admin/personal-collections/${id(collectionId)}/owner`, {
        to,
        reason,
      }),
    archiveCollection: async (collectionId: string, archived: boolean, reason: string) =>
      request<undefined>('PUT', `/api/admin/personal-collections/${id(collectionId)}/archived`, {
        archived,
        reason,
      }),
    colourTag: async (name: string, hue: Hue) =>
      request<undefined>('PUT', `/api/tags/${id(name)}`, { hue }),
    revokeShare: async (shareId: string) =>
      request<undefined>('DELETE', `/api/shares/${id(shareId)}`),
    publicShare: async (token: string) =>
      request<SharedDocument>('GET', `/api/public/shares/${id(token)}`),
    invitations: async () => request<PendingInvitations>('GET', '/api/invitations'),
    directory: async (query: string) =>
      request<Directory>('GET', `/api/directory?q=${encodeURIComponent(query)}`),
    roles: async (collectionId: string) =>
      request<RoleViews>('GET', `/api/collections/${id(collectionId)}/roles`),
    setRoles: async (collectionId: string, roles: readonly Role[]) =>
      request<undefined>('PUT', `/api/collections/${id(collectionId)}/roles`, { roles }),
    permissions: async (documentId: string) =>
      request<DocumentPermissionViews>('GET', `/api/documents/${id(documentId)}/permissions`),
    setPermissions: async (documentId: string, body: DocumentPermissions) =>
      request<undefined>('PUT', `/api/documents/${id(documentId)}/permissions`, body),
    collectionInvitations: async (collectionId: string) =>
      request<InvitationViews>('GET', `/api/collections/${id(collectionId)}/invitations`),
    invite: async (collectionId: string, body: NewInvitation) =>
      request<Created>('POST', `/api/collections/${id(collectionId)}/invitations`, body),
    withdrawInvitation: async (invitationId: string) =>
      request<undefined>('DELETE', `/api/invitations/${id(invitationId)}`),
    leave: async (collectionId: string) =>
      request<undefined>('POST', `/api/collections/${id(collectionId)}/leave`),
    answerInvitation: async (invitationId: string, accept: boolean) =>
      request<undefined>(
        'POST',
        `/api/invitations/${id(invitationId)}/${accept ? 'accept' : 'decline'}`,
      ),
  }
}
