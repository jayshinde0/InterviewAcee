/**
 * LeetCode GraphQL API helpers (server-side only)
 * Endpoint: https://leetcode.com/graphql
 */

const LEETCODE_GRAPHQL = 'https://leetcode.com/graphql'

const headers = {
  'Content-Type': 'application/json',
  'Referer': 'https://leetcode.com',
  'User-Agent': 'Mozilla/5.0',
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LCProblemListItem {
  frontendQuestionId: string
  title: string
  titleSlug: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  topicTags: { name: string; slug: string }[]
  paidOnly: boolean
  acRate: number
}

export interface LCProblemDetail {
  questionId: string
  questionFrontendId: string
  title: string
  titleSlug: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  content: string          // HTML
  topicTags: { name: string; slug: string }[]
  exampleTestcases: string
  hints: string[]
  codeSnippets: { lang: string; langSlug: string; code: string }[]
}

// ─── Queries ──────────────────────────────────────────────────────────────────

const PROBLEM_LIST_QUERY = `
  query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
    problemsetQuestionList: questionList(
      categorySlug: $categorySlug
      limit: $limit
      skip: $skip
      filters: $filters
    ) {
      total: totalNum
      questions: data {
        frontendQuestionId: questionFrontendId
        title
        titleSlug
        difficulty
        paidOnly: isPaidOnly
        acRate
        topicTags { name slug }
      }
    }
  }
`

const PROBLEM_DETAIL_QUERY = `
  query questionData($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      questionId
      questionFrontendId
      title
      titleSlug
      difficulty
      content
      topicTags { name slug }
      exampleTestcases
      hints
      codeSnippets { lang langSlug code }
    }
  }
`

// ─── API calls ────────────────────────────────────────────────────────────────

async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(LEETCODE_GRAPHQL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 3600 }, // cache 1 hour
  })

  if (!res.ok) {
    throw new Error(`LeetCode GraphQL error: ${res.status} ${res.statusText}`)
  }

  const json = await res.json()
  if (json.errors) {
    throw new Error(`LeetCode GraphQL errors: ${JSON.stringify(json.errors)}`)
  }
  return json.data as T
}

/**
 * Fetch problems filtered by a topic tag slug (e.g. "array", "string", "linked-list")
 * Returns up to `limit` free problems.
 */
export async function fetchProblemsByTag(
  tagSlug: string,
  limit = 100,
  skip = 0
): Promise<{ total: number; problems: LCProblemListItem[] }> {
  const data = await gql<{
    problemsetQuestionList: { total: number; questions: LCProblemListItem[] }
  }>(PROBLEM_LIST_QUERY, {
    categorySlug: '',
    limit,
    skip,
    filters: { tags: [tagSlug] },
  })

  const all = data.problemsetQuestionList.questions
  // Filter out paid-only problems
  const free = all.filter(q => !q.paidOnly)

  return { total: data.problemsetQuestionList.total, problems: free }
}

/**
 * Fetch full problem detail by titleSlug (e.g. "two-sum")
 */
export async function fetchProblemDetail(titleSlug: string): Promise<LCProblemDetail> {
  const data = await gql<{ question: LCProblemDetail }>(PROBLEM_DETAIL_QUERY, { titleSlug })
  return data.question
}

/**
 * Strip HTML tags from LeetCode content and extract examples + constraints.
 * Returns plain-text description, examples array, and constraints array.
 */
export function parseProblemContent(html: string): {
  description: string
  examples: { input: string; output: string; explanation?: string }[]
  constraints: string[]
} {
  // Remove HTML tags
  const text = html
    .replace(/<pre>([\s\S]*?)<\/pre>/gi, (_, inner) => `\n__PRE__${inner}__ENDPRE__\n`)
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  // Split into sections
  const exampleBlocks: { input: string; output: string; explanation?: string }[] = []
  const preMatches = [...html.matchAll(/<pre>([\s\S]*?)<\/pre>/gi)]

  for (const match of preMatches) {
    const raw = match[1]
      .replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      .trim()

    const inputMatch = raw.match(/Input:\s*([\s\S]+?)(?=Output:|$)/i)
    const outputMatch = raw.match(/Output:\s*([\s\S]+?)(?=Explanation:|$)/i)
    const explanationMatch = raw.match(/Explanation:\s*([\s\S]+)/i)

    if (inputMatch && outputMatch) {
      exampleBlocks.push({
        input: inputMatch[1].trim(),
        output: outputMatch[1].trim(),
        explanation: explanationMatch?.[1]?.trim(),
      })
    }
  }

  // Extract constraints section
  const constraintsMatch = html.match(/Constraints?:[\s\S]*?<ul>([\s\S]*?)<\/ul>/i)
  const constraints: string[] = []
  if (constraintsMatch) {
    const items = [...constraintsMatch[1].matchAll(/<li>([\s\S]*?)<\/li>/gi)]
    for (const item of items) {
      const c = item[1]
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
        .replace(/&nbsp;/g, ' ')
        .trim()
      if (c) constraints.push(c)
    }
  }

  // Description = everything before "Example 1"
  const descriptionRaw = text.split(/Example\s*1/i)[0].trim()

  return { description: descriptionRaw, examples: exampleBlocks, constraints }
}
