// The member's tokens for agents (FR-G-10, FR-G-22): each by name, what it may do and when it was last used; one
// made with read access unless it is chosen to write, mentions only for one that writes and off unless chosen, and
// a date after which it is refused if the member gives one; the token shown once, when made, beside where an agent
// uses it; one revoked after saying it stops working. A view: the container reads and saves.
import type { NewToken, TokenSummary } from '@homelab/contract/tokens'
import { Trans, useLingui } from '@lingui/react/macro'
import { Bot, Plus } from 'lucide-react'
import { useId, useState } from 'react'
import {
  Button,
  CheckboxButton,
  CheckboxField,
  Form,
  Input,
  Label,
  RadioGroup,
  TextField,
} from 'react-aria-components'
import { AccessDialog } from './access/access-dialogs.tsx'
import { Choice } from './credentials.tsx'
import { shortDate } from './sharing-data.ts'
import {
  accessOf,
  agentAddresses,
  fields,
  noAutofill,
  reads,
  tokenFrom,
  writes,
  type Access,
} from './tokens-data.ts'
import { control, danger, primary, secondary, tableCell, tableHead } from '../ui/styles.ts'

export interface TokensProps {
  readonly tokens: readonly TokenSummary[]
  // The token just made, shown until dismissed; the system never gives it again.
  readonly made?: (TokenSummary & { readonly token: string }) | undefined
  // This system's address, where an agent finds the MCP server and the command-line client.
  readonly address: string
  readonly onMake: (token: NewToken) => void
  readonly onRevoke: (id: string) => void
  readonly onDismiss: () => void
  // The desktop app's local mode: agents reach it only on this computer, while the app is open (FR-G-24).
  readonly local?: boolean
}

