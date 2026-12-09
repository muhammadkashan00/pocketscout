import Ionicons from '@expo/vector-icons/Ionicons'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useRef, useState } from 'react'
import { Pressable, Text, Vibration, View } from 'react-native'

import { parseTokenInput } from '@/features/scout/util/parse-token-input'

export function ScoutFeatureScanner() {
  const router = useRouter()
  const [permission, requestPermission] = useCameraPermissions()
  const [hint, setHint] = useState('Line up the QR code inside the frame')
  const handled = useRef(false)

  if (!permission) return <View className="flex-1 bg-black" />

  if (!permission.granted) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-black px-8">
        <Ionicons color="#fff" name="camera" size={56} />
        <Text className="text-center text-lg text-white">PocketScout needs the camera to read token QR codes.</Text>
        <Button onPress={() => void requestPermission()}>Allow camera</Button>
        <Pressable
          accessibilityRole="button"
          className="rounded-full bg-white/20 px-6 py-3"
          onPress={() => router.back()}
        >
          <Text className="font-semibold text-white">Cancel</Text>
        </Pressable>
      </View>
    )
  }

  return (
    <View className="flex-1 bg-black">
      <CameraView
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        facing="back"
        onBarcodeScanned={({ data }) => {
          if (handled.current) return
          const address = parseTokenInput(data)
          if (!address) {
            setHint('That QR is not a Solana token. Try another one.')
            return
          }
          handled.current = true
          Vibration.vibrate(40)
          router.replace(`/token/${address}`)
        }}
        style={{ flex: 1 }}
      />
      <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
        <View className="h-64 w-64 rounded-3xl border-4 border-white/90" />
      </View>
      <View className="absolute bottom-12 left-0 right-0 items-center gap-4 px-8">
        <Text className="text-center text-base font-semibold text-white">{hint}</Text>
        <Pressable
          accessibilityRole="button"
          className="rounded-full bg-white/20 px-6 py-3"
          onPress={() => router.back()}
        >
          <Text className="font-semibold text-white">Close</Text>
        </Pressable>
      </View>
    </View>
  )
}
