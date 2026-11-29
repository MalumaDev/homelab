// Every migration, by name in the order they run; a released one is never changed (decision-11 point 2).
import type { Migration } from 'kysely/migration'
import { audit } from './0001-audit.ts'
import { identity } from './0002-identity.ts'
import { content } from './0003-content.ts'
import { memberLanguage } from './0004-member-language.ts'
import { memberTheme } from './0005-member-theme.ts'
import { permissions } from './0006-permissions.ts'
import { invitations } from './0007-invitations.ts'
import { documentOrder } from './0008-document-order.ts'
import { memberTitles } from './0009-member-titles.ts'
import { collectionOrder } from './0010-collection-order.ts'
import { shares } from './0011-shares.ts'
import { documentStatus } from './0012-document-status.ts'
import { tags } from './0013-tags.ts'
import { icons } from './0014-icons.ts'
import { settings } from './0015-settings.ts'
import { realtime } from './0016-realtime.ts'
import { versions } from './0017-versions.ts'
import { attachments } from './0018-attachments.ts'
import { templates } from './0019-templates.ts'
import { collectionDescriptions } from './0020-collection-descriptions.ts'
import { gitCollections } from './0021-git-collections.ts'
import { gitPaths } from './0022-git-paths.ts'
import { gitAssets } from './0023-git-assets.ts'
import { outsideChanges } from './0024-outside-changes.ts'
import { restoredVersions } from './0025-restored-versions.ts'
import { auditRetention } from './0026-audit-retention.ts'
import { comments } from './0027-comments.ts'
import { notifications } from './0028-notifications.ts'
import { home } from './0029-home.ts'
import { accessRequests } from './0030-access-requests.ts'
import { sharingRequests } from './0031-sharing-requests.ts'
import { searchIndex } from './0032-search-index.ts'
import { searchKeys } from './0033-search-keys.ts'
import { memberDensity } from './0034-member-density.ts'
import { documentLinks } from './0035-document-links.ts'
import { gitCredentials } from './0036-git-credentials.ts'
import { sshHosts } from './0037-ssh-hosts.ts'
import { gitBindings } from './0038-git-bindings.ts'
import { subtreeBindings } from './0039-subtree-bindings.ts'
import { appearance } from './0040-appearance.ts'
import { emergencyAccess } from './0041-emergency-access.ts'
import { collectionChanges } from './0042-collection-changes.ts'
import { localAccounts } from './0043-local-accounts.ts'
import { notificationsAboutMembers } from './0044-notifications-about-members.ts'
import { mcpTokens } from './0045-mcp-tokens.ts'
import { agentWrites } from './0046-agent-writes.ts'
import { documentLocks } from './0047-document-locks.ts'
import { agentFiles } from './0048-agent-files.ts'
import { collectionMoved } from './0049-collection-moved.ts'
import { searchOrder } from './0050-search-order.ts'

export const migrations: Readonly<Record<string, Migration>> = {
  '0001-audit': audit,
  '0002-identity': identity,
  '0003-content': content,
  '0004-member-language': memberLanguage,
  '0005-member-theme': memberTheme,
  '0006-permissions': permissions,
  '0007-invitations': invitations,
  '0008-document-order': documentOrder,
  '0009-member-titles': memberTitles,
  '0010-collection-order': collectionOrder,
  '0011-shares': shares,
  '0012-document-status': documentStatus,
  '0013-tags': tags,
  '0014-icons': icons,
  '0015-settings': settings,
  '0016-realtime': realtime,
  '0017-versions': versions,
  '0018-attachments': attachments,
  '0019-templates': templates,
  '0020-collection-descriptions': collectionDescriptions,
  '0021-git-collections': gitCollections,
  '0022-git-paths': gitPaths,
  '0023-git-assets': gitAssets,
  '0024-outside-changes': outsideChanges,
  '0025-restored-versions': restoredVersions,
  '0026-audit-retention': auditRetention,
  '0027-comments': comments,
  '0028-notifications': notifications,
  '0029-home': home,
  '0030-access-requests': accessRequests,
  '0031-sharing-requests': sharingRequests,
  '0032-search-index': searchIndex,
  '0033-search-keys': searchKeys,
  '0034-member-density': memberDensity,
  '0035-document-links': documentLinks,
  '0036-git-credentials': gitCredentials,
  '0037-ssh-hosts': sshHosts,
  '0038-git-bindings': gitBindings,
  '0039-subtree-bindings': subtreeBindings,
  '0040-appearance': appearance,
  '0041-emergency-access': emergencyAccess,
  '0042-collection-changes': collectionChanges,
  '0043-local-accounts': localAccounts,
  '0044-notifications-about-members': notificationsAboutMembers,
  '0045-mcp-tokens': mcpTokens,
  '0046-agent-writes': agentWrites,
  '0047-document-locks': documentLocks,
  '0048-agent-files': agentFiles,
  '0049-collection-moved': collectionMoved,
  '0050-search-order': searchOrder,
}
