import React from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import Ionicons from '@expo/vector-icons/Ionicons'

export interface HomeHeroProps {
  patientName: string
  isAuthenticated: boolean
  unreadCount?: number
  onNotificationsPress: () => void
  onLoginPress: () => void
  children?: React.ReactNode
}

export function HomeHero({
  patientName,
  isAuthenticated,
  unreadCount = 0,
  onNotificationsPress,
  onLoginPress,
  children,
}: HomeHeroProps) {
  return (
    <View className="bg-[#f5faf7] pb-5">
      <View className="flex-row items-center justify-between border-b border-slate-100 bg-white px-5 pb-2 pt-3">
        <View className="min-w-0 flex-1 flex-row items-center pr-3">
          <Image
            source={require('../../../assets/images/logo-icon.png')}
            style={{ width: 36, height: 36 }}
            contentFit="contain"
          />
          <View className="ml-2 min-w-0 flex-1">
            <Text className="text-lg font-black tracking-tight text-slate-900">
              Vita<Text className="text-primary-700">Care</Text>
            </Text>
            <Text numberOfLines={1} className="text-xs text-slate-500">
              Xin chào, {patientName}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            accessibilityLabel="Thông báo"
            accessibilityRole="button"
            onPress={onNotificationsPress}
            className="relative h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white"
          >
            <Ionicons name="notifications-outline" size={20} color="#0f172a" />
            {unreadCount > 0 ? (
              <View className="absolute -right-1 -top-1 h-[16px] min-w-[16px] items-center justify-center rounded-full border border-white bg-rose-500 px-1">
                <Text className="text-[8px] font-extrabold text-white">{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
          {!isAuthenticated ? (
            <TouchableOpacity onPress={onLoginPress} className="rounded-lg bg-primary-600 px-3 py-2.5">
              <Text className="text-xs font-bold text-white">Đăng nhập</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <View className="mt-3 px-5">{children}</View>
    </View>
  )
}
