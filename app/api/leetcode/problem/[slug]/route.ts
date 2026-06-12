import { NextRequest, NextResponse } from 'next/server'
import { fetchProblemDetail, parseProblemContent } from '@/lib/leetcode-api'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  if (!slug) {
    return NextResponse.json({ error: 'Missing slug' }, { status: 400 })
  }

  try {
    const detail = await fetchProblemDetail(slug)

    const { description, examples, constraints } = parseProblemContent(detail.content || '')

    // Extract code templates for supported languages
    const getSnippet = (langSlug: string) =>
      detail.codeSnippets?.find(s => s.langSlug === langSlug)?.code ?? ''

    const problem = {
      id: parseInt(detail.questionFrontendId),
      title: detail.title,
      titleSlug: detail.titleSlug,
      difficulty: detail.difficulty,
      category: detail.topicTags?.[0]?.name ?? '',
      status: 'unsolved' as const,
      description,
      examples,
      constraints,
      hints: detail.hints ?? [],
      cppTemplate: getSnippet('cpp'),
      javaTemplate: getSnippet('java'),
      pythonTemplate: getSnippet('python3'),
    }

    return NextResponse.json({ problem, success: true })
  } catch (error) {
    console.error('LeetCode problem detail error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch problem from LeetCode' },
      { status: 502 }
    )
  }
}
