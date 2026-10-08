// A collection's archive (FR-B-13, FR-B-14, NFR-017): every reader exports it; who edits it imports one,
// refused before it is sent when it is larger than the import size, and told what was skipped and why.
// A view: it reports the archive chosen.
import type { ImportResult } from '@homelab/contract/archive'
import { Trans, useLingui } from '@lingui/react/macro'
import { Download, Upload } from 'lucide-react'
import { useState } from 'react'
import { Button, FileTrigger } from 'react-aria-components'
import { ApiError } from '../api/api.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { action } from '../ui/styles.ts'
import { archiveTypes } from './kinds.ts'

interface ArchiveActionsProps {
  readonly exportAddress: string
  readonly canImport: boolean
  // The largest archive the server takes, in bytes.
  readonly importLimit: number
  readonly importing: boolean
  readonly onImport: (archive: File) => void
  readonly result?: ImportResult
  readonly error?: unknown
}

const megabytes = (size: number): number => Math.max(1, Math.round(size / 1_000_000))

const TooLarge = ({ size, limit }: { readonly size: number; readonly limit: number }) => {
  const archive = megabytes(size)
  const most = megabytes(limit)
  return (
    <p role="alert">
      <Trans>
        This archive is {archive} MB; an import may be at most {most} MB. Split it, or ask an
        administrator to raise the limit.
      </Trans>
    </p>
  )
}

const Refusal = ({ path, code }: { readonly path: string; readonly code: string }) => {
  const { t } = useLingui()
  const why: Readonly<Record<string, string>> = {
    unsafe_name: t`a name in it leaves the collection or cannot be a document’s`,
    symbolic_link: t`${path} is a symbolic link`,
    encrypted: t`${path} is encrypted`,
    compression: t`${path} is compressed in a way that is not supported`,
    not_markdown: t`${path} is not a markdown file`,
    duplicate_name: t`${path} has the same name as another file`,
    file_too_large: t`${path} is larger than 20 MB`,
    expands_too_much: t`${path} expands more than 100 times`,
    too_many_files: t`it holds more than 10,000 files`,
    overlapping_entries: t`its files overlap each other`,
  }
  const reason = why[code] ?? t`it is not an archive that can be read`
  return (
    <p role="alert">
      <Trans>The archive was refused and nothing was imported: {reason}.</Trans>
    </p>
  )
}

const Problem = ({ error, size }: { readonly error: unknown; readonly size: number }) => {
  if (!(error instanceof ApiError)) return <ErrorNotice error={error} />
  const [first] = error.violations
  if (error.code === 'import_too_large') return <TooLarge size={size} limit={first?.limit ?? 0} />
  if (error.status === 429)
    return (
      <p role="alert">
        <Trans>Too many imports from here in the last minute. Try again in a minute.</Trans>
      </p>
    )
  if (error.code === 'archive_refused' && first !== undefined)
    return <Refusal path={first.path} code={first.code} />
  return <ErrorNotice error={error} />
}

const Report = ({ result }: { readonly result: ImportResult }) => {
  const { t } = useLingui()
  const why: Readonly<Record<ImportResult['skipped'][number]['reason'], string>> = {
    name_taken: t`a document of that name is already there`,
    not_editable: t`you may not edit where it goes`,
    no_parent: t`the folder it is in matches no document`,
    front_matter: t`its front matter could not be read`,
  }
  const count = result.imported
  return (
    <output className="grid gap-1 text-[14px]">
      <span>
        <Trans>Documents imported: {count}.</Trans>
      </span>
      {result.skipped.length === 0 ? null : (
        <ul aria-label={t`Not imported`} className="grid list-disc gap-0.5 pl-5 text-muted">
          {result.skipped.map((each) => (
            <li key={each.path}>
              {each.path}: {why[each.reason]}
            </li>
          ))}
        </ul>
      )}
    </output>
  )
}

export const ArchiveActions = ({
  exportAddress,
  canImport,
  importLimit,
  importing,
  onImport,
  result,
  error,
}: ArchiveActionsProps) => {
  const [tooLarge, setTooLarge] = useState<number>()
  const [size, setSize] = useState(0)
  return (
    <section className="mt-4 grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* A plain link: the browser downloads the archive as it is written (decision-19 point 5). */}
        <a href={exportAddress} download className={action}>
          <Download size={16} aria-hidden />
          <Trans>Export</Trans>
        </a>
        {canImport ? (
          <FileTrigger
            acceptedFileTypes={[...archiveTypes]}
            onSelect={(files) => {
              const archive = files?.[0]
              if (archive === undefined) return
              setSize(archive.size)
              if (archive.size > importLimit) {
                setTooLarge(archive.size)
                return
              }
              setTooLarge(undefined)
              onImport(archive)
            }}
          >
            <Button className={action} isDisabled={importing}>
              <Upload size={16} aria-hidden />
              <Trans>Import an archive</Trans>
            </Button>
          </FileTrigger>
        ) : null}
      </div>
      {tooLarge === undefined ? null : <TooLarge size={tooLarge} limit={importLimit} />}
      {tooLarge === undefined && error !== undefined && error !== null ? (
        <Problem error={error} size={size} />
      ) : null}
      {tooLarge === undefined && result !== undefined ? <Report result={result} /> : null}
    </section>
  )
}
