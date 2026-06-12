import { NextRequest, NextResponse } from 'next/server'
import { fetchProblemsByTag } from '@/lib/leetcode-api'

// Map our category slugs to LeetCode tag slugs
const CATEGORY_TAG_MAP: Record<string, string> = {
  'array':            'array',
  'string':           'string',
  'linked-list':      'linked-list',
  'hash-table':       'hash-table',
  'math':             'math',
  'sorting':          'sorting',
  'binary-search':    'binary-search',
  'bit-manipulation': 'bit-manipulation',
  'matrix':           'matrix',
  'tree':             'tree',
  'two-pointers':     'two-pointers',
  'binary-tree':      'binary-tree',
  'stack':            'stack',
  'sliding-window':   'sliding-window',
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const tag = searchParams.get('tag') || 'array'
  const limit = parseInt(searchParams.get('limit') || '50')
  const skip = parseInt(searchParams.get('skip') || '0')

  const lcTag = CATEGORY_TAG_MAP[tag] ?? tag

  try {
    const { total, problems } = await fetchProblemsByTag(lcTag, limit, skip)

    const formatted = problems.map((p, index) => ({
      id: parseInt(p.frontendQuestionId),
      title: p.title,
      titleSlug: p.titleSlug,
      category: tag.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      difficulty: p.difficulty,
      status: 'unsolved' as const,
      acRate: Math.round(p.acRate),
    }))

    return NextResponse.json({ problems: formatted, total, success: true })
  } catch (error) {
    console.error('LeetCode API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch problems from LeetCode', problems: [], total: 0 },
      { status: 502 }
    )
  }
}
