import { cg, NETWORK } from '../lib/coingecko.js'
import { handle, isSolAddress, send } from '../lib/http.js'
import { buildReport } from '../lib/report.js'

// GET /api/scan?address=<mint>  ->  full plain-language risk report for one Solana token
export default handle(async (req, res) => {
  const address = String(req.query.address || '').trim()
  if (!isSolAddress(address)) return send(res, 400, { error: 'Not a valid Solana token address' })

  const [token, info] = await Promise.all([
    cg(`/onchain/networks/${NETWORK}/tokens/${address}?include=top_pools`),
    cg(`/onchain/networks/${NETWORK}/tokens/${address}/info`),
  ])
  if (!token && !info) return send(res, 404, { error: 'CoinGecko has no data for this token on Solana' }, 60)

  send(res, 200, buildReport(token, info), 30)
})
