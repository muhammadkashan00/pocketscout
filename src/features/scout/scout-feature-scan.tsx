import Ionicons from '@expo/vector-icons/Ionicons'
import * as Clipboard from 'expo-clipboard'
import { useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { Input } from 'heroui-native/input'
import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'

import { useTrending } from '@/features/scout/data-access/use-scout-queries'
import { ChangeText, CoinGeckoAttribution, SectionTitle, TokenAvatar } from '@/features/scout/ui/scout-ui'
import { formatUsd } from '@/features/scout/util/format'
import { parseTokenInput } from '@/features/scout/util/parse-token-input'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

export function ScoutFeatureScan() {
  const router = useRouter()
  const { tintColor } = useTheme()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const trending = useTrending()

  const open = (raw: string) => {
    const address = parseTokenInput(raw)
    if (!address) {
      setError('That does not look like a Solana token address or link.')
      return
    }
    setError(null)
    router.push(`/token/${address}`)
  }

  return (
    <ShellUiPage>
      <View className="gap-2 pt-2">
        <Text className="text-3xl font-bold text-neutral-900 dark:text-white">Scan before you buy</Text>
        <Text className="text-base leading-6 text-neutral-600 dark:text-neutral-300">
          Point your camera at a token QR or paste any Solana address or link. PocketScout checks liquidity, holders and
          authorities with live CoinGecko data and tells you the risk in plain words.
        </Text>
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.push('/scanner')}>
        <View className="items-center gap-3 rounded-3xl bg-[#208AEF] px-6 py-8">
          <Ionicons color="#fff" name="scan" size={48} />
          <Text className="text-xl font-bold text-white">Scan a token QR</Text>
          <Text className="text-center text-sm text-white/80">
            Works with solana: pay codes and pump.fun, Jupiter, Birdeye or DexScreener links
          </Text>
        </View>
      </Pressable>

      <Card className="gap-3 p-4">
        <Text className="font-semibold text-neutral-900 dark:text-white">Or paste an address</Text>
        <Input
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={(v) => {
            setText(v)
            setError(null)
          }}
          onSubmitEditing={() => open(text)}
          placeholder="Token mint or link"
          returnKeyType="search"
          value={text}
        />
        {error ? <Text className="text-sm text-red-500">{error}</Text> : null}
        <View className="flex-row gap-3">
          <Button
            className="flex-1"
            variant="outline"
            onPress={async () => {
              const clip = await Clipboard.getStringAsync()
              setText(clip)
              open(clip)
            }}
          >
            Paste & scan
          </Button>
          <Button className="flex-1" isDisabled={!text.trim()} onPress={() => open(text)}>
            Check token
          </Button>
        </View>
      </Card>

      <View className="gap-3">
        <View className="flex-row items-center gap-2">
          <Ionicons color={tintColor} name="flame" size={18} />
          <SectionTitle>Trending on Solana right now</SectionTitle>
        </View>
        {trending.isLoading ? <ActivityIndicator /> : null}
        {trending.error ? (
          <Text className="text-sm text-red-500">
            Could not load trending tokens: {(trending.error as Error).message}
          </Text>
        ) : null}
        {trending.data?.map((t) => (
          <Pressable accessibilityRole="button" key={t.pool} onPress={() => router.push(`/token/${t.address}`)}>
            <View className="flex-row items-center gap-3 rounded-2xl bg-neutral-100 p-3 dark:bg-neutral-900">
              <TokenAvatar symbol={t.symbol} uri={t.imageUrl} />
              <View className="flex-1">
                <Text className="font-semibold text-neutral-900 dark:text-white">{t.symbol ?? t.name}</Text>
                <Text className="text-xs text-neutral-500">Liquidity {formatUsd(t.liquidityUsd)}</Text>
              </View>
              <View className="items-end">
                <Text className="font-semibold text-neutral-900 dark:text-white">{formatUsd(t.priceUsd)}</Text>
                <ChangeText className="text-xs" value={t.change24h} />
              </View>
            </View>
          </Pressable>
        ))}
      </View>
      <CoinGeckoAttribution />
    </ShellUiPage>
  )
}
