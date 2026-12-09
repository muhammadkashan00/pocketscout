import Ionicons from '@expo/vector-icons/Ionicons'
import { useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { Input } from 'heroui-native/input'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { checkPriceAlerts, enablePriceAlerts } from '@/features/scout/data-access/price-alerts'
import { usePrices } from '@/features/scout/data-access/use-scout-queries'
import { removeWatch, updateWatch, useWatchlist, type WatchItem } from '@/features/scout/data-access/watchlist-store'
import { ChangeText, CoinGeckoAttribution, TokenAvatar } from '@/features/scout/ui/scout-ui'
import { formatUsd } from '@/features/scout/util/format'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

export function ScoutFeatureWatchlist() {
  const router = useRouter()
  const items = useWatchlist()
  const prices = usePrices(items.map((w) => w.address))
  const [checkMsg, setCheckMsg] = useState<string | null>(null)

  if (!items.length) {
    return (
      <ShellUiPage centered>
        <View className="items-center gap-4 px-6">
          <Ionicons color="#208AEF" name="notifications-outline" size={56} />
          <Text className="text-center text-xl font-semibold text-neutral-900 dark:text-white">
            No tokens watched yet
          </Text>
          <Text className="text-center text-neutral-600 dark:text-neutral-300">
            Scan a token and tap “Watch & alert me” to get a phone notification when its price crosses your levels.
          </Text>
          <Button onPress={() => router.navigate('/')}>Scan a token</Button>
        </View>
      </ShellUiPage>
    )
  }

  return (
    <ShellUiPage>
      <Button
        variant="outline"
        onPress={async () => {
          await enablePriceAlerts().catch(() => false)
          const n = await checkPriceAlerts().catch(() => -1)
          setCheckMsg(
            n < 0
              ? 'Could not reach the price service.'
              : n
                ? `${n} alert(s) sent.`
                : 'No alert levels crossed right now.',
          )
        }}
      >
        Check alerts now
      </Button>
      {checkMsg ? <Text className="text-center text-sm text-neutral-500">{checkMsg}</Text> : null}
      {items.map((w) => (
        <WatchRow item={w} key={w.address} live={prices.data?.[w.address]} />
      ))}
      <Text className="text-center text-xs text-neutral-500">
        Alerts are checked in the background about every 15 minutes, even when the app is closed.
      </Text>
      <CoinGeckoAttribution />
    </ShellUiPage>
  )
}

function WatchRow({ item, live }: { item: WatchItem; live?: { usd: number; change24h: number | null } }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [above, setAbove] = useState(item.alertAbove?.toPrecision(6) ?? '')
  const [below, setBelow] = useState(item.alertBelow?.toPrecision(6) ?? '')
  const toNum = (s: string) => (s.trim() && Number.isFinite(Number(s)) ? Number(s) : null)

  return (
    <Card className="gap-3 p-4">
      <Pressable accessibilityRole="button" onPress={() => router.push(`/token/${item.address}`)}>
        <View className="flex-row items-center gap-3">
          <TokenAvatar symbol={item.symbol} uri={item.imageUrl} />
          <View className="flex-1">
            <Text className="font-semibold text-neutral-900 dark:text-white">{item.symbol ?? item.name}</Text>
            <Text className="text-xs text-neutral-500">
              Above {formatUsd(item.alertAbove)} · Below {formatUsd(item.alertBelow)}
            </Text>
          </View>
          <View className="items-end">
            <Text className="font-semibold text-neutral-900 dark:text-white">{formatUsd(live?.usd ?? null)}</Text>
            <ChangeText className="text-xs" value={live?.change24h ?? null} />
          </View>
        </View>
      </Pressable>
      {editing ? (
        <View className="gap-2">
          <Text className="text-xs text-neutral-500">Notify me when price goes above ($)</Text>
          <Input
            keyboardType="decimal-pad"
            onChangeText={setAbove}
            placeholder="Alert when price goes above ($)"
            value={above}
          />
          <Text className="text-xs text-neutral-500">Notify me when price drops below ($)</Text>
          <Input
            keyboardType="decimal-pad"
            onChangeText={setBelow}
            placeholder="Alert when price drops below ($)"
            value={below}
          />
          <Button
            onPress={() => {
              updateWatch(item.address, { alertAbove: toNum(above), alertBelow: toNum(below), lastAlertAt: null })
              setEditing(false)
            }}
          >
            Save alert levels
          </Button>
        </View>
      ) : (
        <View className="flex-row gap-3">
          <Button className="flex-1" size="sm" variant="outline" onPress={() => setEditing(true)}>
            Edit alerts
          </Button>
          <Button className="flex-1" size="sm" variant="danger-soft" onPress={() => removeWatch(item.address)}>
            Remove
          </Button>
        </View>
      )}
    </Card>
  )
}
