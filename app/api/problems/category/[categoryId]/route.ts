import { NextRequest, NextResponse } from 'next/server'
import { fetchProblemsByTag } from '@/lib/leetcode-api'

// Map our URL category slugs to LeetCode tag slugs
const CATEGORY_TO_TAG: Record<string, string> = {
  'array':            'array',
  'arrays':           'array',
  'string':           'string',
  'strings':          'string',
  'linked-list':      'linked-list',
  'linked-lists':     'linked-list',
  'hash-table':       'hash-table',
  'hash-tables':      'hash-table',
  'math':             'math',
  'sorting':          'sorting',
  'binary-search':    'binary-search',
  'bit-manipulation': 'bit-manipulation',
  'matrix':           'matrix',
  'tree':             'tree',
  'trees':            'tree',
  'two-pointers':     'two-pointers',
  'binary-tree':      'binary-tree',
  'stack':            'stack',
  'sliding-window':   'sliding-window',
}

// Map tag slug to display name
const TAG_TO_NAME: Record<string, string> = {
  'array':            'Array',
  'string':           'String',
  'linked-list':      'Linked List',
  'hash-table':       'Hash Table',
  'math':             'Math',
  'sorting':          'Sorting',
  'binary-search':    'Binary Search',
  'bit-manipulation': 'Bit Manipulation',
  'matrix':           'Matrix',
  'tree':             'Tree',
  'two-pointers':     'Two Pointers',
  'binary-tree':      'Binary Tree',
  'stack':            'Stack',
  'sliding-window':   'Sliding Window',
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ categoryId: string }> }
) {
  const { categoryId } = await params

  if (!categoryId) {
    return NextResponse.json({ error: 'Missing category ID' }, { status: 400 })
  }

  const lcTag = CATEGORY_TO_TAG[categoryId.toLowerCase()] ?? categoryId
  const categoryName = TAG_TO_NAME[lcTag] ?? lcTag.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())

  try {
    const { problems, total } = await fetchProblemsByTag(lcTag, 50)

    const formatted = problems.map(p => ({
      id: parseInt(p.frontendQuestionId),
      title: p.title,
      titleSlug: p.titleSlug,
      category: categoryName,
      difficulty: p.difficulty,
      status: 'unsolved' as const,
      acRate: Math.round(p.acRate),
    }))

    return NextResponse.json({ problems: formatted, total, success: true, source: 'leetcode' })
  } catch (error) {
    console.error('LeetCode category fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch problems from LeetCode', problems: [], total: 0 },
      { status: 502 }
    )
  }
}
