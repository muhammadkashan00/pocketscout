# PocketScout: scan before you buy

**A native Android app for Solana Seeker that tells you, in plain words, whether a token is safe to buy, using live CoinGecko onchain data.**

**Demo video (1:47):** [pocketscout-demo.mp4](https://github.com/muhammadkashan00/pocketscout/releases/download/v0.1.1/pocketscout-demo.mp4) · **APK:** [Releases](https://github.com/muhammadkashan00/pocketscout/releases/latest)

Built for the **Long Tail hackathon (CoinGecko API × Superteam), Seeker Mobile Apps track**.

Most people buy a Solana token straight from a link or a QR code someone shared in a chat. PocketScout sits in that moment. Point the phone camera at the QR code, or paste a link. In about two seconds you get a 0–100 safety score with the reasons behind it: liquidity, holder concentration, mint and freeze authority, pool age and buy/sell pressure. Every number links back to the CoinGecko endpoint it came from. You can then:

- watch the token and get a **push notification** when its price crosses your levels, even with the app closed;
- **sign and save the verdict onchain** through Mobile Wallet Adapter, which writes a timestamped Memo transaction anyone can verify;
- jump to Jupiter to swap, or share the report.

| Scan | Report | Watchlist | Act on it | Saved onchain |
| --- | --- | --- | --- | --- |
| ![scan](docs/screenshots/scan.png) | ![report](docs/screenshots/report.png) | ![watchlist](docs/screenshots/watchlist.png) | ![actions](docs/screenshots/report2.png) | ![onchain](docs/screenshots/onchain.png) |

## Why it only makes sense on a phone

- **Camera:** it reads `solana:` pay QR codes and pump.fun, Jupiter, Birdeye, DexScreener, Solscan and GeckoTerminal links, so you scan the token where you see it.
- **Push notifications:** price alerts arrive in the background, about every 15 minutes, through `expo-background-task`. Tapping one opens a fresh report on that token before you act.
- **Mobile Wallet Adapter:** connecting and signing go through the wallet already on your Seeker.
- **Seeker-aware:** the Wallet tab shows your `.skr` domain and a "Seeker verified" badge for holders of the Seeker Genesis Token.

## How the CoinGecko API is used

All CoinGecko calls go through a small proxy (`/proxy`, Vercel serverless functions), so **no API key ships inside the APK**.

| App feature | CoinGecko endpoint |
| --- | --- |
| Price, FDV, market cap, liquidity, 24h volume, top pools (age, buys/sells, price change) | `GET /onchain/networks/solana/tokens/{address}?include=top_pools` |
| Mint/freeze authority, honeypot flag, holder count and top-10 share, developer holding, trust score | `GET /onchain/networks/solana/tokens/{address}/info` |
| Watchlist prices and background price alerts | `GET /onchain/simple/networks/solana/token_price/{addresses}` |
| "Trending on Solana" list on the home screen | `GET /onchain/networks/solana/trending_pools` |

The risk engine is in [`proxy/lib/report.js`](proxy/lib/report.js). It is deterministic and has unit tests. Each finding carries the endpoint its number came from, and the app shows that source under every reason. Nothing is generated or guessed. CoinGecko is credited on every screen that shows its data.

## How Solana is used

- **Mobile Wallet Adapter** connect and sign flow, using the official `solana-mobile` *expo-kit-wallet* template with `@solana/kit` and `@wallet-ui/react-native-kit`.
- **Onchain verdicts:** "Sign & save verdict onchain" builds a Memo Program transaction, for example `PocketScout v1 | mint <address> | caution risk | score 57/100 | <timestamp>`. The connected wallet signs and sends it, and the app links to the transaction in the explorer. It works on devnet (the default) and mainnet.
- **Verified app identity:** the MWA identity URI (`https://pocketscout-proxy.vercel.app`) serves `/.well-known/assetlinks.json` for this package and signing certificate, and the app declares a matching auto-verified App Link. If a wallet declines to re-authorize a saved session, the app drops the stale token and asks for a fresh authorization, so the sign flow still completes.
- **Tested end to end** on an Android 11 phone with Phantom (Testnet mode, devnet). Example verdict transaction: memo `PocketScout v1 | mint DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263 | low risk | score 92/100 | 2026-12-09T08:26:54.854Z`.
- **Solana onchain data:** every report is about a Solana SPL token mint, read from CoinGecko's Solana onchain data.
- **Seeker features:** `.skr` domain lookup and Seeker Genesis Token verification.

## Run it

### 1. Proxy (holds the CoinGecko key)

```bash
cd proxy
cp .env.example .env        # put your CoinGecko key in COINGECKO_API_KEY
npm test                    # risk-engine unit tests
npx vercel deploy --prod    # then add COINGECKO_API_KEY (and COINGECKO_PLAN) in the Vercel project settings
```

`COINGECKO_PLAN=pro` uses `pro-api.coingecko.com`, for the hackathon Analyst key and other paid keys. `demo` uses `api.coingecko.com`, for free Demo keys.

### 2. App

```bash
npm install
# set expo.extra.proxyUrl in app.json to your proxy URL
npm run android             # development build on a device or emulator
```

Prebuilt APK: see [Releases](https://github.com/muhammadkashan00/pocketscout/releases). To build a release APK yourself: `npx expo prebuild -p android`, then `cd android && ./gradlew assembleRelease`. The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.

To test without a Seeker, install a mobile wallet such as Solflare or Phantom, or the Solana Mobile *Fake Wallet*, on any Android device or emulator.

## Built during the hackathon

Everything in this repo was built during Long Tail (December 2026). It started from the official `npx solana-mobile@latest create` *expo-kit-wallet* template. The Scan, Report, Watchlist and alert features, and the whole proxy and risk engine, are new.

## Tech

Expo SDK 58, React Native 0.88, Expo Router, Uniwind (Tailwind), HeroUI Native, `@solana/kit`, Mobile Wallet Adapter, `expo-camera`, `expo-notifications`, `expo-background-task`, MMKV, and Node serverless functions on Vercel.

## Disclaimer

PocketScout summarises public onchain data. It is not financial advice.

## License

Apache-2.0 (inherited from the Solana Mobile template). See [LICENSE](LICENSE).
