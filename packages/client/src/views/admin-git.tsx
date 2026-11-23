// The administration's Git page, as the agreed prototype draws its Git tab: the bindings in shared collections, those
// whose pushes fail first said, each opening its collection, and a bound subtree its document (FR-G-12, FR-G-17); the trusted SSH hosts, a host
// scanned and its fingerprints shown to be checked before it is approved (FR-G-05). A view.
import type { BindingList } from '@homelab/contract/bindings'
import type { ApprovedHost, HostScan } from '@homelab/contract/ssh-hosts'
import { Trans, useLingui } from '@lingui/react/macro'
import { GitBranch } from 'lucide-react'
import { useState } from 'react'
import { Button, Form, Input, Label, Link, NumberField, TextField } from 'react-aria-components'
import { ErrorNotice } from '../ui/feedback.tsx'
import { control, danger, primary, secondary, tableCell, tableHead } from '../ui/styles.ts'
import { timeAgo } from './notifications-data.ts'
import { collectionHref, defaultPort } from './binding-data.ts'
import { documentHref } from './sharing-data.ts'

export interface AdminGitProps {
  readonly bindings: BindingList['bindings']
  readonly hosts: readonly ApprovedHost[]
  readonly now: Date
  // A host scanned and waiting for its fingerprints to be checked.
  readonly scanned?: HostScan | undefined
  readonly error?: unknown
  readonly onScan: (host: string, port: number) => void
  readonly onApprove: (scanned: HostScan) => void
  readonly onReject: () => void
  readonly onRemoveHost: (id: string) => void
}

