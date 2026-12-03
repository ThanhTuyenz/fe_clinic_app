import React from 'react'
import { Text, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import { clinicHomepageQuery, homeDoctorsQuery } from '../../queries/homeQueries'

export const ClinicStatsSection: React.FC = React.memo(() => {
  const query = useQuery(clinicHomepageQuery)
  const doctors = useQuery({ ...homeDoctorsQuery, select: rows => rows.length })
  if (!query.data || doctors.data === undefined) return null

  const stats = [
    { label: 'Bác sĩ chuyên khoa', value: doctors.data, icon: 'person-outline' as const },
    { label: 'Chuyên khoa', value: query.data.stats.specialtyCount, icon: 'medkit-outline' as const },
    { label: 'Cơ sở', value: query.data.stats.branchCount, icon: 'business-outline' as const },
    {
      label: 'Đánh giá hài lòng',
      value: query.data.stats.averageRating ? query.data.stats.averageRating.toFixed(1) : '5.0',
      icon: 'star-outline' as const,
    },
  ]

  return (
    <View className="border-y border-amber-200/80 bg-amber-50/70 px-3 py-5">
      <View className="flex-row flex-wrap">
        {stats.map((item) => (
          <View key={item.label} className="w-1/2 flex-row items-center gap-3 px-2 py-3">
            <View className="h-11 w-11 items-center justify-center rounded-full border border-amber-300 bg-white">
              <Ionicons name={item.icon} size={20} color="#d97706" />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-2xl font-extrabold text-amber-600">{item.value}</Text>
              <Text className="text-[11px] font-bold uppercase tracking-wide text-slate-700">{item.label}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  )
})
