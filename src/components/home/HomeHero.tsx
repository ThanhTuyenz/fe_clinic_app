import React from 'react'
import { ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'

const QUICK_SERVICES = [
  { id: 'specialty', title: 'Khám chuyên khoa', icon: 'medkit-outline' as const, path: '/booking/specialty' },
  { id: 'doctor', title: 'Khám cùng bác sĩ', icon: 'person-outline' as const, path: '/booking/doctor' },
  { id: 'online', title: 'Tư vấn online', icon: 'videocam-outline' as const, path: '/booking/online' },
  { id: 'after-hours', title: 'Khám ngoài giờ', icon: 'time-outline' as const, path: '/booking/after-hours' },
  { id: 'family', title: 'Khám gia đình', icon: 'people-outline' as const, path: '/booking/family' },
]

export interface HomeHeroProps {
  patientName: string
  isAuthenticated: boolean
  unreadCount?: number
  onNotificationsPress: () => void
  onLoginPress: () => void
  onBookNow: () => void
  onViewPackages: () => void
  children?: React.ReactNode
}

export function HomeHero({
  patientName,
  isAuthenticated,
  unreadCount = 0,
  onNotificationsPress,
  onLoginPress,
  onBookNow,
  onViewPackages,
  children,
}: HomeHeroProps) {
  const router = useRouter()

  return (
    <View className="overflow-hidden bg-[#f3faf6] pb-6">
      <View pointerEvents="none" className="absolute -right-16 top-8 h-56 w-56 rounded-full bg-primary-600/10" />
      <View pointerEvents="none" className="absolute -left-10 top-40 h-36 w-36 rounded-full bg-primary-600/10" />

      <View className="flex-row items-center justify-between px-5 pb-2 pt-3">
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

      <View className="mt-3 flex-row items-end px-5">
        <View className="min-w-0 flex-1 pr-2">
          <Text className="text-[28px] font-extrabold leading-9 tracking-tight text-slate-900">Đặt lịch khám bệnh</Text>
          <Text className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight text-primary-600">
            Nhanh chóng & dễ dàng
          </Text>
          <Text className="mt-3 text-sm leading-6 text-slate-500">
            Hơn 350+ bác sĩ chuyên khoa. Đặt lịch nhanh, chủ động thời gian.
          </Text>
        </View>
        <Image
          source={require('../../../assets/images/doctor-hero.png')}
          style={{ width: 112, height: 148 }}
          contentFit="contain"
          contentPosition="bottom center"
        />
      </View>

      <View className="mt-4 flex-row items-center gap-3 px-5">
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Đặt lịch khám ngay"
          onPress={onBookNow}
          className="flex-row items-center rounded-lg bg-primary-600 px-4 py-3.5"
        >
          <Ionicons name="calendar-outline" size={16} color="#ffffff" />
          <Text className="ml-2 text-sm font-bold text-white">Đặt lịch khám ngay</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={onViewPackages} className="flex-row items-center py-2">
          <Text className="text-sm font-semibold text-slate-700">Xem gói khám</Text>
          <Ionicons name="arrow-forward" size={16} color="#334155" style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      </View>

      <View className="mt-4 px-5">{children}</View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, gap: 18 }}
      >
        {QUICK_SERVICES.map((item) => (
          <TouchableOpacity
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => router.push(item.path as never)}
            className="w-[72px] items-center"
          >
            <View className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white">
              <Ionicons name={item.icon} size={20} color="#0f4c81" />
            </View>
            <Text className="mt-2 text-center text-[11px] font-medium leading-4 text-slate-700">{item.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  )
}
