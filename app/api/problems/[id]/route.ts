import { NextRequest, NextResponse } from 'next/server'
import { fetchProblemsByTag, fetchProblemDetail, parseProblemContent } from '@/lib/leetcode-api'

const SUPPORTED_TAGS = ['array', 'string', 'linked-list']

/**
 * Find a problem's titleSlug by its numeric frontend ID.
 * Searches across all supported tag categories.
 */
async function findSlugById(id: number): Promise<{ slug: string; category: string } | null> {
  const results = await Promise.allSettled(
    SUPPORTED_TAGS.map(tag => fetchProblemsByTag(tag, 100))
  )

  for (let i = 0; i < results.length; i++) {
    const r = results[i]
    if (r.status === 'rejected') continue
    const match = r.value.problems.find(p => parseInt(p.frontendQuestionId) === id)
    if (match) {
      const tag = SUPPORTED_TAGS[i]
      return {
        slug: match.titleSlug,
        category: tag.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      }
    }
  }
  return null
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params

  if (!rawId) {
    return NextResponse.json({ error: 'Missing problem ID' }, { status: 400 })
  }

  try {
    // Support both numeric ID and titleSlug
    const numericId = parseInt(rawId)
    let slug: string
    let category = ''

    if (!isNaN(numericId)) {
      const found = await findSlugById(numericId)
      if (!found) {
        return NextResponse.json({ error: 'Problem not found' }, { status: 404 })
      }
      slug = found.slug
      category = found.category
    } else {
      // rawId is already a slug
      slug = rawId
    }

    const detail = await fetchProblemDetail(slug)
    const { description, examples, constraints } = parseProblemContent(detail.content || '')

    const getSnippet = (langSlug: string) =>
      detail.codeSnippets?.find(s => s.langSlug === langSlug)?.code ?? ''

    const problem = {
      id: parseInt(detail.questionFrontendId),
      title: detail.title,
      titleSlug: detail.titleSlug,
      difficulty: detail.difficulty,
      category: category || detail.topicTags?.[0]?.name || '',
      status: 'unsolved' as const,
      description,
      examples,
      constraints,
      hints: detail.hints ?? [],
      cppTemplate: getSnippet('cpp'),
      javaTemplate: getSnippet('java'),
      pythonTemplate: getSnippet('python3'),
      testCases: [], // LeetCode doesn't expose test cases via public API
    }

    return NextResponse.json({ problem, success: true, source: 'leetcode' })
  } catch (error) {
    console.error('Error fetching problem:', error)
    return NextResponse.json(
      { error: 'Failed to fetch problem' },
      { status: 502 }
    )
  }
}
