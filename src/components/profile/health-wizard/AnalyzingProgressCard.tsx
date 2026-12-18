import React, { useEffect } from 'react'
import { Text, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'

export interface AnalyzingProgressCardProps {
  progress: number // 0 -> 100
}

const getStatusMessage = (progress: number): string => {
  if (progress < 35) return 'Đang lưu thông tin hồ sơ sức khỏe...'
  if (progress < 70) return 'Đang phân tích chỉ số & tiền sử bệnh...'
  if (progress < 100) return 'Đang chọn lọc các gói khám phù hợp nhất...'
  return 'Hoàn tất phân tích!'
}

export const AnalyzingProgressCard: React.FC<AnalyzingProgressCardProps> = ({ progress }) => {
  const widthPct = useSharedValue(0)

  useEffect(() => {
    widthPct.value = withTiming(Math.max(0, Math.min(100, progress)), {
      duration: 220,
      easing: Easing.out(Easing.ease),
    })
  }, [progress, widthPct])

  const barStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
  }))

  return (
    <View className="flex-1 items-center justify-center py-12 px-4">
      <View className="w-16 h-16 rounded-2xl bg-primary-50 items-center justify-center mb-5">
        <Ionicons name="analytics-outline" size={32} color="#16a34a" />
      </View>

      <Text className="text-base font-extrabold text-slate-900 text-center">
        Đang phân tích hồ sơ của bạn
      </Text>
      <Text className="text-xs text-slate-500 mt-1.5 text-center">
        {getStatusMessage(progress)}
      </Text>

      {/* Thanh tiến trình 0 -> 100% */}
      <View className="w-full max-w-xs mt-6">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-[11px] font-medium text-slate-400">Tiến độ xử lý</Text>
          <Text className="text-xs font-bold text-primary-700">{Math.round(progress)}%</Text>
        </View>
        <View className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <Animated.View
            style={[{ height: '100%', backgroundColor: '#16a34a', borderRadius: 999 }, barStyle]}
          />
        </View>
      </View>
    </View>
  )
}
