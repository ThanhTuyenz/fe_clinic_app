import { Text, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'

const SERVICES = [
  { id: 'specialty', title: 'Khám chuyên khoa', icon: 'medkit-outline' as const, path: '/booking/specialty', color: '#e0f4e4', iconColor: '#58a96a' },
  { id: 'doctor', title: 'Khám cùng bác sĩ', icon: 'person-outline' as const, path: '/booking/doctor', color: '#e4f3e8', iconColor: '#4f9d61' },
  { id: 'online', title: 'Tư vấn online', icon: 'videocam-outline' as const, path: '/booking/online', color: '#dff5ed', iconColor: '#3b9a73' },
  { id: 'after-hours', title: 'Khám ngoài giờ', icon: 'time-outline' as const, path: '/booking/after-hours', color: '#edf7df', iconColor: '#79a347' },
  { id: 'family', title: 'Khám gia đình', icon: 'people-outline' as const, path: '/booking/family', color: '#e7f4e8', iconColor: '#5b9e68' },
  { id: 'packages', title: 'Xem gói khám', icon: 'grid-outline' as const, path: '/services', color: '#dff2e6', iconColor: '#2f8f52' },
]

export function HomeServicesSection() {
  const router = useRouter()

  return (
    <View
      className="mx-4 mt-3 overflow-hidden rounded-[26px] border-2 border-[#c5e8cc] bg-[#effaf2] px-4 pb-3 pt-4"
      style={{ shadowColor: '#4f9d61', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 4 }}
    >
      <View className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/70" />
      <View className="absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-[#d9f2df]/80" />
      <View className="relative mb-4 flex-row items-center justify-between">
        <View>
          <Text className="text-[20px] font-extrabold text-[#378b4d]">Chức năng</Text>
          <Text className="mt-0.5 text-xs font-medium text-[#6b9b76]">Khám phá dịch vụ chăm sóc sức khỏe</Text>
        </View>
        <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
          <Ionicons name="sparkles-outline" size={20} color="#58a96a" />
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
            className="mb-3 w-[31.5%] items-center rounded-[18px] border border-[#c9e5cf] bg-white px-1.5 py-3.5"
          >
            <View className="h-14 w-14 items-center justify-center rounded-[17px]" style={{ backgroundColor: service.color }}>
              <Ionicons name={service.icon} size={27} color={service.iconColor} />
            </View>
            <Text numberOfLines={2} className="mt-2.5 text-center text-[11px] font-extrabold leading-4 text-[#378b4d]">{service.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}
