// What members and agents write, with every emoji drawn by Twemoji so it looks the same on every device
// (FR-C-15, decision-20), the way Twemoji's own library and Mastodon do it: an image whose text is the
// emoji itself, so copying gives the character back and a screen reader names it; a drawing that does not
// load shows the character instead.
import { useState } from 'react'
import { emojiFile, emojiRuns } from '@homelab/editor-schema/emoji'

export const EmojiImage = ({
  emoji,
  src = emojiFile(emoji),
}: {
  readonly emoji: string
  readonly src?: string
}) => {
  const [failed, setFailed] = useState(false)
  if (failed) return emoji
  return (
    <img
      className="emoji mr-[0.05em] ml-[0.1em] inline h-[1em] w-[1em] align-[-0.1em]"
      draggable={false}
      alt={emoji}
      src={src}
      onError={() => {
        setFailed(true)
      }}
    />
  )
}

export const EmojiText = ({ text }: { readonly text: string }) => (
  <>
    {emojiRuns(text).map((run, index) =>
      run.emoji ? (
        // The same emoji may come twice; its place in the text tells them apart.
        // oxlint-disable-next-line react/no-array-index-key -- runs have no identity of their own
        <EmojiImage key={index} emoji={run.text} />
      ) : (
        run.text
      ),
    )}
  </>
)
