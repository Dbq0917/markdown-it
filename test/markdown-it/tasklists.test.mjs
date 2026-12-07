import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { generateTests } from '../helpers.mjs'
import markdownit from '../../src/index.ts'

describe('task lists', function () {
  const md = markdownit()

  generateTests(
    fileURLToPath(new URL('../fixtures/markdown-it/tasklists.txt', import.meta.url)),
    md
  )

  it('renders a valid self-closing input with xhtmlOut', function () {
    const xhtml = markdownit({ xhtmlOut: true })

    assert.strictEqual(
      xhtml.render('- [x] done\n'),
      '<ul>\n' +
      '<li class="task-list-item"><input type="checkbox" disabled="" checked="" /> done</li>\n' +
      '</ul>\n'
    )
  })

  it('does not leak raw markup when html is disabled', function () {
    const safe = markdownit({ html: false })
    const output = safe.render('- [x] done\n- [ ] todo\n')

    assert.ok(output.includes('<input type="checkbox"'))
    assert.ok(!output.includes('[x]'))
    assert.ok(!output.includes('[ ]'))
    assert.ok(!output.includes('&lt;input'))
  })

  it('stays enabled in commonmark and zero presets', function () {
    assert.strictEqual(
      markdownit('commonmark').render('- [X] done\n'),
      '<ul>\n' +
      '<li class="task-list-item"><input type="checkbox" disabled="" checked="" /> done</li>\n' +
      '</ul>\n'
    )

    const zero = markdownit('zero').enable(['inline', 'list', 'paragraph'])
    assert.ok(zero.render('- [ ] z\n').includes('type="checkbox"'))
  })

  it('produces a checkbox token plus an item class only', function () {
    const tokens = md.parse('- [x] done\n', {})
    const itemOpen = tokens.find(t => t.type === 'list_item_open')
    const inline = tokens.find(t => t.type === 'inline')
    const checkbox = inline.children[0]

    assert.strictEqual(itemOpen.attrGet('class'), 'task-list-item')
    assert.strictEqual(checkbox.type, 'task_checkbox')
    assert.strictEqual(checkbox.tag, 'input')
    assert.strictEqual(checkbox.nesting, 0)
    assert.deepStrictEqual(checkbox.attrs, [
      ['type', 'checkbox'],
      ['disabled', ''],
      ['checked', '']
    ])
    assert.strictEqual(inline.content, ' done')
    assert.strictEqual(inline.children[1].content, ' done')
  })

  it('is the last rule of the default core chain', function () {
    const names = md.core.ruler.__rules__.filter(r => r.enabled).map(r => r.name)

    assert.strictEqual(names[names.length - 1], 'tasklist')
    assert.strictEqual(names[names.length - 2], 'text_join')
  })

  it('can be disabled, leaving the document untouched', function () {
    const plain = markdownit().disable('tasklist')

    assert.strictEqual(
      plain.render('- [x] done\n'),
      '<ul>\n<li>[x] done</li>\n</ul>\n'
    )
  })
})
