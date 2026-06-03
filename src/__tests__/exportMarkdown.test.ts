import { describe, it, expect } from 'vitest'
import { exportToMarkdown } from '@/lib/exportMarkdown'
import type { Task, Scope } from '@/types'

const noDetail = () => ''

function scope(partial: Partial<Scope> & { id: string }): Scope {
  return { name: '', risky: false, blockedBy: [], ...partial }
}

describe('exportToMarkdown', () => {
  it('starts with the Kickoff title', () => {
    const md = exportToMarkdown([], [scope({ id: 's1', name: 'A' })], noDetail)
    expect(md.startsWith('# Kickoff\n')).toBe(true)
  })

  it('renders scopes as numbered ## headings in order', () => {
    const scopes = [scope({ id: 's1', name: 'First' }), scope({ id: 's2', name: 'Second' })]
    const md = exportToMarkdown([], scopes, noDetail)
    expect(md).toContain('## 1. First')
    expect(md).toContain('## 2. Second')
    expect(md.indexOf('## 1. First')).toBeLessThan(md.indexOf('## 2. Second'))
  })

  it('titles an unnamed scope as "Untitled scope"', () => {
    const tasks: Task[] = [{ id: 't1', text: 'do thing', scopeId: 's1' }]
    const md = exportToMarkdown(tasks, [scope({ id: 's1', name: '' })], noDetail)
    expect(md).toContain('## 1. Untitled scope')
  })

  it('marks risky scopes', () => {
    const md = exportToMarkdown([], [scope({ id: 's1', name: 'Engine', risky: true })], noDetail)
    expect(md).toContain('## 1. Engine ⚑ *(risky)*')
  })

  it('renders a Blocked by line resolving ids to names', () => {
    const scopes = [
      scope({ id: 's1', name: 'Frame' }),
      scope({ id: 's2', name: 'Engine', blockedBy: ['s1'] }),
    ]
    const md = exportToMarkdown([], scopes, noDetail)
    expect(md).toContain('*Blocked by: Frame*')
  })

  it('omits the Blocked by line when there are no blockers', () => {
    const md = exportToMarkdown([], [scope({ id: 's1', name: 'Frame' })], noDetail)
    expect(md).not.toContain('Blocked by')
  })

  it('renders tasks as checklist items in order', () => {
    const tasks: Task[] = [
      { id: 't1', text: 'First task', scopeId: 's1' },
      { id: 't2', text: 'Second task', scopeId: 's1' },
    ]
    const md = exportToMarkdown(tasks, [scope({ id: 's1', name: 'A' })], noDetail)
    expect(md).toContain('- [ ] First task')
    expect(md).toContain('- [ ] Second task')
    expect(md.indexOf('First task')).toBeLessThan(md.indexOf('Second task'))
  })

  it('renders task detail as an indented blockquote', () => {
    const tasks: Task[] = [{ id: 't1', text: 'Build it', scopeId: 's1' }]
    const getDetail = (id: string) => (id === 't1' ? '## Notes\n\nDo the thing.' : '')
    const md = exportToMarkdown(tasks, [scope({ id: 's1', name: 'A' })], getDetail)
    expect(md).toContain('  > ## Notes')
    expect(md).toContain('  >')
    expect(md).toContain('  > Do the thing.')
  })

  it('does not render a blockquote when detail is empty', () => {
    const tasks: Task[] = [{ id: 't1', text: 'Build it', scopeId: 's1' }]
    const md = exportToMarkdown(tasks, [scope({ id: 's1', name: 'A' })], noDetail)
    expect(md).not.toContain('>')
  })

  it('renders an Unsorted section for dump tasks', () => {
    const tasks: Task[] = [{ id: 't1', text: 'Loose end', scopeId: null }]
    const md = exportToMarkdown(tasks, [scope({ id: 's1', name: 'A' })], noDetail)
    expect(md).toContain('## Unsorted')
    expect(md).toContain('- [ ] Loose end')
  })

  it('omits the Unsorted section when there are no dump tasks', () => {
    const tasks: Task[] = [{ id: 't1', text: 'In scope', scopeId: 's1' }]
    const md = exportToMarkdown(tasks, [scope({ id: 's1', name: 'A' })], noDetail)
    expect(md).not.toContain('Unsorted')
  })

  it('skips empty scopes and keeps numbering contiguous', () => {
    const scopes = [
      scope({ id: 's1', name: 'Real' }),
      scope({ id: 's2', name: '' }), // empty: no name, no tasks
      scope({ id: 's3', name: 'Also real' }),
    ]
    const tasks: Task[] = [
      { id: 't1', text: 'a', scopeId: 's1' },
      { id: 't3', text: 'b', scopeId: 's3' },
    ]
    const md = exportToMarkdown(tasks, scopes, noDetail)
    expect(md).toContain('## 1. Real')
    expect(md).toContain('## 2. Also real')
    expect(md).not.toContain('Untitled scope')
  })

  it('keeps a named but empty scope', () => {
    const md = exportToMarkdown([], [scope({ id: 's1', name: 'Named empty' })], noDetail)
    expect(md).toContain('## 1. Named empty')
  })
})
