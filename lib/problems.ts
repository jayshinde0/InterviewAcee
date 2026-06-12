// ─── Types ────────────────────────────────────────────────────────────────────

export type Problem = {
  id: number
  title: string
  titleSlug?: string
  category: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  status: 'unsolved' | 'solved'
  description?: string
  examples?: Array<{
    input: string
    output: string
    explanation?: string
  }>
  constraints?: string[]
  testCases?: Array<{ input: any; output: any }>
  hints?: string[]
  javaTemplate?: string
  pythonTemplate?: string
  cppTemplate?: string
  hint?: string
  acRate?: number
}

export type Category = {
  id: string
  name: string
  problems: Problem[]
}

export type TestResult = {
  caseNumber: number
  passed: boolean
  expected: any
  actual: any
  input: any
}

// ─── Slug helpers ─────────────────────────────────────────────────────────────

export function toSlug(category: string): string {
  return category.toLowerCase().replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-')
}

export function fromSlug(slug: string): string {
  return slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
}

// ─── Supported categories ─────────────────────────────────────────────────────

export const SUPPORTED_CATEGORIES = [
  { id: 'array',              name: 'Array',              tag: 'array' },
  { id: 'string',             name: 'String',             tag: 'string' },
  { id: 'linked-list',        name: 'Linked List',        tag: 'linked-list' },
  { id: 'hash-table',         name: 'Hash Table',         tag: 'hash-table' },
  { id: 'math',               name: 'Math',               tag: 'math' },
  { id: 'sorting',            name: 'Sorting',            tag: 'sorting' },
  { id: 'binary-search',      name: 'Binary Search',      tag: 'binary-search' },
  { id: 'bit-manipulation',   name: 'Bit Manipulation',   tag: 'bit-manipulation' },
  { id: 'matrix',             name: 'Matrix',             tag: 'matrix' },
  { id: 'tree',               name: 'Tree',               tag: 'tree' },
  { id: 'two-pointers',       name: 'Two Pointers',       tag: 'two-pointers' },
  { id: 'binary-tree',        name: 'Binary Tree',        tag: 'binary-tree' },
  { id: 'stack',              name: 'Stack',              tag: 'stack' },
  { id: 'sliding-window',     name: 'Sliding Window',     tag: 'sliding-window' },
]

// ─── Client-side API fetchers ─────────────────────────────────────────────────

/** Fetch problems for a category from our API (which proxies LeetCode) */
export async function fetchProblemsByCategory(categoryId: string): Promise<Problem[]> {
  const res = await fetch(`/api/problems/category/${categoryId}`)
  if (!res.ok) return []
  const data = await res.json()
  return data.problems ?? []
}

/** Fetch all categories with their problem lists */
export async function fetchAllCategories(): Promise<Category[]> {
  const results = await Promise.allSettled(
    SUPPORTED_CATEGORIES.map(async cat => {
      const problems = await fetchProblemsByCategory(cat.id)
      return { id: cat.id, name: cat.name, problems } as Category
    })
  )
  return results
    .filter((r): r is PromiseFulfilledResult<Category> => r.status === 'fulfilled')
    .map(r => r.value)
}

// ─── Filter helpers ───────────────────────────────────────────────────────────

export function filterProblemsByDifficulty(problems: Problem[], difficulty: string): Problem[] {
  if (difficulty === 'All') return problems
  return problems.filter(p => p.difficulty.toLowerCase() === difficulty.toLowerCase())
}

// ─── Local progress (localStorage) ───────────────────────────────────────────

export function getUserProgress(): Record<number, 'Unsolved' | 'In-progress' | 'Solved'> {
  if (typeof window === 'undefined') return {}
  const stored = localStorage.getItem('userProgress')
  const raw = stored ? JSON.parse(stored) : {}

  const result: Record<number, 'Unsolved' | 'In-progress' | 'Solved'> = {}
  for (const [key, value] of Object.entries(raw)) {
    const id = parseInt(key)
    if (typeof value === 'boolean') {
      result[id] = value ? 'Solved' : 'In-progress'
    } else {
      result[id] = value as 'Unsolved' | 'In-progress' | 'Solved'
    }
  }
  return result
}

export function updateUserProgress(
  problemId: number,
  status: 'Unsolved' | 'In-progress' | 'Solved'
) {
  if (typeof window === 'undefined') return
  const progress = getUserProgress()
  progress[problemId] = status
  localStorage.setItem('userProgress', JSON.stringify(progress))
}

// ─── Streak helpers ───────────────────────────────────────────────────────────

export function getStreakData() {
  if (typeof window === 'undefined') {
    return { currentStreak: 0, maxStreak: 0, lastSolvedDate: null, totalActiveDays: 0, submissionsThisYear: 0 }
  }
  const raw = localStorage.getItem('coding-streak')
  if (!raw) return { currentStreak: 0, maxStreak: 0, lastSolvedDate: null, totalActiveDays: 0, submissionsThisYear: 0 }
  const data = JSON.parse(raw)
  return {
    currentStreak: data.currentStreak || 0,
    maxStreak: data.maxStreak || 0,
    lastSolvedDate: data.lastSolvedDate,
    totalActiveDays: data.totalActiveDays || 0,
    submissionsThisYear: data.submissionsThisYear || 0,
  }
}

export function updateStreak() {
  if (typeof window === 'undefined') return getStreakData()
  const today = new Date().toDateString()
  const data = getStreakData()
  if (data.lastSolvedDate === today) return data

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const newStreak = data.lastSolvedDate === yesterday.toDateString() ? data.currentStreak + 1 : 1

  const updated = {
    currentStreak: newStreak,
    maxStreak: Math.max(newStreak, data.maxStreak),
    lastSolvedDate: today,
    totalActiveDays: data.totalActiveDays + 1,
    submissionsThisYear: data.submissionsThisYear + 1,
  }
  localStorage.setItem('coding-streak', JSON.stringify(updated))
  return updated
}

// ─── Legacy sync stubs (kept for backward compat, now no-ops) ─────────────────
// These used to read from JSON files. Pages should use fetchProblemsByCategory instead.

export function getCategories(): Category[] { return [] }
export function getAllProblems(): Problem[] { return [] }
export function getProblemsByCategory(_categoryId: string): Problem[] { return [] }
export function getProblemById(_id: number): Problem | undefined { return undefined }
export function getCategoryStats(): any[] { return [] }
export function getOverallStats() { return { total: 0, solved: 0, inProgress: 0, completionRate: 0 } }
