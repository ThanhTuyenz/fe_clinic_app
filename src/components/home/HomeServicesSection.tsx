import { Text, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'

const STETHOSCOPE_ICON = require('../../../assets/images/stethoscope.png')
const DOCTOR_ICON = require('../../../assets/images/doctor.png')
const ONLINE_DOCTOR_ICON = require('../../../assets/images/online-doctor.png')
const AFTER_HOURS_ICON = require('../../../assets/images/after-hours.png')
const FAMILY_ICON = require('../../../assets/images/family.png')
const PACKAGES_ICON = require('../../../assets/images/packages.png')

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
      className="mx-4 mt-3 overflow-hidden rounded-[18px] bg-[#f1faf3] px-4 pb-3 pt-4"
      style={{ shadowColor: '#4f9d61', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 7, elevation: 2 }}
    >
      <View className="relative mb-4 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <View className="mr-2 h-8 w-1 rounded-full bg-[#4f9d61]" />
          <View>
          <Text className="text-[20px] font-extrabold text-[#378b4d]">Dịch vụ nổi bật</Text>
          <Text className="mt-0.5 text-xs font-medium text-[#6b9b76]">Khám phá dịch vụ chăm sóc sức khỏe</Text>
          </View>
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
            className="mb-3 w-[32%] shrink-0 items-center bg-transparent px-0.5 py-3.5"
          >
            <View className="h-[62px] w-[62px] items-center justify-center rounded-[18px] border border-[#d2ead7] bg-white" style={{ shadowColor: service.iconColor, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 4, elevation: 2 }}>
              <Image
                source={
                  service.id === 'doctor'
                    ? DOCTOR_ICON
                    : service.id === 'online'
                      ? ONLINE_DOCTOR_ICON
                      : service.id === 'after-hours'
                        ? AFTER_HOURS_ICON
                        : service.id === 'family'
                          ? FAMILY_ICON
                          : service.id === 'packages'
                            ? PACKAGES_ICON
                            : STETHOSCOPE_ICON
                }
                contentFit="contain"
                style={{ width: 36, height: 36 }}
              />
            </View>
            <Text
              numberOfLines={2}
              className="mt-2.5 text-center text-[11px] font-extrabold leading-4"
              style={{ color: service.iconColor }}
            >
              {service.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}
