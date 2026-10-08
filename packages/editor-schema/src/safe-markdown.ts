// Overrides for what Tiptap's own markdown loses (decision-21): a code block holding a fence (tiptap#8341),
// and a link whose address holds brackets or spaces, or whose title holds quotes.
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import { Link } from '@tiptap/extension-link'

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

// Its text, inside a fence longer than any run of backticks in it (CommonMark).
export const FencedCodeBlock = CodeBlockLowlight.extend({
  renderMarkdown: (node) => {
    const body = (node.content ?? []).map((child) => textOf(child.text)).join('')
    const longest = Math.max(0, ...(body.match(/`+/g) ?? []).map((run) => run.length))
    const fence = '`'.repeat(Math.max(3, longest + 1))
    return `${fence}${textOf(node.attrs?.['language'])}\n${body}\n${fence}`
  },
})

// The address between angle brackets where it needs them, and the title's quotes escaped (CommonMark).
export const SafeLink = Link.extend({
  renderMarkdown: (node, helpers) => {
    const href = textOf(node.attrs?.['href']).replaceAll(/[<>\n]/g, encodeURIComponent)
    // Angle brackets only where the address needs them, so most links read as usual.
    const address = /[\s()]/.test(href) ? `<${href}>` : href
    const title = textOf(node.attrs?.['title'])
    const titled = title === '' ? '' : ` "${title.replaceAll(/["\\]/g, '\\$&')}"`
    return `[${helpers.renderChildren(node)}](${address}${titled})`
  },
})
