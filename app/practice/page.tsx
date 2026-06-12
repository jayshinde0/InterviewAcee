"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Clock, Star, Target, CheckCircle, Search } from "lucide-react"
import Link from "next/link"
import { DashboardLayout } from "@/components/dashboard-layout"
import { fetchAllCategories, getUserProgress, SUPPORTED_CATEGORIES } from "@/lib/problems"
import { useState, useMemo, useEffect } from "react"
import { useProgress } from "@/hooks/use-progress"

interface CategoryStat {
  id: string
  name: string
  total: number
  solved: number
  inProgress: number
  easy: number
  medium: number
  hard: number
}

export default function PracticeOverviewPage() {
  const { stats: progressStats } = useProgress()
  const [categoryStats, setCategoryStats] = useState<CategoryStat[]>([])
  const [totalProblems, setTotalProblems] = useState(0)
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const categories = await fetchAllCategories()
        const progress = getUserProgress()

        const stats: CategoryStat[] = categories.map(cat => {
          const problems = cat.problems
          return {
            id: cat.id,
            name: cat.name,
            total: problems.length,
            solved: problems.filter(p => progress[p.id] === 'Solved').length,
            inProgress: problems.filter(p => progress[p.id] === 'In-progress').length,
            easy: problems.filter(p => p.difficulty === 'Easy').length,
            medium: problems.filter(p => p.difficulty === 'Medium').length,
            hard: problems.filter(p => p.difficulty === 'Hard').length,
          }
        })

        setCategoryStats(stats)
        setTotalProblems(stats.reduce((sum, s) => sum + s.total, 0))
      } catch (err) {
        console.error('Error loading categories:', err)
        // Fallback: show supported categories with 0 counts
        setCategoryStats(
          SUPPORTED_CATEGORIES.map(c => ({
            id: c.id, name: c.name,
            total: 0, solved: 0, inProgress: 0,
            easy: 0, medium: 0, hard: 0,
          }))
        )
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const solved = progressStats?.coding_problems_solved ?? 0
  const attempted = progressStats?.coding_problems_attempted ?? 0
  const inProgress = Math.max(0, attempted - solved)
  const completionRate = totalProblems > 0 ? Math.round((solved / totalProblems) * 100) : 0

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categoryStats
    return categoryStats.filter(c =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [categoryStats, searchQuery])

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Coding Practice</h1>
          <p className="text-muted-foreground mt-2">Sharpen your coding skills with our interactive problems</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Problems Solved</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{solved} / {totalProblems}</div>
              <p className="text-xs text-muted-foreground">Great pace! Keep going.</p>
              <Progress value={completionRate} className="mt-2" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">In Progress</CardTitle>
              <Clock className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inProgress}</div>
              <p className="text-xs text-muted-foreground">Problems being worked on</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
              <Target className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{completionRate}%</div>
              <p className="text-xs text-muted-foreground">Overall progress</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Problems</CardTitle>
              <Star className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalProblems}</div>
              <p className="text-xs text-muted-foreground">Available to solve</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Categories Grid */}
        <Card>
          <CardHeader>
            <CardTitle>Categories</CardTitle>
            <CardDescription>Choose a topic to start practicing</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filteredCategories.map((category) => (
                  <Link key={category.id} href={`/practice/category/${category.id}`}>
                    <div className="flex flex-col rounded-lg border p-4 hover:bg-accent transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">{category.name}</h3>
                        <Badge variant="secondary">{category.total}</Badge>
                      </div>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <div className="flex justify-between">
                          <span>Solved:</span>
                          <span className="text-green-500">{category.solved}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>In Progress:</span>
                          <span className="text-blue-500">{category.inProgress}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span>Easy: {category.easy}</span>
                          <span>Medium: {category.medium}</span>
                          <span>Hard: {category.hard}</span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <Progress
                          value={category.total > 0 ? (category.solved / category.total) * 100 : 0}
                          className="h-2"
                        />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
