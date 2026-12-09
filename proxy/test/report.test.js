import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildReport, assess } from '../lib/report.js'

const fx = (n) => JSON.parse(readFileSync(new URL(`./fixtures/${n}.json`, import.meta.url)))

test('established token (BONK) scores low risk with renounced authorities', () => {
  const r = buildReport(fx('bonk-token'), fx('bonk-info'))
  assert.equal(r.symbol.toLowerCase(), 'bonk')
  assert.equal(r.security.mintAuthority, 'no')
  assert.equal(r.security.freezeAuthority, 'no')
  assert.ok(r.liquidityUsd > 50_000)
  assert.ok(r.topPool?.createdAt)
  assert.equal(r.verdict.level, 'low')
  assert.ok(r.verdict.reasons.every((x) => x.source.startsWith('/onchain/')))
})

test('brand-new token is not rated low risk', () => {
  const r = buildReport(fx('new-token'), fx('new-info'))
  assert.notEqual(r.verdict.level, 'low')
  console.log(
    'new token verdict',
    r.verdict.score,
    r.verdict.level,
    r.verdict.reasons.map((x) => x.text),
  )
})

test('active mint + freeze authority and thin liquidity is high risk', () => {
  const v = assess({
    liquidityUsd: 4000,
    topPool: { ageHours: 3, buys24h: 20, sells24h: 70 },
    security: { mintAuthority: 'yes', freezeAuthority: 'yes', honeypot: 'unknown', devHoldingPct: 25, gtScore: 10 },
    holders: { count: 120, top10Pct: 85 },
  })
  assert.equal(v.level, 'high')
  assert.equal(v.score, 0)
  assert.equal(v.reasons[0].kind, 'bad')
})

test('missing data never crashes', () => {
  const r = buildReport(null, null)
  assert.ok(['low', 'caution', 'high'].includes(r.verdict.level))
})
