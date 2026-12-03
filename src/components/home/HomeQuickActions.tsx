import React from 'react'
import { Pressable, Text, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'

export interface HomeQuickActionsProps {
  onBookAtFacility: () => void
  onVideoConsultation: () => void
  onHealthPackages: () => void
  onAfterHoursBooking: () => void
  onBookingHistory: () => void
}

export function HomeQuickActions({
  onBookAtFacility,
  onBookingHistory,
}: HomeQuickActionsProps) {
  return (
    <View className="mx-4 my-3 flex-row gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đặt khám"
        onPress={onBookAtFacility}
        className="min-w-0 flex-1 items-center rounded-2xl border border-emerald-100 bg-white px-2 py-5 shadow-sm"
        style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
      >
        <View className="mb-3 h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100">
          <Ionicons name="calendar-outline" size={26} color="#166534" />
        </View>
        <Text className="text-center text-sm font-bold text-green-900">
          Đặt khám
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Lịch sử đặt khám"
        onPress={onBookingHistory}
        className="min-w-0 flex-1 items-center rounded-2xl border border-violet-100 bg-white px-2 py-5 shadow-sm"
        style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
      >
        <View className="mb-3 h-14 w-14 items-center justify-center rounded-2xl bg-violet-100">
          <Ionicons name="time-outline" size={26} color="#6D28D9" />
        </View>
        <Text className="text-center text-sm font-bold text-violet-900">
          Lịch sử đặt khám
        </Text>
      </Pressable>
    </View>
  )
}