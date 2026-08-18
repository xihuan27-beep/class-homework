import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

function isChinese(text: string): boolean {
  return /[一-鿿]/.test(text)
}

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json()
    if (!query) return NextResponse.json({ error: 'query required' }, { status: 400 })

    if (isChinese(query)) {
      return NextResponse.json({ is_chinese: true, translated_zh: query, pinyin: '' })
    }

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ is_chinese: false, translated_zh: query, pinyin: '' })
    }

    const openai = new OpenAI({ apiKey })
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a Shenzhen POI search assistant. Given a Korean or English query, extract the official Chinese POI name and Pinyin pronunciation for Shenzhen (深圳市). Be specific to Shenzhen locations. Return JSON only: {"translated_zh": "...", "pinyin": "..."}`,
        },
        { role: 'user', content: query },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 200,
    })

    const result = JSON.parse(completion.choices[0].message.content || '{}')
    return NextResponse.json({
      is_chinese: false,
      translated_zh: result.translated_zh || query,
      pinyin: result.pinyin || '',
    })
  } catch (e) {
    console.error('translate error', e)
    return NextResponse.json({ is_chinese: false, translated_zh: '', pinyin: '' }, { status: 200 })
  }
}
