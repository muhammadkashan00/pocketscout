import { useSyncExternalStore } from 'react'
import { createMMKV } from 'react-native-mmkv'

export interface WatchItem {
  address: string
  symbol: string | null
  name: string | null
  imageUrl: string | null
  addedPriceUsd: number | null
  alertAbove: number | null
  alertBelow: number | null
  lastAlertAt: number | null
}

const storage = createMMKV({ id: 'pocketscout-watchlist' })
const KEY = 'items'
const listeners = new Set<() => void>()
let cache: WatchItem[] | null = null

export function getWatchlist(): WatchItem[] {
  if (cache) return cache
  try {
    cache = JSON.parse(storage.getString(KEY) ?? '[]') as WatchItem[]
  } catch {
    cache = []
  }
  return cache
}

function save(items: WatchItem[]) {
  cache = items
  storage.set(KEY, JSON.stringify(items))
  listeners.forEach((l) => l())
}

export function upsertWatch(item: Omit<WatchItem, 'lastAlertAt'>) {
  const rest = getWatchlist().filter((w) => w.address !== item.address)
  save([{ ...item, lastAlertAt: null }, ...rest])
}

export function updateWatch(address: string, patch: Partial<WatchItem>) {
  save(getWatchlist().map((w) => (w.address === address ? { ...w, ...patch } : w)))
}

export function removeWatch(address: string) {
  save(getWatchlist().filter((w) => w.address !== address))
}

export function useWatchlist() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    getWatchlist,
    getWatchlist,
  )
}
