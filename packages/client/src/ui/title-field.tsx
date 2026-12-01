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
}: {
  readonly defaultValue?: string
  readonly required?: boolean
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
      className="grid gap-1"
    >
      <Label>
        <Trans>Title</Trans>
      </Label>
      <Input className={control} />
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
