import { UpstreamError } from './coingecko.js'

export const isSolAddress = (s) => typeof s === 'string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)

export function send(res, status, body, cacheSeconds = 0) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Content-Type', 'application/json')
  if (cacheSeconds)
    res.setHeader('Cache-Control', `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 2}`)
  res.status(status).send(JSON.stringify(body))
}

export function handle(fn) {
  return async (req, res) => {
    if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' })
    try {
      await fn(req, res)
    } catch (e) {
      const status = e instanceof UpstreamError ? e.status : 500
      console.error(e)
      send(res, status, { error: status === 429 ? 'Rate limited, try again shortly' : 'Upstream data unavailable' })
    }
  }
}
