import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  )
}

export async function GET() {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('places')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const supabase = getSupabase()
  const body = await req.json()
  const { amap_id, _check_only, ...rest } = body

  if (amap_id) {
    const { data: existing } = await supabase
      .from('places')
      .select('id')
      .eq('amap_id', amap_id)
      .single()

    if (existing) {
      return NextResponse.json({ duplicate: true, id: existing.id }, { status: 200 })
    }
  }

  if (_check_only) {
    return NextResponse.json({ duplicate: false })
  }

  const { data, error } = await supabase
    .from('places')
    .insert([{ amap_id, ...rest }])
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
