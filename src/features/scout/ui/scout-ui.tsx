import Ionicons from '@expo/vector-icons/Ionicons'
import * as WebBrowser from 'expo-web-browser'
import { Image, Pressable, Text, View } from 'react-native'

import type { ReasonKind, RiskLevel } from '@/features/scout/data-access/scout-api'

export const RISK_META: Record<
  RiskLevel,
  { label: string; color: string; bg: string; icon: 'shield-checkmark' | 'warning' | 'skull' }
> = {
  caution: { bg: 'bg-amber-500/15', color: '#F59E0B', icon: 'warning', label: 'Caution' },
  high: { bg: 'bg-red-500/15', color: '#EF4444', icon: 'skull', label: 'High risk' },
  low: { bg: 'bg-emerald-500/15', color: '#10B981', icon: 'shield-checkmark', label: 'Low risk' },
}

export const REASON_META: Record<
  ReasonKind,
  { color: string; icon: 'checkmark-circle' | 'alert-circle' | 'close-circle' }
> = {
  bad: { color: '#EF4444', icon: 'close-circle' },
  good: { color: '#10B981', icon: 'checkmark-circle' },
  warn: { color: '#F59E0B', icon: 'alert-circle' },
}

export function TokenAvatar({ uri, symbol, size = 40 }: { uri: string | null; symbol: string | null; size?: number }) {
  if (uri) {
    return <Image source={{ uri }} style={{ borderRadius: size / 2, height: size, width: size }} />
  }
  return (
    <View
      className="items-center justify-center bg-neutral-200 dark:bg-neutral-800"
      style={{ borderRadius: size / 2, height: size, width: size }}
    >
      <Text className="font-bold text-neutral-700 dark:text-neutral-200">
        {(symbol ?? '?').slice(0, 2).toUpperCase()}
      </Text>
    </View>
  )
}

export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const m = RISK_META[level]
  return (
    <View className={`flex-row items-center gap-1 self-start rounded-full px-3 py-1 ${m.bg}`}>
      <Ionicons color={m.color} name={m.icon} size={14} />
      <Text style={{ color: m.color }} className="text-xs font-bold uppercase">
        {m.label}
        {score != null ? ` · ${score}/100` : ''}
      </Text>
    </View>
  )
}

export function ChangeText({ value, className = '' }: { value: number | null; className?: string }) {
  if (value == null) return <Text className={`text-neutral-500 ${className}`}>—</Text>
  const up = value >= 0
  return (
    <Text className={`${className} font-semibold ${up ? 'text-emerald-500' : 'text-red-500'}`}>
      {up ? '▲' : '▼'} {Math.abs(value).toFixed(2)}%
    </Text>
  )
}

/** CoinGecko attribution, required wherever its data is shown. */
export function CoinGeckoAttribution() {
  return (
    <Pressable
      accessibilityRole="link"
      className="flex-row items-center justify-center gap-1 py-2"
      onPress={() => void WebBrowser.openBrowserAsync('https://www.coingecko.com/en/api')}
    >
      <Text className="text-xs text-neutral-500">Data provided by</Text>
      <Text className="text-xs font-semibold text-emerald-600 underline">CoinGecko</Text>
    </Pressable>
  )
}

export function SectionTitle({ children }: { children: string }) {
  return <Text className="text-sm font-semibold uppercase tracking-wider text-neutral-500">{children}</Text>
}
