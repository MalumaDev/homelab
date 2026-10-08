// The About page: the product and the third-party works it shows, with the credit their licences ask for
// (decision-20 point 5). A view.
import { Trans } from '@lingui/react/macro'

// Twemoji's credit, as CC BY 4.0 asks: the creator, the licence, and that nothing was changed.
export const TwemojiCredit = () => (
  <Trans>
    Emoji graphics:{' '}
    <a className="underline" href="https://github.com/jdecked/twemoji">
      Twemoji
    </a>
    , by Twitter, Inc. and other contributors, licensed under{' '}
    <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">
      CC BY 4.0
    </a>
    . Unmodified.
  </Trans>
)

export const About = () => (
  <article className="grid max-w-prose gap-3">
    <h1>
      <Trans>About</Trans>
    </h1>
    <p>
      <Trans>
        A knowledge base for your team: nested documents, shared by group, with their history.
      </Trans>
    </p>
    <h2>
      <Trans>Third-party works</Trans>
    </h2>
    <ul className="grid list-disc gap-1 pl-5">
      <li>
        <TwemojiCredit />
      </li>
      <li>
        <Trans>
          Emoji names:{' '}
          <a className="underline" href="https://github.com/milesj/emojibase">
            emojibase-data
          </a>{' '}
          (MIT), from the{' '}
          <a className="underline" href="https://cldr.unicode.org/">
            Unicode CLDR
          </a>{' '}
          data (Unicode License v3).
        </Trans>
      </li>
      <li>
        <Trans>
          Icons:{' '}
          <a className="underline" href="https://lucide.dev/">
            Lucide
          </a>{' '}
          (ISC).
        </Trans>
      </li>
    </ul>
  </article>
)