export const Tokens = ({
  tokens,
  made,
  address,
  onMake,
  onRevoke,
  onDismiss,
  local = false,
}: TokensProps) => {
  const { t, i18n } = useLingui()
  const [making, setMaking] = useState(false)
  const [access, setAccess] = useState<Access>(reads)
  const [mentions, setMentions] = useState(false)
  const [revoking, setRevoking] = useState<TokenSummary>()
  const ids = { until: useId(), shown: useId() }
  const [mcp, client, skill] = agentAddresses(address)
  return (
    <section className="grid gap-4">
      <div>
        <h1 className="mb-1 flex items-center gap-2">
          <Bot size={22} aria-hidden />
          <Trans>Your agent tokens</Trans>
        </h1>
        <p className="m-0 text-muted">
          <Trans>
            An agent with one of your tokens reads, and if you allow it writes, only what you may.
            What it changes is shown as the agent, acting for you.
          </Trans>
        </p>
        {local ? (
          <p className="m-0 mt-1 text-muted">
            <Trans>
              Agents on this computer reach it at <span className="font-mono">{address}</span>, only
              while the app is open.
            </Trans>
          </p>
        ) : null}
      </div>
      {made === undefined ? null : (
        <div className="grid max-w-xl gap-3 rounded-panel border border-accent p-4">
          <h2 className="m-0 text-[16px]">
            <Trans>Token “{made.name}” made</Trans>
          </h2>
          <label htmlFor={ids.shown} className="sr-only">
            {t`The token “${made.name}”`}
          </label>
          <input
            id={ids.shown}
            readOnly
            value={made.token}
            className={`${control} font-mono text-[12px]`}
            onFocus={(event) => {
              event.currentTarget.select()
            }}
          />
          <p className="m-0 text-[13px]">
            <Trans>Copy it now: it is not shown again, here or anywhere.</Trans>
          </p>
          <dl className="m-0 grid gap-1 text-[13px]">
            <dt className="text-muted">
              <Trans>MCP server, with the token as its bearer</Trans>
            </dt>
            <dd className="m-0 font-mono [overflow-wrap:anywhere]">{mcp}</dd>
            <dt className="text-muted">
              <Trans>Command-line client and its skill, with the token in HOMELAB_TOKEN</Trans>
            </dt>
            <dd className="m-0 font-mono [overflow-wrap:anywhere]">{client}</dd>
            <dd className="m-0 font-mono [overflow-wrap:anywhere]">{skill}</dd>
          </dl>
          <div>
            <Button className={primary} onPress={onDismiss}>
              <Trans>Done</Trans>
            </Button>
          </div>
        </div>
      )}
      {tokens.length === 0 ? (
        <p className="m-0">
          <Trans>You have no token yet.</Trans>
        </p>
      ) : (
        <section
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolled sideways at phone width, so reachable by keyboard (WCAG 2.1.1), as the audit's table is
          tabIndex={0}
          aria-label={t`Your agent tokens`}
          className="overflow-x-auto"
        >
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr>
                <th scope="col" className={tableHead}>
                  <Trans>Name</Trans>
                </th>
                <th scope="col" className={tableHead}>
                  <Trans>Last used</Trans>
                </th>
                <th scope="col" className={tableHead}>
                  <Trans>Refused after</Trans>
                </th>
                <th scope="col" className={tableHead} aria-label={t`Actions`} />
              </tr>
            </thead>
            <tbody>
              {tokens.map((token) => (
                <tr key={token.id}>
                  <td className={tableCell}>
                    <div className="font-semibold">{token.name}</div>
                    <div className="text-[13px] text-muted">
                      {token.access === writes ? (
                        <Trans>Reads and writes</Trans>
                      ) : (
                        <Trans>Only reads</Trans>
                      )}
                      {token.mentions ? (
                        <>
                          {' · '}
                          <Trans>may mention members</Trans>
                        </>
                      ) : null}
                    </div>
                  </td>
                  <td className={tableCell}>
                    {token.lastUsedAt === null ? (
                      <Trans>Never</Trans>
                    ) : (
                      shortDate(token.lastUsedAt, i18n.locale)
                    )}
                  </td>
                  <td className={tableCell}>
                    {token.expiresAt === null ? '—' : shortDate(token.expiresAt, i18n.locale)}
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    <Button
                      className={danger}
                      onPress={() => {
                        setRevoking(token)
                      }}
                      aria-label={t`Revoke ${token.name}`}
                    >
                      <Trans>Revoke</Trans>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {making ? (
        <Form
          className="grid max-w-xl gap-3 rounded-panel border border-line p-4"
          onSubmit={(event) => {
            event.preventDefault()
            onMake(tokenFrom(new FormData(event.currentTarget), access, mentions))
            setMaking(false)
            setAccess(reads)
            setMentions(false)
          }}
        >
          <h2 className="m-0 text-[16px]">
            <Trans>Make a token</Trans>
          </h2>
          <TextField name={fields.name} isRequired maxLength={100} className="grid gap-1">
            <Label>
              <Trans>Name</Trans>
            </Label>
            <Input className={control} autoComplete={noAutofill} />
          </TextField>
          <RadioGroup
            value={access}
            onChange={(value) => {
              setAccess(accessOf(value))
            }}
            className="grid gap-1"
          >
            <Label>
              <Trans>Its agent</Trans>
            </Label>
            <div className="flex flex-wrap gap-4">
              <Choice value={reads}>
                <Trans>Only reads</Trans>
              </Choice>
              <Choice value={writes}>
                <Trans>Reads and writes</Trans>
              </Choice>
            </div>
          </RadioGroup>
          {access === writes ? (
            <CheckboxField isSelected={mentions} onChange={setMentions}>
              <CheckboxButton className="group flex items-center gap-2 text-[14px]">
                <span
                  aria-hidden
                  className="grid size-4 shrink-0 place-items-center rounded-[3px] border border-control group-data-selected:bg-accent group-data-focus-visible:ring-2 group-data-focus-visible:ring-accent"
                />
                <Trans>May mention members, who are then told</Trans>
              </CheckboxButton>
            </CheckboxField>
          ) : null}
          <div className="grid gap-1">
            <label htmlFor={ids.until} className="text-[14px]">
              <Trans>Refused after (optional)</Trans>
            </label>
            <input id={ids.until} name={fields.until} type="date" className={`${control} w-44`} />
          </div>
          <div className="flex gap-2">
            <Button
              className={secondary}
              onPress={() => {
                setMaking(false)
              }}
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button type="submit" className={primary}>
              <Trans>Make the token</Trans>
            </Button>
          </div>
        </Form>
      ) : (
        <div>
          <Button
            className={primary}
            onPress={() => {
              setMaking(true)
            }}
          >
            <Plus size={16} aria-hidden />
            <Trans>Make a token</Trans>
          </Button>
        </div>
      )}
      <AccessDialog
        heading={revoking === undefined ? '' : t`Revoke “${revoking.name}”?`}
        isOpen={revoking !== undefined}
        onClose={() => {
          setRevoking(undefined)
        }}
      >
        <p className="m-0">
          <Trans>An agent using it stops working at once; your other tokens go on working.</Trans>
        </p>
        <div className="flex gap-2">
          <Button
            className={secondary}
            onPress={() => {
              setRevoking(undefined)
            }}
          >
            <Trans>Cancel</Trans>
          </Button>
          <Button
            className={danger}
            onPress={() => {
              if (revoking !== undefined) onRevoke(revoking.id)
              setRevoking(undefined)
            }}
          >
            <Trans>Revoke</Trans>
          </Button>
        </div>
      </AccessDialog>
    </section>
  )
}
