import React from 'react'
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { clinicHomepageQuery } from '../../queries/homeQueries'
import { PackageCard } from './PackageCard'
import { SectionHeading } from './SectionHeading'

export const SpecialtiesGridSection: React.FC = React.memo(() => {
  const router = useRouter()

  const { data: specialtyPackages = [], isLoading: loadingPkgs, isError, refetch } = useQuery({
    ...clinicHomepageQuery,
    select: data => data.specialtyPackages,
  })

  return (
    <View className="bg-white pb-2 pt-8">
      <SectionHeading
        eyebrow="Đặt khám theo chuyên khoa"
        title="Gói khám theo chuyên khoa"
        subtitle="Chọn gói có sẵn, hệ thống tự xác định chuyên khoa và phân công bác sĩ phù hợp."
        actionLabel="Xem tất cả gói"
        onAction={() => router.push('/services')}
      />

      {/* Danh sách Gói khám chuyên khoa cuộn ngang */}
      {loadingPkgs ? (
        <ActivityIndicator size="small" color="#28a745" className="py-4" />
      ) : isError ? (
        <TouchableOpacity onPress={() => { void refetch() }}><Text className="px-5 py-4 text-rose-700">Không tải được gói khám. Nhấn để thử lại.</Text></TouchableOpacity>
      ) : specialtyPackages.length === 0 ? (
        <Text className="px-5 py-4 text-sm text-slate-500">Chưa có gói khám chuyên khoa.</Text>
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8, alignItems: 'flex-start' }}
          data={specialtyPackages}
          keyExtractor={pkg => String(pkg.id)}
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          windowSize={3}
          renderItem={({ item: pkg }) => (
              <PackageCard
                id={String(pkg.id)}
                name={pkg.name}
                description={pkg.description || pkg.desc}
                price={Number(pkg.price ?? 0)}
                image={pkg.imageUrl || pkg.image}
                specialtyName={pkg.specialty?.name || pkg.specialtyName || 'Chuyên khoa'}
                onPress={() => {
                  router.push({ pathname: '/package/[id]', params: { id: String(pkg.id) } })
                }}
                onDetailPress={() => router.push(`/package/${pkg.id || pkg.slug}`)}
              />
          )}
        />
      )}
    </View>
  )
})
