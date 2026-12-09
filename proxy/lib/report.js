// Turns raw CoinGecko onchain responses into a plain-language risk report.
// Every reason carries the CoinGecko endpoint its number came from, so nothing is invented.

const num = (v) => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

const flag = (v) => (v === 'yes' || v === true ? 'yes' : v === 'no' || v === false ? 'no' : 'unknown')

export const SRC = {
  token: '/onchain/networks/solana/tokens/{address}',
  info: '/onchain/networks/solana/tokens/{address}/info',
  pool: '/onchain/networks/solana/tokens/{address}?include=top_pools',
}

export function normalize(tokenResp, infoResp, now = Date.now()) {
  const t = tokenResp?.data?.attributes ?? {}
  const i = infoResp?.data?.attributes ?? {}
  const poolIds = (tokenResp?.data?.relationships?.top_pools?.data ?? []).map((p) => p.id)
  const included = (tokenResp?.included ?? []).filter((x) => x.type === 'pool')
  const pools = poolIds.map((id) => included.find((p) => p.id === id)).filter(Boolean)
  const top = (pools[0] ?? included[0])?.attributes ?? null
  const createdAt = top?.pool_created_at ?? null
  const tx24 = top?.transactions?.h24 ?? {}

  return {
    address: t.address ?? i.address ?? null,
    name: t.name ?? i.name ?? null,
    symbol: t.symbol ?? i.symbol ?? null,
    imageUrl: i.image_url ?? t.image_url ?? null,
    coingeckoId: t.coingecko_coin_id ?? i.coingecko_coin_id ?? null,
    priceUsd: num(t.price_usd),
    fdvUsd: num(t.fdv_usd),
    marketCapUsd: num(t.market_cap_usd),
    liquidityUsd: num(t.total_reserve_in_usd),
    volume24hUsd: num(t.volume_usd?.h24),
    topPool: top
      ? {
          address: top.address,
          name: top.name,
          createdAt,
          ageHours: createdAt ? Math.max(0, (now - Date.parse(createdAt)) / 36e5) : null,
          reserveUsd: num(top.reserve_in_usd),
          buys24h: num(tx24.buys),
          sells24h: num(tx24.sells),
          buyers24h: num(tx24.buyers),
          sellers24h: num(tx24.sellers),
          priceChange: {
            h1: num(top.price_change_percentage?.h1),
            h6: num(top.price_change_percentage?.h6),
            h24: num(top.price_change_percentage?.h24),
          },
        }
      : null,
    security: {
      mintAuthority: flag(i.mint_authority),
      freezeAuthority: flag(i.freeze_authority),
      honeypot: flag(i.is_honeypot),
      devHoldingPct: num(i.developer_holding_percentage),
      gtScore: num(i.gt_score),
      gtVerified: i.gt_verified === true,
    },
    holders: {
      count: num(i.holders?.count),
      top10Pct: num(i.holders?.distribution_percentage?.top_10),
    },
    links: {
      website: i.websites?.[0] ?? null,
      twitter: i.twitter_handle ? `https://x.com/${i.twitter_handle}` : null,
    },
  }
}

const usd = (n) =>
  n >= 1e9
    ? `$${(n / 1e9).toFixed(2)}B`
    : n >= 1e6
      ? `$${(n / 1e6).toFixed(2)}M`
      : n >= 1e3
        ? `$${(n / 1e3).toFixed(1)}K`
        : `$${n.toFixed(0)}`

const age = (h) => (h < 48 ? `${Math.round(h)} hours` : `${Math.round(h / 24)} days`)

