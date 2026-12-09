import { Stack } from 'expo-router/stack'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiHeaderTitle } from '@/features/shell/ui/shell-ui-page-header'

export default function ScanLayout() {
  const { foregroundColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Stack screenOptions={{ gestureEnabled: true, ...navigationHeaderOptions }}>
      <Stack.Screen
        name="index"
        options={{
          headerTitle: () => (
            <ShellUiHeaderTitle
              foregroundColor={foregroundColor}
              icon="shield-checkmark-outline"
              tintColor={tintColor}
              title="PocketScout"
            />
          ),
          title: 'Scan',
        }}
      />
      <Stack.Screen name="token/[address]" options={{ title: 'Token report' }} />
      <Stack.Screen
        name="scanner"
        options={{ animation: 'slide_from_bottom', headerShown: false, presentation: 'fullScreenModal' }}
      />
    </Stack>
  )
}
