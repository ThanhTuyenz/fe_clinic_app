import React from 'react'
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import { clinicHomepageQuery } from '../../queries/homeQueries'
import { SectionHeading } from './SectionHeading'

const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=600&auto=format&fit=crop&q=80',
]

type BranchView = {
  id: string
  name: string
  address?: string
  phoneNumber?: string
  imageUrl?: string
  operatingHours?: string
  openTime?: string
  closeTime?: string
}

export const FacilitiesSection: React.FC = React.memo(() => {
  const router = useRouter()
  const query = useQuery(clinicHomepageQuery)
  const branches = (query.data?.branches ?? []) as BranchView[]

  return (
    <View className="border-t border-slate-200 bg-slate-50 py-8">
      <SectionHeading
        eyebrow="Mạng lưới tin cậy"
        title="Cơ sở y tế nổi bật"
        subtitle="Phòng khám đạt chuẩn, trang thiết bị hiện đại và đội ngũ chuyên gia tận tâm."
        actionLabel="Xem danh sách cơ sở"
        onAction={() => router.push('/facilities')}
      />
      {query.isLoading ? (
        <ActivityIndicator color="#28a745" />
      ) : query.isError ? (
        <TouchableOpacity onPress={() => { void query.refetch() }}>
          <Text className="px-5 text-sm text-rose-700">Không tải được cơ sở. Nhấn để thử lại.</Text>
        </TouchableOpacity>
      ) : !branches.length ? (
        <Text className="px-5 text-sm text-slate-500">Chưa có cơ sở hoạt động.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
          {branches.map((branch, index) => {
            const hours = branch.operatingHours
              || (branch.openTime && branch.closeTime ? `${branch.openTime} - ${branch.closeTime}` : '07:30 - 20:00')
            return (
              <TouchableOpacity
                key={branch.id}
                onPress={() => router.push('/facilities')}
                className="mr-4 w-72 overflow-hidden rounded-lg border border-slate-200 bg-white"
              >
                <Image
                  source={{ uri: branch.imageUrl || FALLBACK_IMAGES[index % FALLBACK_IMAGES.length] }}
                  style={{ width: '100%', height: 128 }}
                  contentFit="cover"
                />
                <View className="p-4">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Phòng khám đa khoa</Text>
                    <View className="flex-row items-center">
                      <Ionicons name="star" size={12} color="#f59e0b" />
                      <Text className="ml-1 text-xs font-bold text-slate-800">4.9</Text>
                    </View>
                  </View>
                  <Text numberOfLines={1} className="mt-2 text-base font-bold text-slate-900">{branch.name}</Text>
                  <View className="mt-3 gap-1.5 border-t border-slate-100 pt-3">
                    <View className="flex-row items-center">
                      <Ionicons name="location-outline" size={14} color="#047857" />
                      <Text numberOfLines={1} className="ml-2 flex-1 text-xs text-slate-600">{branch.address || 'Đang cập nhật địa chỉ'}</Text>
                    </View>
                    <View className="flex-row items-center">
                      <Ionicons name="time-outline" size={14} color="#047857" />
                      <Text numberOfLines={1} className="ml-2 flex-1 text-xs text-slate-600">{hours}</Text>
                    </View>
                    <View className="flex-row items-center">
                      <Ionicons name="call-outline" size={14} color="#047857" />
                      <Text className="ml-2 text-xs font-medium text-slate-800">{branch.phoneNumber || 'Đang cập nhật'}</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      )}
    </View>
  )
})
