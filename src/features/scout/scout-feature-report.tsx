import Ionicons from '@expo/vector-icons/Ionicons'
import { getExplorerUrl, useMobileWallet } from '@wallet-ui/react-native-kit'
import * as WebBrowser from 'expo-web-browser'
import { useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { useState } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Share, Text, View } from 'react-native'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { enablePriceAlerts } from '@/features/scout/data-access/price-alerts'
import type { TokenReport } from '@/features/scout/data-access/scout-api'
import { useTokenReport } from '@/features/scout/data-access/use-scout-queries'
import { upsertWatch, useWatchlist } from '@/features/scout/data-access/watchlist-store'
import {
  ChangeText,
  CoinGeckoAttribution,
  REASON_META,
  RISK_META,
  SectionTitle,
  TokenAvatar,
} from '@/features/scout/ui/scout-ui'
import { formatAge, formatUsd, shortAddress } from '@/features/scout/util/format'
import { executeWalletSignAndSendTransaction } from '@/features/wallet/util/execute-wallet-sign-and-send-transaction'
import { formatError } from '@/features/wallet/util/format-error'

export function ScoutFeatureReport({ address }: { address: string }) {
  const { data, error, isLoading, refetch, isRefetching } = useTokenReport(address)

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-white dark:bg-black">
        <ActivityIndicator size="large" />
        <Text className="text-neutral-500">Checking {shortAddress(address)} on CoinGecko…</Text>
      </View>
    )
  }

  if (error || !data) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-white px-8 dark:bg-black">
        <Ionicons color="#EF4444" name="cloud-offline" size={48} />
        <Text className="text-center text-base text-neutral-700 dark:text-neutral-300">
          {(error as Error | null)?.message ?? 'No data for this token.'}
        </Text>
        <Button variant="outline" onPress={() => void refetch()}>
          Try again
        </Button>
      </View>
    )
  }

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-black"
      contentContainerClassName="gap-5 px-4 pb-10 pt-2"
      refreshControl={<RefreshControl onRefresh={() => void refetch()} refreshing={isRefetching} />}
    >
      <ReportHeader r={data} />
      <VerdictCard r={data} />
      <MetricsGrid r={data} />
      <TradeFlow r={data} />
      <ReportActions r={data} />
      <Text className="text-center text-xs text-neutral-500">
        Not financial advice. Scores summarise public onchain data and can change quickly.
      </Text>
      <CoinGeckoAttribution />
    </ScrollView>
  )
}

function ReportHeader({ r }: { r: TokenReport }) {
  return (
    <View className="flex-row items-center gap-4">
      <TokenAvatar size={56} symbol={r.symbol} uri={r.imageUrl} />
      <View className="flex-1 gap-1">
        <Text className="text-2xl font-bold text-neutral-900 dark:text-white" numberOfLines={1}>
          {r.name ?? 'Unknown token'}{' '}
          {r.symbol && r.symbol.toLowerCase() !== r.name?.toLowerCase() ? (
            <Text className="text-neutral-500">· {r.symbol}</Text>
          ) : null}
        </Text>
        <View className="flex-row items-center gap-3">
          <Text className="text-xl font-semibold text-neutral-900 dark:text-white">{formatUsd(r.priceUsd)}</Text>
          <ChangeText value={r.topPool?.priceChange.h24 ?? null} />
          <Text className="text-xs text-neutral-500">24h</Text>
        </View>
        <Text className="text-xs text-neutral-500">{shortAddress(r.address)}</Text>
      </View>
    </View>
  )
}

function VerdictCard({ r }: { r: TokenReport }) {
  const m = RISK_META[r.verdict.level]
  return (
    <Card className="gap-4 p-5">
      <View className="flex-row items-center gap-4">
        <View className={`h-20 w-20 items-center justify-center rounded-full ${m.bg}`}>
          <Text style={{ color: m.color }} className="text-3xl font-black">
            {r.verdict.score}
          </Text>
        </View>
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-2">
            <Ionicons color={m.color} name={m.icon} size={22} />
            <Text style={{ color: m.color }} className="text-2xl font-bold">
              {m.label}
            </Text>
          </View>
          <Text className="text-sm text-neutral-600 dark:text-neutral-300">
            Safety score out of 100, built from {r.verdict.reasons.length} live checks.
          </Text>
        </View>
      </View>
      <View className="gap-3">
        {r.verdict.reasons.map((reason) => (
          <View className="flex-row gap-2" key={reason.text}>
            <Ionicons color={REASON_META[reason.kind].color} name={REASON_META[reason.kind].icon} size={18} />
            <View className="flex-1">
              <Text className="text-[15px] leading-5 text-neutral-800 dark:text-neutral-200">{reason.text}</Text>
              <Text className="text-[10px] text-neutral-400">source: CoinGecko {reason.source}</Text>
            </View>
          </View>
        ))}
      </View>
    </Card>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View className="w-[48%] gap-1 rounded-2xl bg-neutral-100 p-3 dark:bg-neutral-900">
      <Text className="text-xs text-neutral-500">{label}</Text>
      <Text className="text-lg font-semibold text-neutral-900 dark:text-white">{value}</Text>
    </View>
  )
}

