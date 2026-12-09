import * as BackgroundTask from 'expo-background-task'
import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'

import { fetchPrices } from './scout-api'
import { getWatchlist, updateWatch } from './watchlist-store'

export const PRICE_ALERT_TASK = 'pocketscout-price-alerts'
const RE_ALERT_MS = 60 * 60 * 1000

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

const fmt = (n: number) => (n >= 1 ? n.toFixed(2) : n.toPrecision(4))

/** Checks every watched token against its alert thresholds and fires a local notification when one is crossed. */
export async function checkPriceAlerts(): Promise<number> {
  const items = getWatchlist().filter((w) => w.alertAbove != null || w.alertBelow != null)
  if (!items.length) return 0
  const prices = await fetchPrices(items.map((w) => w.address))
  let fired = 0
  for (const w of items) {
    const p = prices[w.address]?.usd
    if (p == null || (w.lastAlertAt && Date.now() - w.lastAlertAt < RE_ALERT_MS)) continue
    const label = w.symbol ?? w.address.slice(0, 4)
    let body: string | null = null
    if (w.alertAbove != null && p >= w.alertAbove) {
      body = `${label} is up to $${fmt(p)} (your alert: above $${fmt(w.alertAbove)}). Tap to re-scan before you trade.`
    } else if (w.alertBelow != null && p <= w.alertBelow) {
      body = `${label} dropped to $${fmt(p)} (your alert: below $${fmt(w.alertBelow)}). Tap to re-scan before you trade.`
    }
    if (!body) continue
    await Notifications.scheduleNotificationAsync({
      content: { body, data: { url: `/token/${w.address}` }, title: `PocketScout alert: ${label}` },
      trigger: null,
    })
    updateWatch(w.address, { lastAlertAt: Date.now() })
    fired++
  }
  return fired
}

TaskManager.defineTask(PRICE_ALERT_TASK, async () => {
  try {
    await checkPriceAlerts()
    return BackgroundTask.BackgroundTaskResult.Success
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

export async function enablePriceAlerts(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync()
  if (status !== 'granted') return false
  await Notifications.setNotificationChannelAsync('default', {
    // eslint-disable-next-line import/namespace -- enum is re-exported at runtime via export *
    importance: Notifications.AndroidImportance.HIGH,
    name: 'Price alerts',
  })
  if (!(await TaskManager.isTaskRegisteredAsync(PRICE_ALERT_TASK))) {
    await BackgroundTask.registerTaskAsync(PRICE_ALERT_TASK, { minimumInterval: 15 })
  }
  return true
}