export function assess(r) {
  const reasons = []
  let score = 100
  const add = (kind, text, source, penalty = 0) => {
    reasons.push({ kind, text, source })
    score -= penalty
  }
  const s = r.security

  if (s.honeypot === 'yes') add('bad', 'Flagged as a honeypot: you may not be able to sell after buying.', SRC.info, 60)

  if (s.mintAuthority === 'yes')
    add('bad', 'Mint authority is active: the creator can print new tokens and dilute you.', SRC.info, 30)
  else if (s.mintAuthority === 'no') add('good', 'Mint authority is renounced: supply cannot be inflated.', SRC.info)
  else add('warn', 'Mint authority status is unknown.', SRC.info, 5)

  if (s.freezeAuthority === 'yes')
    add('bad', 'Freeze authority is active: the creator can freeze tokens in your wallet.', SRC.info, 25)
  else if (s.freezeAuthority === 'no')
    add('good', 'Freeze authority is renounced: your tokens cannot be frozen.', SRC.info)
  else add('warn', 'Freeze authority status is unknown.', SRC.info, 5)

  if (r.liquidityUsd === null) add('warn', 'No liquidity data: this token may not be tradable.', SRC.token, 20)
  else if (r.liquidityUsd < 10_000)
    add('bad', `Very thin liquidity (${usd(r.liquidityUsd)}): a small sell moves the price a lot.`, SRC.token, 35)
  else if (r.liquidityUsd < 50_000)
    add('warn', `Low liquidity (${usd(r.liquidityUsd)}): expect high slippage.`, SRC.token, 20)
  else add('good', `Healthy liquidity of ${usd(r.liquidityUsd)} across pools.`, SRC.token)

  const p = r.topPool
  if (p?.ageHours != null) {
    if (p.ageHours < 24)
      add('bad', `Main pool is only ${age(p.ageHours)} old: most rug pulls happen in the first day.`, SRC.pool, 30)
    else if (p.ageHours < 24 * 7) add('warn', `Main pool is ${age(p.ageHours)} old: still young.`, SRC.pool, 12)
    else add('good', `Main pool has been trading for ${age(p.ageHours)}.`, SRC.pool)
  }

  const top10 = r.holders.top10Pct
  if (top10 !== null) {
    if (top10 > 60)
      add('bad', `Top 10 wallets hold ${top10.toFixed(1)}% of supply: a few holders can dump on you.`, SRC.info, 20)
    else if (top10 > 40) add('warn', `Top 10 wallets hold ${top10.toFixed(1)}% of supply.`, SRC.info, 8)
    else add('good', `Supply is spread out: top 10 wallets hold ${top10.toFixed(1)}%.`, SRC.info)
  }

  if (s.devHoldingPct !== null) {
    if (s.devHoldingPct > 10)
      add('bad', `Developer wallet still holds ${s.devHoldingPct.toFixed(1)}% of supply.`, SRC.info, 15)
    else if (s.devHoldingPct > 3)
      add('warn', `Developer wallet holds ${s.devHoldingPct.toFixed(1)}% of supply.`, SRC.info, 6)
  }

  if (r.holders.count !== null && r.holders.count < 500)
    add('warn', `Only ${r.holders.count.toLocaleString('en-US')} holders.`, SRC.info, 10)

  const buys = p?.buys24h ?? 0
  const sells = p?.sells24h ?? 0
  if (buys + sells >= 50) {
    const sellShare = sells / (buys + sells)
    if (sellShare > 0.65)
      add('warn', `Heavy selling: ${Math.round(sellShare * 100)}% of trades in the last 24h were sells.`, SRC.pool, 10)
    else if (sellShare < 0.45)
      add('good', `More buyers than sellers: ${Math.round((1 - sellShare) * 100)}% of 24h trades were buys.`, SRC.pool)
  } else if (p) {
    add('warn', `Very little trading: ${buys + sells} trades in the last 24h.`, SRC.pool, 8)
  }

  if (s.gtScore !== null && s.gtScore < 30)
    add('warn', `Low CoinGecko trust score (${s.gtScore.toFixed(0)}/100).`, SRC.info, 10)

  score = Math.max(0, Math.min(100, Math.round(score)))
  const level = score >= 75 ? 'low' : score >= 40 ? 'caution' : 'high'
  const order = { bad: 0, warn: 1, good: 2 }
  reasons.sort((a, b) => order[a.kind] - order[b.kind])
  return { score, level, reasons }
}

export function buildReport(tokenResp, infoResp, now = Date.now()) {
  const data = normalize(tokenResp, infoResp, now)
  return {
    ...data,
    verdict: assess(data),
    generatedAt: new Date(now).toISOString(),
    attribution: 'Data provided by CoinGecko',
  }
}
