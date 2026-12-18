import React from 'react'
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import { doctorService } from '../../services/doctorService'

export interface HomePackageHighlightsProps {
  onExplorePress: () => void
  onViewAllPress: () => void
  onSpecialtyPress: (specialtyId: string | number) => void
}

const PASTEL_COLORS = ['#e6f7eb', '#fcebf1', '#e6f0ff', '#fef3c7', '#f3e8ff', '#e0f2fe']

const getSpecialtyIcon = (name: string): keyof typeof Ionicons.glyphMap => {
  const lower = name.toLowerCase()
  if (lower.includes('tim') || lower.includes('mạch')) return 'heart-outline'
  if (lower.includes('mắt') || lower.includes('nhãn')) return 'eye-outline'
  if (lower.includes('tai') || lower.includes('mũi') || lower.includes('họng')) return 'ear-outline'
  if (lower.includes('nhi') || lower.includes('trẻ')) return 'happy-outline'
  if (lower.includes('da') || lower.includes('liễu')) return 'sparkles-outline'
  if (lower.includes('răng') || lower.includes('nha')) return 'happy-outline'
  if (lower.includes('tiêu hóa') || lower.includes('gan') || lower.includes('dạ dày')) return 'nutrition-outline'
  if (lower.includes('xương') || lower.includes('khớp') || lower.includes('ngoại')) return 'body-outline'
  if (lower.includes('xét nghiệm')) return 'flask-outline'
  if (lower.includes('tầm soát') || lower.includes('chẩn đoán')) return 'scan-outline'
  return 'medkit-outline'
}

export const HomePackageHighlights: React.FC<HomePackageHighlightsProps> = ({
  onExplorePress,
  onViewAllPress,
  onSpecialtyPress,
}) => {
  const { data: specialties = [], isLoading } = useQuery({
    queryKey: ['homeSpecialties'],
    queryFn: () => doctorService.getSpecialties(),
    staleTime: 5 * 60_000,
  })

  return (
    <View className="mt-4">
      {/* Banner Gói khám phù hợp với bạn */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onExplorePress}
        className="mx-5 rounded-2xl bg-[#eaf8ee] pl-4 pr-2 py-2.5 flex-row items-center justify-between overflow-hidden"
      >
        <View className="flex-1 mr-2 py-1">
          <Text className="text-[15px] font-bold text-[#146c2e]">
            Gói khám phù hợp với bạn
          </Text>
          <Text className="text-xs text-[#1f7a39] mt-0.5">
            Gợi ý dựa trên hồ sơ sức khỏe
          </Text>
          <Text className="text-[13px] font-bold text-[#146c2e] mt-2.5">
            Khám phá ngay →
          </Text>
        </View>
        <Image
          source={require('../../../assets/images/doctor-hero.png')}
          style={{ width: 88, height: 88 }}
          contentFit="contain"
        />
      </TouchableOpacity>

      {/* Danh mục chuyên khoa */}
      <View className="mt-5">
        <View className="px-5 flex-row items-center justify-between mb-3.5">
          <Text className="text-base font-extrabold text-slate-900 tracking-tight">
            Danh mục chuyên khoa
          </Text>
          <TouchableOpacity
            onPress={onViewAllPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text className="text-xs font-semibold text-primary-700">Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <ActivityIndicator size="small" color="#28a745" className="py-4" />
        ) : specialties.length === 0 ? (
          <Text className="px-5 py-2 text-xs text-slate-500">Chưa có danh mục chuyên khoa.</Text>
        ) : (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20 }}
            data={specialties}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => { if (item.id != null) onSpecialtyPress(item.id) }}
                className="items-center mr-4"
                style={{ width: 72 }}
              >
                <View
                  className="w-14 h-14 rounded-2xl items-center justify-center"
                  style={{ backgroundColor: PASTEL_COLORS[index % PASTEL_COLORS.length] }}
                >
                  <Ionicons name={getSpecialtyIcon(item.name)} size={24} color="#334155" />
                </View>
                <Text
                  numberOfLines={2}
                  className="text-xs font-medium text-slate-700 mt-2 text-center leading-4"
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    </View>
  )
}
