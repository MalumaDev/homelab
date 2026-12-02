// A document's title: 1 to 100 characters; once fewer than 20 are left the field says how many, and a
// longer title is refused with the limit stated (FR-B-18).
import { documentTitleLimit } from '@homelab/contract/limits'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { useState } from 'react'
import { FieldError, Input, Label, Text, TextField } from 'react-aria-components'
import { control } from './styles.ts'

export const TitleField = ({
  defaultValue = '',
  required = true,
  placeholder,
}: {
  readonly defaultValue?: string
  readonly required?: boolean
  // In a row of the tree: the label kept for assistive technology, the field saying what it adds.
  readonly placeholder?: string
}) => {
  const { t } = useLingui()
  const [title, setTitle] = useState(defaultValue)
  const left = documentTitleLimit - title.trim().length
  return (
    <TextField
      name="title"
      isRequired={required}
      value={title}
      onChange={setTitle}
      // Checked as the member types, so the field and the form agree at once.
      isInvalid={left < 0}
      className="grid min-w-0 flex-1 basis-64 gap-1 sm:max-w-sm"
    >
      <Label className={placeholder === undefined ? undefined : 'sr-only'}>
        <Trans>Title</Trans>
      </Label>
      <Input className={control} {...(placeholder === undefined ? {} : { placeholder })} />
      {left >= 0 && left < 20 ? (
        <Text slot="description" className="text-[13px] text-muted">
          <Plural value={left} one="# character left" other="# characters left" />
        </Text>
      ) : null}
      <FieldError className="text-[13px] text-danger">
        {({ validationErrors }) =>
          left < 0 ? t`At most ${documentTitleLimit} characters.` : validationErrors.join(' ')
        }
      </FieldError>
    </TextField>
  )
}