function MetricsGrid({ r }: { r: TokenReport }) {
  const yesNo = (v: 'yes' | 'no' | 'unknown') => (v === 'yes' ? 'Active ⚠️' : v === 'no' ? 'Renounced ✓' : 'Unknown')
  return (
    <View className="gap-3">
      <SectionTitle>Key numbers</SectionTitle>
      <View className="flex-row flex-wrap justify-between gap-y-3">
        <Metric label="Liquidity" value={formatUsd(r.liquidityUsd)} />
        <Metric label="24h volume" value={formatUsd(r.volume24hUsd)} />
        <Metric label="Market cap / FDV" value={formatUsd(r.marketCapUsd ?? r.fdvUsd)} />
        <Metric label="Main pool age" value={formatAge(r.topPool?.ageHours)} />
        <Metric label="Holders" value={r.holders.count != null ? r.holders.count.toLocaleString('en-US') : '—'} />
        <Metric label="Top 10 hold" value={r.holders.top10Pct != null ? `${r.holders.top10Pct.toFixed(1)}%` : '—'} />
        <Metric label="Mint authority" value={yesNo(r.security.mintAuthority)} />
        <Metric label="Freeze authority" value={yesNo(r.security.freezeAuthority)} />
      </View>
    </View>
  )
}

function TradeFlow({ r }: { r: TokenReport }) {
  const buys = r.topPool?.buys24h ?? 0
  const sells = r.topPool?.sells24h ?? 0
  const total = buys + sells
  if (!total) return null
  const buyPct = Math.round((buys / total) * 100)
  return (
    <View className="gap-2">
      <SectionTitle>Last 24h trades (main pool)</SectionTitle>
      <View className="h-4 flex-row overflow-hidden rounded-full">
        <View className="bg-emerald-500" style={{ width: `${buyPct}%` }} />
        <View className="flex-1 bg-red-500" />
      </View>
      <View className="flex-row justify-between">
        <Text className="text-sm text-emerald-600">
          {buys.toLocaleString('en-US')} buys · {buyPct}%
        </Text>
        <Text className="text-sm text-red-500">
          {sells.toLocaleString('en-US')} sells · {100 - buyPct}%
        </Text>
      </View>
    </View>
  )
}

function ReportActions({ r }: { r: TokenReport }) {
  const router = useRouter()
  const wallet = useMobileWallet()
  const { client, cluster } = useAppCluster()
  const watchlist = useWatchlist()
  const watched = watchlist.some((w) => w.address === r.address)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ ok: boolean; text: string; url?: string } | null>(null)

  const watch = async () => {
    upsertWatch({
      addedPriceUsd: r.priceUsd,
      address: r.address,
      alertAbove: r.priceUsd ? r.priceUsd * 1.2 : null,
      alertBelow: r.priceUsd ? r.priceUsd * 0.8 : null,
      imageUrl: r.imageUrl,
      name: r.name,
      symbol: r.symbol,
    })
    const ok = await enablePriceAlerts().catch(() => false)
    setStatus({
      ok: true,
      text: ok
        ? 'Added to your watchlist. You will get a notification if the price moves 20% either way (edit it in Watchlist).'
        : 'Added to your watchlist. Turn on notifications in system settings to receive price alerts.',
    })
  }

  // Writes the verdict onchain as a Memo transaction signed through Mobile Wallet Adapter,
  // so a scan result is a timestamped, verifiable record anyone can look up.
  const attest = async () => {
    setBusy(true)
    setStatus(null)
    try {
      const account = wallet.account ?? (await wallet.connect())
      const memo = `PocketScout v1 | mint ${r.address} | ${r.verdict.level} risk | score ${r.verdict.score}/100 | ${r.generatedAt}`
      const send = () =>
        executeWalletSignAndSendTransaction({
          account,
          client,
          getTransactionSigner: wallet.getTransactionSigner,
          text: memo,
        })
      let signature: string
      try {
        signature = await send()
      } catch (e) {
        // Some wallets (e.g. Phantom) silently decline re-authorizing a saved session and cancel it.
        // Drop the saved token so the retry asks for a fresh authorization instead.
        if (!formatError(e).includes('CancellationException')) throw e
        await wallet.store.persist(null)
        signature = await send()
      }
      setStatus({
        ok: true,
        text: `Scan verdict saved on Solana ${cluster.label}.`,
        url: getExplorerUrl({
          network: { id: cluster.id, url: cluster.url },
          path: `/tx/${signature}`,
          provider: 'solana',
        }),
      })
    } catch (e) {
      setStatus({ ok: false, text: formatError(e) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-3">
      <SectionTitle>Act on it</SectionTitle>
      <Button isDisabled={watched} onPress={() => void watch()}>
        {watched ? 'On your watchlist ✓' : 'Watch & alert me on big moves'}
      </Button>
      <Button isDisabled={busy} variant="secondary" onPress={() => void attest()}>
        {busy ? 'Waiting for wallet…' : 'Sign & save verdict onchain'}
      </Button>
      <View className="flex-row gap-3">
        <Button
          className="flex-1"
          variant="outline"
          onPress={() => void WebBrowser.openBrowserAsync(`https://jup.ag/swap/SOL-${r.address}`)}
        >
          Swap on Jupiter
        </Button>
        <Button
          className="flex-1"
          variant="outline"
          onPress={() =>
            void Share.share({
              message: `${r.symbol ?? 'Token'} scored ${r.verdict.score}/100 (${RISK_META[r.verdict.level].label}) on PocketScout.\n${r.verdict.reasons
                .slice(0, 3)
                .map((x) => `• ${x.text}`)
                .join('\n')}\nMint: ${r.address}\nData provided by CoinGecko`,
            })
          }
        >
          Share
        </Button>
      </View>
      {status ? (
        <Pressable
          disabled={!status.url}
          onPress={() => status.url && void WebBrowser.openBrowserAsync(status.url)}
          className={`rounded-2xl p-3 ${status.ok ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}
        >
          <Text className={status.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}>{status.text}</Text>
          {status.url ? (
            <Text className="mt-1 font-semibold text-[#208AEF] underline">View transaction in explorer</Text>
          ) : null}
        </Pressable>
      ) : null}
      {watched ? (
        <Button variant="ghost" onPress={() => router.navigate('/watchlist')}>
          Open watchlist
        </Button>
      ) : null}
    </View>
  )
}
