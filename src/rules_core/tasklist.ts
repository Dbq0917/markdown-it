// Convert GFM task list item markers (`[ ]`, `[x]` and `[X]`) at the start
// of bullet list items into checkbox tokens. Runs after every other core
// rule, so inline parsing (links, escapes, ...) and text joining are done.

import type StateCore from './state_core.ts'

// Marker is `[` + single space/x/X + `]`, followed by whitespace or end of
// content. A bracket pair glued to `(...)`, `[...]` or text is not a marker.
const TASK_MARKER_RE = /^\[[ xX]](?=\s|$)/

export default function tasklist (state: StateCore): void {
  const tokens = state.tokens

  // Type of the nearest currently open list, so ordered list items are
  // skipped even when nested inside a bullet list.
  const openLists: string[] = []

  for (let idx = 0; idx < tokens.length; idx++) {
    const token = tokens[idx]

    if (token.type === 'bullet_list_open' || token.type === 'ordered_list_open') {
      openLists.push(token.type)
      continue
    }

    if (token.type === 'bullet_list_close' || token.type === 'ordered_list_close') {
      openLists.pop()
      continue
    }

    if (token.type !== 'list_item_open' ||
        openLists[openLists.length - 1] !== 'bullet_list_open') {
      continue
    }

    const paragraphOpen = tokens[idx + 1]
    const inlineToken = tokens[idx + 2]

    if (!paragraphOpen || paragraphOpen.type !== 'paragraph_open') { continue }
    if (!inlineToken || inlineToken.type !== 'inline' || !inlineToken.children) { continue }

    // Check the raw inline source: escaped markers (`\[ ]`) keep the
    // backslash here even though child text tokens drop it.
    const match = TASK_MARKER_RE.exec(inlineToken.content)
    if (!match) { continue }

    const firstChild = inlineToken.children[0]
    if (!firstChild || firstChild.type !== 'text') { continue }

    const markerLength = match[0].length
    const checked = match[0].charAt(1) !== ' '

    token.attrJoin('class', 'task-list-item')

    const checkbox = new state.Token('task_checkbox', 'input', 0)
    checkbox.attrSet('type', 'checkbox')
    checkbox.attrSet('disabled', '')
    if (checked) {
      checkbox.attrSet('checked', '')
    }
    checkbox.level = firstChild.level

    firstChild.content = firstChild.content.slice(markerLength)
    inlineToken.content = inlineToken.content.slice(markerLength)
    inlineToken.children.unshift(checkbox)
  }
}
