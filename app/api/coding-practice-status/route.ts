import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/dbConnect'
import { validateSession } from '@/lib/auth'

const COLLECTION = 'coding-practice-status'

// GET /api/coding-practice-status — fetch all solved slugs for the current user
export async function GET(request: NextRequest) {
  const sessionToken = request.cookies.get('session')?.value
  if (!sessionToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await validateSession(sessionToken)
  if (!user) return NextResponse.json({ error: 'Invalid session' }, { status: 401 })

  const db = await getDatabase()
  const doc = await db.collection(COLLECTION).findOne({ userId: user._id!.toString() })

  return NextResponse.json({ solvedSlugs: doc?.solvedSlugs ?? [] })
}

// POST /api/coding-practice-status — mark a problem as solved
export async function POST(request: NextRequest) {
  const sessionToken = request.cookies.get('session')?.value
  if (!sessionToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await validateSession(sessionToken)
  if (!user) return NextResponse.json({ error: 'Invalid session' }, { status: 401 })

  const { slug, problemId, title } = await request.json()
  if (!slug) return NextResponse.json({ error: 'slug is required' }, { status: 400 })

  const db = await getDatabase()
  const userId = user._id!.toString()

  await db.collection(COLLECTION).updateOne(
    { userId },
    {
      $addToSet: {
        solvedSlugs: {
          slug,
          problemId: problemId ?? null,
          title: title ?? null,
          solvedAt: new Date(),
        },
      },
      $set: { updatedAt: new Date() },
      $setOnInsert: { userId, createdAt: new Date() },
    },
    { upsert: true }
  )

  return NextResponse.json({ success: true })
}
