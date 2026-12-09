import { useLocalSearchParams } from 'expo-router'

import { ScoutFeatureReport } from '@/features/scout/scout-feature-report'

export default function TokenReport() {
  const { address } = useLocalSearchParams<{ address: string }>()
  return <ScoutFeatureReport address={String(address)} />
}
