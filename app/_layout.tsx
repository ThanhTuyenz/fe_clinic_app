import '../global.css'
import { useEffect } from 'react'
import { Text, TextInput } from 'react-native'
import { Stack } from 'expo-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold'
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold'
import { useAuthStore } from '../src/store/useAuthStore'
import { searchAnalytics } from '../src/services/searchAnalytics'

const TextAny = Text as any
const TextInputAny = TextInput as any
TextAny.defaultProps = { ...(TextAny.defaultProps || {}), style: [{ fontFamily: 'Inter_400Regular' }, TextAny.defaultProps?.style] }
TextInputAny.defaultProps = { ...(TextInputAny.defaultProps || {}), style: [{ fontFamily: 'Inter_400Regular' }, TextInputAny.defaultProps?.style] }

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export default function RootLayout() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth)
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  })

  useEffect(() => {
    initializeAuth()
    searchAnalytics.resume()
  }, [])

  if (!fontsLoaded && !fontError) return null

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="booking" />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="dark" />
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
