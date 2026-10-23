import OpenAI from 'openai'

type Provider = 'openai' | 'groq'

export function getAiConfig() {
  const provider = (process.env.AI_PROVIDER || (process.env.GROQ_API_KEY ? 'groq' : 'openai')) as Provider
  if (provider !== 'openai' && provider !== 'groq') return null

  const apiKey = provider === 'groq' ? process.env.GROQ_API_KEY : process.env.OPENAI_API_KEY
  if (!apiKey) return null

  const client = new OpenAI({
    apiKey,
    ...(provider === 'groq' ? { baseURL: 'https://api.groq.com/openai/v1' } : {}),
  })
  const model = process.env.AI_MODEL || (provider === 'groq' ? 'openai/gpt-oss-120b' : process.env.OPENAI_MODEL || 'gpt-4.1-mini')

  return { client, model }
}
