import { Text, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'

const SERVICES = [
  { id: 'specialty', title: 'Khám chuyên khoa', icon: 'medkit-outline' as const, path: '/booking/specialty', color: '#d9f2df', iconColor: '#218838' },
  { id: 'doctor', title: 'Khám cùng bác sĩ', icon: 'person-outline' as const, path: '/booking/doctor', color: '#dbeafe', iconColor: '#2563eb' },
  { id: 'online', title: 'Tư vấn online', icon: 'videocam-outline' as const, path: '/booking/online', color: '#ccfbf1', iconColor: '#0f766e' },
  { id: 'after-hours', title: 'Khám ngoài giờ', icon: 'time-outline' as const, path: '/booking/after-hours', color: '#fef3c7', iconColor: '#b45309' },
  { id: 'family', title: 'Khám gia đình', icon: 'people-outline' as const, path: '/booking/family', color: '#ede9fe', iconColor: '#7c3aed' },
  { id: 'packages', title: 'Xem gói khám', icon: 'grid-outline' as const, path: '/services', color: '#ffe4e6', iconColor: '#e11d48' },
]

export function HomeServicesSection() {
  const router = useRouter()

  return (
    <View className="mx-4 mt-3 overflow-hidden rounded-[24px] bg-primary-700 px-4 pb-3 pt-4">
      <View className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-primary-500/50" />
      <View className="absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-primary-800/40" />
      <View className="relative mb-3 flex-row items-center justify-between">
        <View>
          <Text className="text-lg font-extrabold text-white">Khám phá dịch vụ</Text>
          <Text className="mt-0.5 text-xs text-primary-100">Chọn nhanh dịch vụ bạn cần hôm nay</Text>
        </View>
        <View className="h-9 w-9 items-center justify-center rounded-full bg-white/20">
          <Ionicons name="sparkles-outline" size={19} color="#ffffff" />
        </View>
      </View>
      <View className="relative flex-row flex-wrap justify-between">
        {SERVICES.map((service) => (
          <TouchableOpacity
            key={service.id}
            accessibilityRole="button"
            accessibilityLabel={service.title}
            activeOpacity={0.82}
            onPress={() => router.push(service.path as never)}
            className="mb-2 w-[31.5%] items-center rounded-2xl bg-white px-1.5 py-3"
          >
            <View className="h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: service.color }}>
              <Ionicons name={service.icon} size={24} color={service.iconColor} />
            </View>
            <Text numberOfLines={2} className="mt-2 text-center text-[11px] font-bold leading-4 text-slate-800">{service.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}
