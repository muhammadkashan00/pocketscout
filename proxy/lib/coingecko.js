// Thin CoinGecko API client. The key lives only in server env vars, never in the app.
const PLAN = (process.env.COINGECKO_PLAN || 'pro').toLowerCase()
const BASE = PLAN === 'demo' ? 'https://api.coingecko.com/api/v3' : 'https://pro-api.coingecko.com/api/v3'
const KEY_HEADER = PLAN === 'demo' ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key'

export const NETWORK = 'solana'

export class UpstreamError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export async function cg(path, { timeoutMs = 8000 } = {}) {
  const key = process.env.COINGECKO_API_KEY
  if (!key) throw new UpstreamError(500, 'COINGECKO_API_KEY is not configured on the proxy')

  const res = await fetch(`${BASE}${path}`, {
    headers: { accept: 'application/json', [KEY_HEADER]: key },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (res.status === 404) return null
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new UpstreamError(res.status === 429 ? 429 : 502, `CoinGecko ${res.status}: ${body.slice(0, 200)}`)
  }
  return res.json()
}
