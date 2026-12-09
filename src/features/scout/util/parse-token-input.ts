const BASE58 = /[1-9A-HJ-NP-Za-km-z]{32,44}/g
const isAddress = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)

/**
 * Pulls a Solana token mint out of whatever the camera or clipboard gave us:
 * a bare address, a `solana:` pay URI (prefers the spl-token param), or a link from
 * pump.fun, Jupiter, Birdeye, DexScreener, Solscan, GeckoTerminal and similar sites.
 */
export function parseTokenInput(raw: string): string | null {
  const s = raw.trim()
  if (!s) return null
  if (isAddress(s)) return s

  if (s.toLowerCase().startsWith('solana:')) {
    const splToken = /[?&]spl-token=([1-9A-HJ-NP-Za-km-z]{32,44})/.exec(s)?.[1]
    if (splToken) return splToken
    const recipient = s.slice(7).split('?')[0]
    return isAddress(recipient) ? recipient : null
  }

  const candidates = s.match(BASE58) ?? []
  // Jupiter swap links look like /swap/SOL-<mint>, so the last address-shaped segment is the token.
  return candidates.length ? candidates[candidates.length - 1] : null
}
