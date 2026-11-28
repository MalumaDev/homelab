// Collections and documents (FR-B-01, FR-B-04, FR-B-16).
import { z } from 'zod'
import { icon } from './icons.ts'
import { tag } from './tags.ts'
import { documentTitleLimit } from './limits.ts'
import { documentContent } from './document-content.ts'

const title = z.string().trim().min(1).max(200)

// A document's title: 1 to 100 characters, spaces at either end removed (FR-B-18).
const documentTitle = z.string().trim().min(1).max(documentTitleLimit)

export const collection = z.object({
  id: z.string(),
  name: z.string(),
  // Personal collections belong to their owner; shared ones are made by administrators (FR-B-16).
  kind: z.enum(['personal', 'shared']),
  // Chosen when it is made, never changed (FR-B-01): the database, or a git repository (FR-B-02).
  storage: z.enum(['database', 'git']),
  // The member's role here: a personal collection's owner, or a collection administrator, writer or
  // reader (FR-A-07, FR-A-13).
  role: z.enum(['owner', 'admin', 'writer', 'reader']),
  // Its icon, or none for the default (FR-B-20).
  icon: icon.nullable(),
  // Archived by an administrator (FR-B-17): read-only, on the Archive page, in no sidebar.
  archived: z.boolean(),
  // Made in the desktop app's local mode and moved onto a server: its address there (FR-G-27).
  movedTo: z.string().nullable(),
})

// A local collection moved onto a server, at this address there (FR-G-27).
export const collectionMove = z.object({
  to: z.url({ protocol: /^https?$/ }).max(2000),
})

// Who a role or a permission names (FR-A-07, FR-A-08).
const group = z.object({ kind: z.literal('group'), name: z.string().trim().min(1).max(200) })
const member = z.object({ kind: z.literal('member'), id: z.string() })
const subject = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('everyone') }),
  group,
  member,
])

const right = z.enum(['read', 'edit', 'admin'])

// A role of a shared collection: reader, writer or collection administrator (FR-A-07).
export const role = z.object({ right, subject })

// The whole set of a collection's roles, replaced at once.
export const roleList = z.object({ roles: z.array(role).max(500).readonly() })

// As listed: a member is shown with their name.
export const subjectView = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('everyone') }),
  z.object({ kind: z.literal('group'), name: z.string() }),
  z.object({ kind: z.literal('member'), id: z.string(), name: z.string() }),
])

export const roleViews = z.object({ roles: z.array(z.object({ right, subject: subjectView })) })

// A document's own read and edit lists; none means it inherits its parent's (FR-A-08). A list only
// narrows (FR-A-09).
const ownList = z.array(subject).min(1).max(500).readonly().nullable()

export const documentPermissions = z.object({ read: ownList, edit: ownList })

export const documentPermissionViews = z.object({
  read: z.array(subjectView).nullable(),
  edit: z.array(subjectView).nullable(),
})

// An invitation to a personal collection: a member or a group, never every member at once (FR-A-19).
const invitedRight = z.enum(['read', 'edit'])

export const newInvitation = z.object({
  right: invitedRight,
  subject: z.discriminatedUnion('kind', [group, member]),
})

export const created = z.object({ id: z.string() })

// A collection's invitations, for whoever reads it; a member's is accepted or still pending.
export const invitationViews = z.object({
  invitations: z.array(
    z.object({ id: z.string(), right: invitedRight, subject: subjectView, accepted: z.boolean() }),
  ),
})

// The invitations waiting for the member's answer.
export const pendingInvitations = z.object({
  invitations: z.array(
    z.object({
      id: z.string(),
      collection: z.object({ id: z.string(), name: z.string() }),
      from: z.string(),
      right: invitedRight,
    }),
  ),
})

export const newCollection = z.object({
  name: title,
  kind: z.enum(['personal', 'shared']),
  // Shared collections only; a personal one is shared by invitation (FR-A-19).
  roles: z.array(role).max(500).readonly().optional(),
  // The database unless said; git for shared collections, a personal one binding its own in S9 (FR-B-16).
  storage: z.enum(['database', 'git']).optional(),
})

export const collectionName = z.object({ name: title })

export const collections = z.object({ collections: z.array(collection) })

// A member moves collections of their sidebar before or after another of the same tree (FR-B-22).
export const collectionOrder = z.object({
  ids: z
    .array(z.uuid())
    .min(1)
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, 'each collection once')
    .readonly(),
  target: z.uuid(),
  position: z.enum(['before', 'after']),
})

// A document in a list: whether it holds documents the member may read, and whether they may edit it
// (FR-A-13, FR-F-06).
export const documentSummary = z.object({
  id: z.string(),
  title: z.string(),
  hasChildren: z.boolean(),
  editable: z.boolean(),
  icon: icon.nullable(),
})

export const documents = z.object({ documents: z.array(documentSummary) })

