import React from 'react'
import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Doctor } from '../../types/doctor'
import { DoctorCard } from './DoctorCard'
import { SectionHeading } from './SectionHeading'

export interface DoctorsSectionProps {
  doctors: Doctor[]
  isLoading?: boolean
  searchQuery?: string
  onSelectDoctor: (doctor: Doctor) => void
  onViewAll: () => void
}

export const DoctorsSection: React.FC<DoctorsSectionProps> = ({
  doctors,
  isLoading,
  searchQuery,
  onSelectDoctor,
  onViewAll,
}) => {
  return (
    <View className="bg-white pb-2 pt-8">
      <SectionHeading
        eyebrow="Chuyên gia VitaCare"
        title="Đội ngũ bác sĩ nổi bật"
        actionLabel="Xem tất cả bác sĩ"
        onAction={onViewAll}
      />

      {isLoading ? (
        <ActivityIndicator size="small" color="#28a745" className="py-8" />
      ) : doctors.length === 0 ? (
        <View className="bg-white mx-5 p-6 rounded-lg border border-slate-100 items-center justify-center">
          <Ionicons name="medical-outline" size={32} color="#cbd5e1" />
          <Text className="text-slate-400 text-xs text-center mt-2 font-medium">
            {searchQuery ? 'Không tìm thấy bác sĩ phù hợp với từ khóa' : 'Chưa có dữ liệu bác sĩ'}
          </Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20 }}
        >
          {doctors.slice(0, 8).map((doc) => (
            <DoctorCard key={doc.id} doctor={doc} onSelect={onSelectDoctor} />
          ))}
        </ScrollView>
      )}
    </View>
  )
}
