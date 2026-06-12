"use client"

import { useParams } from "next/navigation"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, Clock, Play, ArrowLeft, RotateCcw, Sparkles } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { getProblemById, updateUserProgress, getUserProgress } from "@/lib/problems"
import { Problem } from "@/lib/problems"
import Link from "next/link"
import { CodeEditor } from "@/components/code-editor"
import { useAuth } from "@/contexts/auth-context"
import { useProgress } from "@/hooks/use-progress"

export default function ProblemDetailPage() {
  const params = useParams<{ id: string }>()
  const id = Number(params?.id)
  const [language, setLanguage] = useState<"java" | "python" | "cpp">("cpp")
  const [code, setCode] = useState<string>("")
  const [isRunning, setIsRunning] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [userProgress, setUserProgress] = useState<Record<number, "Unsolved" | "In-progress" | "Solved">>({})
  const [isMounted, setIsMounted] = useState(false)
  const [stdin, setStdin] = useState("")
  const [runOutput, setRunOutput] = useState<{ output: string; overview: string } | null>(null)
  const { user } = useAuth()
  const { refreshStats } = useProgress()

  // Run code via Gemini AI acting as a compiler
  const handleRunCode = async () => {
    if (!code.trim() || !problem) return
    setIsRunning(true)
    setRunOutput(null)
    try {
      const problemStatement = [
        problem.description || '',
        ...(problem.examples?.map(e => `Input: ${e.input}\nOutput: ${e.output}`) ?? []),
        ...(problem.constraints?.length ? ['Constraints:', ...problem.constraints] : []),
      ].join('\n')

      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'code_execution',
          data: { problemStatement, code, language, input: stdin },
        }),
      })
      const data = await res.json()
      const result = data.result ?? {}
      setRunOutput({
        output: result.output ?? 'No output',
        overview: result.overview ?? '',
      })
    } catch (err) {
      setRunOutput({ output: String(err), overview: '' })
    } finally {
      setIsRunning(false)
    }
  }

  useEffect(() => {
    setIsMounted(true)
    fetchProblemFromMongoDB()
    setUserProgress(getUserProgress())
  }, [id])

  useEffect(() => {
    if (problem) {
      setCode(getDefaultTemplate(problem, language))
    }
  }, [problem, language])

  const fetchProblemFromMongoDB = async () => {
    try {
      const response = await fetch(`/api/problems/${id}`)
      if (response.ok) {
        const data = await response.json()
        setProblem(data.problem)
      } else {
        // Fallback to local data if MongoDB fetch fails
        const problemData = getProblemById(id)
        if (problemData) {
          setProblem(problemData)
        }
      }
    } catch (error) {
      console.error('Error fetching problem from MongoDB:', error)
      // Fallback to local data
      const problemData = getProblemById(id)
      if (problemData) {
        setProblem(problemData)
      }
    }
  }

  const getDefaultTemplate = (problem: Problem, lang: string): string => {
    // Use LeetCode-provided templates if available
    if (lang === 'cpp' && problem.cppTemplate) return problem.cppTemplate
    if (lang === 'java' && problem.javaTemplate) return problem.javaTemplate
    if (lang === 'python' && problem.pythonTemplate) return problem.pythonTemplate

    // Generic fallback
    switch (lang) {
      case 'java':
        return `class Solution {\n    public void solve() {\n        \n    }\n}`
      case 'python':
        return `class Solution:\n    def solve(self):\n        pass`
      default:
        return `class Solution {\npublic:\n    void solve() {\n        \n    }\n};`
    }
  }

  const getFileExtension = (lang: string) => {
    switch (lang) {
      case "java":
        return "java"
      case "python":
        return "py"
      case "cpp":
        return "cpp"
      default:
        return "txt"
    }
  }


  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[#1e1e1e] text-white">
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
            <div>Loading...</div>
          </div>
        </div>
      </div>
    )
  }

  if (!problem) {
    return (
      <div className="min-h-screen bg-[#1e1e1e] text-white">
        <div className="p-6">Problem not found.</div>
      </div>
    )
  }

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage as "java" | "python" | "cpp")
  }

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[#1e1e1e] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
          <div>Loading...</div>
        </div>
      </div>
    )
  }

  if (!problem) {
    return (
      <div className="min-h-screen bg-[#1e1e1e] text-white">
        <div className="p-6">Problem not found.</div>
      </div>
    )
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Easy":
        return "bg-emerald-500/15 text-emerald-400"
      case "Medium":
        return "bg-amber-500/15 text-amber-400"
      case "Hard":
        return "bg-rose-500/15 text-rose-400"
      default:
        return "bg-gray-500/15 text-gray-400"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Solved":
        return "bg-green-500/15 text-green-400"
      case "In-progress":
        return "bg-blue-500/15 text-blue-400"
      default:
        return "bg-gray-500/15 text-gray-400"
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/practice/category/${problem.category?.toLowerCase().replace(/\s+/g, '-') || 'array'}`}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to {problem.category || 'Practice'}
              </Link>
            </Button>
            {problem.titleSlug && (
              <a
                href={`https://leetcode.com/problems/${problem.titleSlug}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-muted-foreground hover:text-foreground underline"
              >
                View on LeetCode ↗
              </a>
            )}
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-semibold">{problem.title}</h1>
              <Badge variant="secondary" className={getDifficultyColor(problem.difficulty)}>
                {problem.difficulty}
              </Badge>
              <Checkbox 
                checked={userProgress[problem.id] === "Solved"}
                disabled
                className="pointer-events-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-60px)]">
        {/* Left Panel - Problem Description */}
        <div className="w-1/2 bg-card border-r border-border overflow-hidden">
          <div className="h-full overflow-y-auto p-6">
            <div className="space-y-6">
              {/* Problem Description */}
              <div className="space-y-3">
                <h2 className="text-xl font-semibold">Problem Description</h2>
                <div className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                  {problem.description || "Problem description not available."}
                </div>
              </div>
              
              {/* Examples */}
              {problem.examples && problem.examples.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-base">Examples:</h3>
                  {problem.examples.map((example, index) => (
                    <div key={index} className="space-y-3">
                      <h4 className="font-medium text-sm text-muted-foreground">Example {index + 1}:</h4>
                      <div className="bg-muted/30 rounded-lg p-4 space-y-3 border">
                        <div>
                          <span className="text-sm font-medium text-muted-foreground">Input: </span>
                          <div className="mt-1">
                            <code className="text-sm bg-background text-green-600 px-2 py-1 rounded border font-mono">{example.input}</code>
                          </div>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-muted-foreground">Output: </span>
                          <div className="mt-1">
                            <code className="text-sm bg-background text-blue-600 px-2 py-1 rounded border font-mono">{example.output}</code>
                          </div>
                        </div>
                        {example.explanation && (
                          <div>
                            <span className="text-sm font-medium text-muted-foreground">Explanation: </span>
                            <div className="mt-1 text-sm text-muted-foreground">
                              {example.explanation}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Constraints */}
              {problem.constraints && problem.constraints.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-base">Constraints:</h3>
                  <div className="space-y-2">
                    {problem.constraints.map((constraint, index) => (
                      <div key={index} className="text-sm text-muted-foreground flex items-start">
                        <span className="text-muted-foreground/60 mr-2">•</span>
                        <span>{constraint}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Panel - Code Editor */}
        <div className="w-1/2 bg-[#1e1e1e] flex flex-col">
          {/* Editor Header */}
          <div className="bg-[#2d2d30] border-b border-[#3e3e42] px-4 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-300">Solution.{getFileExtension(language)}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCode(getDefaultTemplate(problem, language))}
                  className="text-gray-400 hover:text-white hover:bg-[#3e3e42] h-6 px-2"
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  Reset
                </Button>
              </div>
              <Select value={language} onValueChange={handleLanguageChange}>
                <SelectTrigger className="w-32 bg-[#3c3c3c] border-[#3e3e42] text-white">
                  <SelectValue placeholder="Language" />
                </SelectTrigger>
                <SelectContent className="bg-[#2d2d30] border-[#3e3e42]">
                  <SelectItem value="java" className="text-white hover:bg-[#3e3e42]">Java</SelectItem>
                  <SelectItem value="python" className="text-white hover:bg-[#3e3e42]">Python</SelectItem>
                  <SelectItem value="cpp" className="text-white hover:bg-[#3e3e42]">C++</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Code Editor */}
          <div className="flex-1">
            <CodeEditor
              value={code}
              onChange={setCode}
              language={language}
              height="100%"
              theme="vs-dark"
            />
          </div>
          
          {/* Bottom Panel - Input + Controls + Output */}
          <div className="bg-[#252526] border-t border-[#3e3e42] p-4 space-y-3">
            {/* stdin input */}
            <div className="space-y-1">
              <label className="text-xs text-gray-400">Input (stdin)</label>
              <Textarea
                value={stdin}
                onChange={e => setStdin(e.target.value)}
                placeholder="Enter input for your program..."
                className="bg-[#1e1e1e] border-[#3e3e42] text-gray-200 text-xs font-mono resize-none h-20 placeholder:text-gray-600"
              />
            </div>

            {/* Run button */}
            <Button
              onClick={handleRunCode}
              disabled={isRunning}
              size="sm"
              className="bg-[#0e639c] hover:bg-[#1177bb] text-white border-none"
            >
              {isRunning ? (
                <><Clock className="w-4 h-4 mr-2 animate-spin" />Running...</>
              ) : (
                <><Sparkles className="w-4 h-4 mr-2" />Run Code on AI</>
              )}
            </Button>

            {/* Output */}
            {runOutput && (
              <div className="space-y-3">
                {/* Raw output */}
                <div className="space-y-1">
                  <p className="text-xs text-gray-400">Output</p>
                  <pre className="bg-[#1e1e1e] border border-[#3e3e42] rounded p-3 text-xs text-gray-200 font-mono whitespace-pre-wrap overflow-x-auto">
                    {runOutput.output}
                  </pre>
                </div>

                {/* Overview */}
                {runOutput.overview && (
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> AI Overview
                    </p>
                    <div className="bg-[#1e1e1e] border border-[#3e3e42] rounded p-3 text-xs text-gray-300 leading-relaxed">
                      {runOutput.overview}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}