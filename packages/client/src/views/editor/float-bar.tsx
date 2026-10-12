// The bar that floats over a selection, as in the agreed prototype: bold, italic, underline, strike-through,
// code, link and highlight; colour, superscript, subscript, alignment and indent under More (FR-C-01). A view
// over the editor it is given.
import type { Editor } from '@tiptap/core'
import { useLingui } from '@lingui/react/macro'
import {
  Bold,
  Code,
  Ellipsis,
  Highlighter,
  Italic,
  Link as LinkIcon,
  Strikethrough,
  Underline,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogTrigger,
  Form,
  Input,
  Label,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  TextField,
} from 'react-aria-components'
import { barButton, control, floating, menuItem } from '../../ui/styles.ts'
import {
  applyFormat,
  formatIds,
  isLink,
  linkAddress,
  setLinkTo,
  markIds,
  toggleMark,
  type FormatId,
  type MarkId,
} from './blocks.ts'

interface FloatBarProps {
  readonly editor: Editor
  readonly at: { readonly left: number; readonly top: number }
}

const icons: Readonly<Record<MarkId, LucideIcon>> = {
  bold: Bold,
  italic: Italic,
  underline: Underline,
  strike: Strikethrough,
  code: Code,
  highlight: Highlighter,
}

const LinkField = ({ editor }: { readonly editor: Editor }) => {
  const { t } = useLingui()
  const [href, setHref] = useState('')
  return (
    <DialogTrigger
      onOpenChange={(open) => {
        if (open) setHref(linkAddress(editor))
      }}
    >
      <Button aria-label={t`Link`} aria-pressed={isLink(editor)} className={barButton}>
        <LinkIcon size={16} aria-hidden />
      </Button>
      <Popover className="rounded-panel border border-line bg-raised p-3 shadow-raise">
        <Dialog aria-label={t`Link`} className="outline-none">
          {({ close }) => (
            <Form
              onSubmit={(event) => {
                event.preventDefault()
                setLinkTo(editor, href)
                close()
              }}
            >
              <TextField value={href} onChange={setHref} className="grid gap-1">
                <Label className="text-[13px] font-semibold">{t`Link address`}</Label>
                <Input className={`${control} w-64`} />
              </TextField>
            </Form>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  )
}

export const FloatBar = ({ editor, at }: FloatBarProps) => {
  const { t } = useLingui()
  const markNames: Readonly<Record<MarkId, string>> = {
    bold: t`Bold`,
    italic: t`Italic`,
    underline: t`Underline`,
    strike: t`Strike-through`,
    code: t`Code`,
    highlight: t`Highlight`,
  }
  const formatNames: Readonly<Record<FormatId, string>> = {
    'colour-red': t`Red text`,
    'colour-orange': t`Orange text`,
    'colour-green': t`Green text`,
    'colour-blue': t`Blue text`,
    'colour-purple': t`Purple text`,
    'colour-none': t`Default colour`,
    superscript: t`Superscript`,
    subscript: t`Subscript`,
    left: t`Left`,
    center: t`Centre`,
    right: t`Right`,
    justify: t`Justify`,
    indent: t`Indent`,
    outdent: t`Outdent`,
  }
  const mark = (id: MarkId) => {
    const Icon = icons[id]
    return (
      <Button
        key={id}
        aria-label={markNames[id]}
        aria-pressed={editor.isActive(id)}
        onPress={() => {
          toggleMark(editor, id)
        }}
        className={barButton}
      >
        <Icon size={16} aria-hidden />
      </Button>
    )
  }
  return (
    <div role="toolbar" aria-label={t`Formatting`} className={floating} style={at}>
      {markIds.filter((id) => id !== 'highlight').map(mark)}
      <LinkField editor={editor} />
      {markIds.filter((id) => id === 'highlight').map(mark)}
      <MenuTrigger>
        <Button aria-label={t`More formatting`} className={barButton}>
          <Ellipsis size={16} aria-hidden />
        </Button>
        <Popover className="rounded-panel border border-line bg-raised p-1 shadow-raise">
          <Menu
            aria-label={t`More formatting`}
            onAction={(id) => {
              const chosen = formatIds.find((each) => each === id)
              if (chosen !== undefined) applyFormat(editor, chosen)
            }}
            className="grid min-w-44 text-[14px] outline-none"
          >
            {formatIds.map((id) => (
              <MenuItem key={id} id={id} className={menuItem}>
                {formatNames[id]}
              </MenuItem>
            ))}
          </Menu>
        </Popover>
      </MenuTrigger>
    </div>
  )
}
