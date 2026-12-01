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
  MessageSquare,
  Strikethrough,
  Underline,
  type LucideIcon,
} from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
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
  ToggleButton,
} from 'react-aria-components'
import { barButton, control, dockedOnPhone, floating, menuItem, quiet } from '../../ui/styles.ts'
import {
  applyFormat,
  describeImage,
  selectedImage,
  formatIds,
  isLink,
  linkAddress,
  setLinkTo,
  markIds,
  markKeys,
  offersFormat,
  offersMark,
  toggleMark,
  type FormatId,
  type MarkId,
} from './blocks.ts'

interface FloatBarProps {
  readonly editor: Editor
  readonly at: { readonly left: number; readonly top: number }
  readonly onCover?: (attachmentId: string) => void
  // A comment on the selection (FR-E-01): a reader's only button.
  readonly onComment?: () => void
}

// A button's tip, shown on hover: what it does and its keys. Not its name, which `aria-label` gives.
const Tip = ({ text }: { readonly text: string }) => (
  <span title={text} className="absolute inset-0" />
)

// A bar over the selection, kept inside the window: moved left as far as it would pass the right edge, 8 px from it;
// on a phone docked at the bottom instead.
const Floating = ({
  label,
  at,
  wide,
  onEscape,
  children,
}: {
  readonly label: string
  readonly at: FloatBarProps['at']
  readonly wide?: boolean
  // Escape there goes back to the text (the toolbar pattern of WAI-ARIA's practices).
  readonly onEscape: () => void
  readonly children: ReactNode
}) => {
  const bar = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState(0)
  useLayoutEffect(() => {
    const width = bar.current?.offsetWidth ?? 0
    setOver(Math.max(0, at.left + width + 8 - window.innerWidth))
  }, [at.left])
  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label={label}
      data-floating
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onEscape()
      }}
      className={`${floating} ${wide === true ? 'gap-1.5 px-2' : ''} ${dockedOnPhone}`}
      style={{ left: Math.max(8, at.left - over), top: at.top }}
    >
      {children}
    </div>
  )
}

// An image's bar: its description, asked for as soon as it is in but never required; or decorative, with no
// description to read (WCAG 1.1.1); and, where the document's cover may be set, this image as the cover.
const ImageBar = ({
  editor,
  at,
  onCover,
  image,
}: FloatBarProps & { readonly image: { readonly id: string; readonly alt: string | null } }) => {
  const { t } = useLingui()
  const [text, setText] = useState(image.alt ?? '')
  const [decorative, setDecorative] = useState(image.alt === '')
  return (
    <Floating
      label={t`Image`}
      at={at}
      wide
      onEscape={() => {
        editor.commands.focus()
      }}
    >
      <Form
        onSubmit={(event) => {
          event.preventDefault()
          describeImage(editor, text.trim() === '' ? null : text.trim())
        }}
      >
        <TextField
          value={text}
          onChange={setText}
          onBlur={() => {
            if (text.trim() !== (image.alt ?? ''))
              describeImage(editor, text.trim() === '' ? null : text.trim())
          }}
          isDisabled={decorative}
          aria-label={t`Image description`}
        >
          <Input placeholder={t`Describe the image`} className={`${control} w-56`} />
        </TextField>
      </Form>
      <ToggleButton
        isSelected={decorative}
        onChange={(chosen) => {
          setText('')
          setDecorative(chosen)
          describeImage(editor, chosen ? '' : null)
        }}
        className={`${quiet} aria-pressed:bg-selection`}
      >
        {t`Decorative`}
      </ToggleButton>
      {onCover === undefined ? null : (
        <Button
          onPress={() => {
            onCover(image.id)
          }}
          className={quiet}
        >
          {t`Use as cover`}
        </Button>
      )}
    </Floating>
  )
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

const CommentButton = ({ onComment }: { readonly onComment: () => void }) => {
  const { t } = useLingui()
  return (
    <Button aria-label={t`Comment`} onPress={onComment} className={barButton}>
      <MessageSquare size={16} aria-hidden />
    </Button>
  )
}

export const FloatBar = ({ editor, at, onCover, onComment }: FloatBarProps) => {
  const { t } = useLingui()
  const image = selectedImage(editor)
  if (!editor.isEditable)
    return onComment === undefined ? null : (
      <Floating
        label={t`Selection`}
        at={at}
        onEscape={() => {
          editor.commands.focus()
        }}
      >
        <CommentButton onComment={onComment} />
      </Floating>
    )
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
  const marks = markIds.filter((id) => offersMark(editor, id))
  const formats = formatIds.filter((id) => offersFormat(editor, id))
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
        <Tip text={t`${markNames[id]} (${markKeys[id]})`} />
        <Icon size={16} aria-hidden />
      </Button>
    )
  }
  if (image !== undefined)
    return (
      <ImageBar
        key={image.id}
        editor={editor}
        at={at}
        image={image}
        {...(onCover === undefined ? {} : { onCover })}
      />
    )
  return (
    <Floating
      label={t`Formatting`}
      at={at}
      onEscape={() => {
        editor.commands.focus()
      }}
    >
      {marks.filter((id) => id !== 'highlight').map(mark)}
      <LinkField editor={editor} />
      {marks.filter((id) => id === 'highlight').map(mark)}
      {onComment === undefined ? null : <CommentButton onComment={onComment} />}
      {formats.length === 0 ? null : (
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
              {formats.map((id) => (
                <MenuItem key={id} id={id} className={menuItem}>
                  {formatNames[id]}
                </MenuItem>
              ))}
            </Menu>
          </Popover>
        </MenuTrigger>
      )}
    </Floating>
  )
}
