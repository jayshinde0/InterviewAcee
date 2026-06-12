import { NextRequest, NextResponse } from 'next/server'
import { fetchProblemsByTag } from '@/lib/leetcode-api'

const SUPPORTED_TAGS = ['array', 'string', 'linked-list']

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const tag = searchParams.get('tag')

  try {
    if (tag) {
      // Single tag requested
      const { problems } = await fetchProblemsByTag(tag, 50)
      const formatted = problems.map(p => ({
        id: parseInt(p.frontendQuestionId),
        title: p.title,
        titleSlug: p.titleSlug,
        category: tag.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        difficulty: p.difficulty,
        status: 'unsolved' as const,
      }))
      return NextResponse.json({ problems: formatted, success: true, source: 'leetcode' })
    }

    // No tag — fetch all supported categories
    const results = await Promise.allSettled(
      SUPPORTED_TAGS.map(t => fetchProblemsByTag(t, 50))
    )

    const problems = results.flatMap((r, i) => {
      if (r.status === 'rejected') return []
      const tag = SUPPORTED_TAGS[i]
      return r.value.problems.map(p => ({
        id: parseInt(p.frontendQuestionId),
        title: p.title,
        titleSlug: p.titleSlug,
        category: tag.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        difficulty: p.difficulty,
        status: 'unsolved' as const,
      }))
    })

    return NextResponse.json({ problems, success: true, source: 'leetcode' })
  } catch (error) {
    console.error('Error fetching problems:', error)
    return NextResponse.json(
      { error: 'Failed to fetch problems' },
      { status: 502 }
    )
  }
}
