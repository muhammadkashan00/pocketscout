import { cg, NETWORK } from '../lib/coingecko.js'
import { handle, isSolAddress, send } from '../lib/http.js'

// GET /api/prices?addresses=a,b,c  ->  { prices: { [address]: { usd, change24h } } }  (used by watchlist alerts)
export default handle(async (req, res) => {
  const addresses = String(req.query.addresses || '')
    .split(',')
    .map((a) => a.trim())
    .filter(isSolAddress)
    .slice(0, 30)
  if (!addresses.length) return send(res, 400, { error: 'Pass one or more Solana token addresses' })

  const data = await cg(
    `/onchain/simple/networks/${NETWORK}/token_price/${addresses.join(',')}?include_24hr_price_change=true`,
  )
  const attrs = data?.data?.attributes ?? {}
  const prices = {}
  for (const a of addresses) {
    const key = Object.keys(attrs.token_prices ?? {}).find((k) => k.toLowerCase() === a.toLowerCase())
    if (!key) continue
    prices[a] = {
      usd: Number(attrs.token_prices[key]),
      change24h:
        attrs.h24_price_change_percentage?.[key] != null ? Number(attrs.h24_price_change_percentage[key]) : null,
    }
  }
  send(res, 200, { prices, attribution: 'Data provided by CoinGecko' }, 30)
})