export const AdminGit = ({
  bindings,
  hosts,
  now,
  scanned,
  error,
  onScan,
  onApprove,
  onReject,
  onRemoveHost,
}: AdminGitProps) => {
  const { t, i18n } = useLingui()
  const [host, setHost] = useState('')
  const [port, setPort] = useState(defaultPort)
  const failing = bindings.filter((each) => each.error !== null).length
  return (
    <section className="grid gap-6">
      <h1 className="mb-0 flex items-center gap-2">
        <GitBranch size={22} aria-hidden />
        <Trans>Git</Trans>
      </h1>
      <section aria-labelledby="bindings-heading" className="grid gap-3">
        <h2 id="bindings-heading" className="m-0 text-[17px]">
          <Trans>Bindings</Trans>
        </h2>
        {failing === 0 ? null : (
          <p role="alert" className="m-0 rounded-panel bg-warning p-3 text-[14px]">
            <Trans>
              {failing} bindings need attention: changes are not reaching git. They are kept and
              sent once fixed.
            </Trans>
          </p>
        )}
        {bindings.length === 0 ? (
          <p className="m-0 text-muted">
            <Trans>
              No shared collection is bound yet. A git collection is bound from its page.
            </Trans>
          </p>
        ) : (
          <section
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolled sideways at phone width, so reachable by keyboard (WCAG 2.1.1), as the audit's table is
            tabIndex={0}
            aria-label={t`Bindings`}
            className="overflow-x-auto"
          >
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr>
                  <th scope="col" className={tableHead}>
                    <Trans>Collection</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Repository</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Branch · folder</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Last sync</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Status</Trans>
                  </th>
                </tr>
              </thead>
              <tbody>
                {bindings.map((each) => (
                  <tr key={each.collection.id}>
                    <td className={tableCell}>
                      <Link
                        href={collectionHref(each.collection.id)}
                        className="text-accent hover:underline"
                      >
                        {each.collection.name}
                      </Link>
                      {each.document === null ? null : (
                        <>
                          {' › '}
                          <Link
                            href={documentHref(each.document.id)}
                            className="text-accent hover:underline"
                          >
                            {each.document.title}
                          </Link>
                        </>
                      )}
                    </td>
                    <td className={`${tableCell} break-all`}>
                      <code>{each.address}</code>
                    </td>
                    <td className={tableCell}>
                      <code>
                        {each.branch} · {each.folder}
                      </code>
                    </td>
                    <td className={tableCell}>
                      {each.fetchedAt === null
                        ? t`Never`
                        : timeAgo(each.fetchedAt, i18n.locale, now)}
                    </td>
                    <td className={tableCell}>
                      {each.error === null ? (
                        <Trans>Working</Trans>
                      ) : (
                        <span className="text-danger">
                          <Trans>Needs attention:</Trans> {each.error}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </section>
      <section aria-labelledby="hosts-heading" className="grid gap-3">
        <h2 id="hosts-heading" className="m-0 text-[17px]">
          <Trans>Trusted SSH hosts</Trans>
        </h2>
        <p className="m-0 text-[14px] text-muted">
          <Trans>A binding over SSH connects only to a host approved here.</Trans>
        </p>
        {hosts.length === 0 ? null : (
          <section
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolled sideways at phone width, so reachable by keyboard (WCAG 2.1.1), as the audit's table is
            tabIndex={0}
            aria-label={t`Trusted SSH hosts`}
            className="overflow-x-auto"
          >
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr>
                  <th scope="col" className={tableHead}>
                    <Trans>Host</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Fingerprint (SHA-256)</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Approved</Trans>
                  </th>
                  <th scope="col" className={tableHead} aria-label={t`Actions`} />
                </tr>
              </thead>
              <tbody>
                {hosts.map((each) => (
                  <tr key={each.id}>
                    <td className={tableCell}>
                      <code>
                        {each.host}:{each.port}
                      </code>
                    </td>
                    <td className={`${tableCell} break-all`}>
                      <code>
                        {each.type} {each.fingerprint}
                      </code>
                    </td>
                    <td className={tableCell}>
                      <Trans>
                        by {each.approvedBy}, {timeAgo(each.approvedAt, i18n.locale, now)}
                      </Trans>
                    </td>
                    <td className={tableCell}>
                      <Button
                        className={danger}
                        aria-label={t`Remove ${each.host}`}
                        onPress={() => {
                          onRemoveHost(each.id)
                        }}
                      >
                        <Trans>Remove</Trans>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
        {scanned === undefined ? (
          <Form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              onScan(host.trim(), port)
            }}
          >
            <TextField value={host} onChange={setHost} isRequired className="grid gap-1">
              <Label>
                <Trans>Host to scan</Trans>
              </Label>
              <Input className={control} />
            </TextField>
            <NumberField
              value={port}
              onChange={setPort}
              minValue={1}
              maxValue={65_535}
              formatOptions={{ useGrouping: false }}
              className="grid w-24 gap-1"
            >
              <Label>
                <Trans>Port</Trans>
              </Label>
              <Input className={control} />
            </NumberField>
            <Button type="submit" className={secondary}>
              <Trans>Scan</Trans>
            </Button>
          </Form>
        ) : (
          <div className="grid gap-2 rounded-panel border border-line p-3 text-[14px]">
            <p className="m-0 font-semibold">
              <Trans>
                Fingerprints offered by {scanned.host}:{scanned.port}
              </Trans>
            </p>
            <ul className="m-0 grid gap-1 break-all">
              {scanned.keys.map((key) => (
                <li key={key.fingerprint}>
                  <code>
                    {key.type} {key.fingerprint}
                  </code>
                </li>
              ))}
            </ul>
            <p className="m-0 text-muted">
              <Trans>
                Check these fingerprints against the ones your git host publishes before approving.
              </Trans>
            </p>
            <div className="flex gap-2">
              <Button
                className={primary}
                onPress={() => {
                  onApprove(scanned)
                }}
              >
                <Trans>Approve host</Trans>
              </Button>
              <Button className={secondary} onPress={onReject}>
                <Trans>Reject</Trans>
              </Button>
            </div>
          </div>
        )}
        {error === undefined ? null : <ErrorNotice error={error} />}
      </section>
    </section>
  )
}
