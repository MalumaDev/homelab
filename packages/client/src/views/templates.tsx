// A collection's templates (FR-B-11, FR-B-12): listed apart from its documents, each opened in the editor like
// a document; made and deleted by whoever edits the collection. A template's page says what it is. Views.
import type { TemplateList } from '@homelab/contract/content'
import { Trans, useLingui } from '@lingui/react/macro'
import { LayoutTemplate } from 'lucide-react'
import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogTrigger,
  Form,
  Heading,
  Input,
  Label,
  Link,
  Modal,
  ModalOverlay,
  TextField,
} from 'react-aria-components'
import { ErrorNotice } from '../ui/feedback.tsx'
import { ItemIcon } from '../ui/item-icon.tsx'
import { EmojiText } from '../ui/emoji-text.tsx'
import { action, control, danger, secondary } from '../ui/styles.ts'

interface TemplatesProps {
  readonly templates: TemplateList['templates']
  // For whoever may edit the collection: a new template, by its title.
  readonly onCreate?: (title: string) => void
  readonly error?: unknown
}

export const Templates = ({ templates, onCreate, error }: TemplatesProps) => {
  const { t } = useLingui()
  const [title, setTitle] = useState('')
  return (
    <section aria-labelledby="templates" className="mt-10 grid gap-2">
      <h2 id="templates" className="mb-0">
        <Trans>Templates</Trans>
      </h2>
      {templates.length === 0 ? (
        <p className="text-[14px] text-muted">
          <Trans>No templates yet. A template is a document new ones can start from.</Trans>
        </p>
      ) : (
        <ul className="grid gap-1">
          {templates.map((template) => (
            <li key={template.id}>
              <Link
                href={`/documents/${encodeURIComponent(template.id)}`}
                className="inline-flex items-center gap-2 hover:underline"
              >
                <ItemIcon icon={template.icon} folder={false} size={16} />
                <EmojiText text={template.title} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {onCreate === undefined ? null : (
        <Form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (title.trim() === '') return
            onCreate(title.trim())
            setTitle('')
          }}
        >
          <TextField value={title} onChange={setTitle} isRequired className="grid gap-1">
            <Label className="text-[13px] font-semibold">{t`New template`}</Label>
            <Input className={`${control} w-64`} />
          </TextField>
          <Button type="submit" className={action}>
            <LayoutTemplate size={16} aria-hidden />
            <Trans>Create template</Trans>
          </Button>
        </Form>
      )}
      {error === undefined ? null : <ErrorNotice error={error} />}
    </section>
  )
}

// On a template's page: what it is, and, for whoever may edit it, deleting it, asked first: a template has
// no trash (FR-B-12).
export const TemplateNotice = ({
  title,
  onDelete,
}: {
  readonly title: string
  readonly onDelete?: () => void
}) => {
  const { t } = useLingui()
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-panel bg-sunken px-3 py-2 text-[14px] print:hidden">
      <LayoutTemplate size={16} aria-hidden />
      <span className="flex-1">
        <Trans>A template: new documents of this collection can start from it.</Trans>
      </span>
      {onDelete === undefined ? null : (
        <DialogTrigger>
          <Button className={secondary}>
            <Trans>Delete template</Trans>
          </Button>
          <ModalOverlay
            isDismissable
            className="fixed inset-0 z-30 grid place-items-center bg-ink/30 p-4"
          >
            <Modal className="w-full max-w-md rounded-panel border border-line bg-raised p-5 text-ink shadow-dialog">
              <Dialog role="alertdialog" className="grid gap-3 outline-none">
                {({ close }) => (
                  <>
                    <Heading slot="title" className="text-lg font-semibold">
                      {t`Delete the template ${title}?`}
                    </Heading>
                    <p className="text-[14px] text-muted">
                      <Trans>It is deleted at once. Documents made from it stay as they are.</Trans>
                    </p>
                    <div className="flex justify-end gap-2">
                      <Button onPress={close} className={secondary}>
                        <Trans>Cancel</Trans>
                      </Button>
                      <Button
                        onPress={() => {
                          close()
                          onDelete()
                        }}
                        className={danger}
                      >
                        <Trans>Delete</Trans>
                      </Button>
                    </div>
                  </>
                )}
              </Dialog>
            </Modal>
          </ModalOverlay>
        </DialogTrigger>
      )}
    </div>
  )
}
