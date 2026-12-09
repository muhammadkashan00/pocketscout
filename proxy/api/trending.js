import { cg, NETWORK } from '../lib/coingecko.js'
import { handle, send } from '../lib/http.js'

// GET /api/trending  ->  trending Solana pools, so users have something to scan right away
export default handle(async (_req, res) => {
  const data = await cg(`/onchain/networks/${NETWORK}/trending_pools?include=base_token&page=1`)
  const tokens = new Map((data?.included ?? []).filter((x) => x.type === 'token').map((t) => [t.id, t.attributes]))
  const items = (data?.data ?? [])
    .slice(0, 15)
    .map((p) => {
      const a = p.attributes
      const base = tokens.get(p.relationships?.base_token?.data?.id) ?? {}
      return {
        pool: a.address,
        name: a.name,
        address: base.address ?? null,
        symbol: base.symbol ?? null,
        imageUrl: base.image_url && base.image_url !== 'missing.png' ? base.image_url : null,
        priceUsd: Number(a.base_token_price_usd),
        change24h: a.price_change_percentage?.h24 != null ? Number(a.price_change_percentage.h24) : null,
        liquidityUsd: Number(a.reserve_in_usd),
      }
    })
    .filter((x) => x.address)
  send(res, 200, { items, attribution: 'Data provided by CoinGecko' }, 120)
})
