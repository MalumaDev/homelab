// What members and agents write, with every emoji drawn by Twemoji so it looks the same on every device
// (FR-C-15, decision-20). The character stays in the text, transparent over its drawing: it selects, copies
// and is read aloud as itself.
import { emojiRuns, emojiStyle } from './emoji-data.ts'

export const EmojiText = ({ text }: { readonly text: string }) => (
  <>
    {emojiRuns(text).map((run, index) =>
      run.emoji ? (
        <span
          // The same run may repeat; its place in the text keeps it apart.
          // oxlint-disable-next-line react/no-array-index-key -- runs have no identity of their own
          key={index}
          data-emoji=""
          className="inline-block h-[1.15em] w-[1.15em] bg-contain bg-center bg-no-repeat align-[-0.2em] leading-none text-transparent"
          style={emojiStyle(run.text)}
        >
          {run.text}
        </span>
      ) : (
        run.text
      ),
    )}
  </>
)
