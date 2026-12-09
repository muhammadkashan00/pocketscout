import Constants from 'expo-constants'

// The app never holds a CoinGecko key: every request goes through our own proxy (see /proxy).
export const PROXY_URL: string = (Constants.expoConfig?.extra?.proxyUrl as string | undefined)?.replace(/\/$/, '') ?? ''

export type RiskLevel = 'low' | 'caution' | 'high'
export type ReasonKind = 'good' | 'warn' | 'bad'

export interface TokenReport {
  address: string
  name: string | null
  symbol: string | null
  imageUrl: string | null
  coingeckoId: string | null
  priceUsd: number | null
  fdvUsd: number | null
  marketCapUsd: number | null
  liquidityUsd: number | null
  volume24hUsd: number | null
  topPool: {
    address: string
    name: string
    createdAt: string | null
    ageHours: number | null
    reserveUsd: number | null
    buys24h: number | null
    sells24h: number | null
    buyers24h: number | null
    sellers24h: number | null
    priceChange: { h1: number | null; h6: number | null; h24: number | null }
  } | null
  security: {
    mintAuthority: 'yes' | 'no' | 'unknown'
    freezeAuthority: 'yes' | 'no' | 'unknown'
    honeypot: 'yes' | 'no' | 'unknown'
    devHoldingPct: number | null
    gtScore: number | null
    gtVerified: boolean
  }
  holders: { count: number | null; top10Pct: number | null }
  links: { website: string | null; twitter: string | null }
  verdict: { score: number; level: RiskLevel; reasons: { kind: ReasonKind; text: string; source: string }[] }
  generatedAt: string
}

export interface TrendingItem {
  pool: string
  name: string
  address: string
  symbol: string | null
  imageUrl: string | null
  priceUsd: number
  change24h: number | null
  liquidityUsd: number
}

export type PriceMap = Record<string, { usd: number; change24h: number | null }>

async function get<T>(path: string): Promise<T> {
  if (!PROXY_URL) throw new Error('Proxy URL is not configured (app.json > expo.extra.proxyUrl).')
  const res = await fetch(`${PROXY_URL}${path}`, { headers: { accept: 'application/json' } })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body?.error ?? `Request failed (${res.status})`)
  return body as T
}

export const fetchReport = (address: string) => get<TokenReport>(`/api/scan?address=${encodeURIComponent(address)}`)
export const fetchTrending = () => get<{ items: TrendingItem[] }>('/api/trending').then((r) => r.items)
export const fetchPrices = (addresses: string[]) =>
  get<{ prices: PriceMap }>(`/api/prices?addresses=${addresses.map(encodeURIComponent).join(',')}`).then(
    (r) => r.prices,
  )