export const document = z.object({
  id: z.string(),
  collectionId: z.string(),
  title: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime(),
})

// A document as read: where it is, top-level document first, all of them readable by whoever reads it
// (FR-A-09, FR-F-07), and whether the member may edit it (FR-A-13).
// A document's lifecycle (FR-B-07): archived or in the trash, itself or through a document above it.
export const documentStatus = z.enum(['active', 'archived', 'trashed'])

// A lock on a document (FR-C-16): whom it keeps to reading, everyone else, only agents, or everyone but its editor's
// agents; for 15 minutes, 30, an hour or two; taken again by its editor to extend or change it.
export const lockKeepOut = z.enum(['everyone', 'agents', 'others'])
export const newLock = z.object({
  minutes: z.union([z.literal(15), z.literal(30), z.literal(60), z.literal(120)]),
  keepOut: lockKeepOut.default('everyone'),
})
export const documentLock = z.object({
  by: z.object({ id: z.string(), name: z.string() }),
  until: z.iso.datetime(),
  keepOut: lockKeepOut,
  // The reader's own lock, and whether they may end it: its editor or a collection administrator.
  mine: z.boolean(),
  mayEnd: z.boolean(),
})

export const documentView = document.extend({
  ancestors: z.array(z.object({ id: z.string(), title: z.string() })).readonly(),
  editable: z.boolean(),
  status: documentStatus,
  // Its own: active when only a document above it was moved (FR-B-09).
  ownStatus: documentStatus,
  tags: z.array(tag).readonly(),
  icon: icon.nullable(),
  // One of its raster images, shown above it (FR-C-10).
  cover: z.string().nullable(),
  // A template of its collection, not a document of its tree (FR-B-11).
  template: z.boolean(),
  // Its file is in a repository, a git collection's or a bound subtree's: edited with the git profile (FR-C-01).
  git: z.boolean(),
  // Its lock while one holds (FR-C-16).
  lock: documentLock.nullable(),
})

// An editor archives, trashes or restores a document, its children with it (FR-B-07, FR-B-09).
export const statusChange = z.object({ status: documentStatus })

// The archived or trashed documents a member may read, each the one moved there (FR-B-07).
export const statusQuery = z.object({ status: z.enum(['archived', 'trashed']) })
export const statusList = z.object({
  documents: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      collectionId: z.string(),
      changedAt: z.string().nullable(),
    }),
  ),
})

// A new document, empty or from one of its collection's templates (FR-B-04, FR-B-11): with a template, its
// title is the template's unless one is given.
export const newDocument = z
  .object({ title: documentTitle.optional(), templateId: z.string().optional() })
  .refine((body) => body.title !== undefined || body.templateId !== undefined, {
    path: ['title'],
    message: 'a title, or a template to take it from',
  })

// A collection's description (FR-B-19): the editor's content, or none.
export const collectionDescription = z.object({ content: documentContent.nullable() })

// A collection's templates (FR-B-11, FR-B-12), listed apart from its tree.
export const newTemplate = z.object({ title: documentTitle })
export const templateList = z.object({
  templates: z
    .array(z.object({ id: z.string(), title: z.string(), icon: icon.nullable() }))
    .readonly(),
})

export const documentRename = z.object({ title: documentTitle })

// Where a document goes: under a parent, or a collection's top level, at a position among
// the parent's children (FR-B-05, FR-B-06).
export const documentPlace = z.object({
  parentId: z.string().nullable(),
  index: z.number().int().min(0),
  // The collection whose top level it goes to, when it has no parent there; its own by default. Another
  // collection only from a shared one to a shared one (FR-B-05).
  collectionId: z.string().optional(),
})

export type Collection = z.infer<typeof collection>
export type DocumentStatus = z.infer<typeof documentStatus>
export type StatusList = z.infer<typeof statusList>
export type Collections = z.infer<typeof collections>
export type CollectionOrder = z.input<typeof collectionOrder>
export type NewCollection = z.input<typeof newCollection>
export type Role = z.infer<typeof role>
export type DocumentPermissions = z.infer<typeof documentPermissions>
export type PendingInvitations = z.infer<typeof pendingInvitations>
export type RoleViews = z.infer<typeof roleViews>
export type DocumentPermissionViews = z.infer<typeof documentPermissionViews>
export type NewInvitation = z.input<typeof newInvitation>
export type InvitationViews = z.infer<typeof invitationViews>
export type Created = z.infer<typeof created>
export type DocumentSummary = z.infer<typeof documentSummary>
export type Documents = z.infer<typeof documents>
export type Document = z.infer<typeof document>
export type DocumentView = z.infer<typeof documentView>
export type DocumentLock = z.infer<typeof documentLock>
export type NewLock = z.input<typeof newLock>
export type NewDocument = z.input<typeof newDocument>
export type TemplateList = z.infer<typeof templateList>
export type CollectionDescription = z.infer<typeof collectionDescription>
