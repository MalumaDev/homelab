// A member mentioned in the text opens their card when pressed (FR-E-15); a group's mention does not.
import { mentionedGroup } from '@homelab/editor-schema/mention'
import { Extension } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import type { ShowPerson } from '../person-card.tsx'

export const mentionCards = (show: ShowPerson) =>
  Extension.create({
    name: 'mentionCards',
    addProseMirrorPlugins: () => [
      new Plugin({
        props: {
          handleDOMEvents: {
            click: (_view, event) => {
              const mention =
                event.target instanceof Element
                  ? event.target.closest('[data-type="mention"]')
                  : null
              const id = mention?.getAttribute('data-id') ?? ''
              if (mention === null || id === '' || mentionedGroup(id) !== undefined) return false
              show(id, mention)
              return false
            },
          },
        },
      }),
    ],
  })
