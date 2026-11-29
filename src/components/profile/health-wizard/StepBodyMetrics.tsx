import React from 'react'
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import type { PatientProfile } from '../../../services/patientProfileService'

const BLOOD_GROUPS = ['A', 'B', 'AB', 'O', 'Chưa rõ']

export interface StepBodyMetricsProps {
  profiles: PatientProfile[]
  loadingProfiles: boolean
  selectedProfileId: string
  onSelectProfile: (id: string) => void
  onOpenCreateModal: () => void
  height: string
  onChangeHeight: (val: string) => void
  weight: string
  onChangeWeight: (val: string) => void
  bmiValue: string | null
  bloodGroup: string
  onSelectBloodGroup: (bg: string) => void
}

export const StepBodyMetrics: React.FC<StepBodyMetricsProps> = ({
  profiles,
  loadingProfiles,
  selectedProfileId,
  onSelectProfile,
  onOpenCreateModal,
  height,
  onChangeHeight,
  weight,
  onChangeWeight,
  bmiValue,
  bloodGroup,
  onSelectBloodGroup,
}) => {
  return (
    <View className="gap-5">
      <View>
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-sm font-bold text-slate-900">Chọn hồ sơ khám bệnh</Text>
          <TouchableOpacity onPress={onOpenCreateModal}>
            <Text className="text-xs font-semibold text-primary-700">+ Thêm hồ sơ</Text>
          </TouchableOpacity>
        </View>

        {loadingProfiles ? (
          <ActivityIndicator size="small" color="#28a745" className="py-4" />
        ) : profiles.length === 0 ? (
          <TouchableOpacity
            onPress={onOpenCreateModal}
            className="py-4 px-3 rounded-xl border border-dashed border-primary-300 bg-primary-50 items-center"
          >
            <Text className="text-xs font-semibold text-primary-700">
              Chưa có hồ sơ nào. Nhấn để tạo hồ sơ đầu tiên
            </Text>
          </TouchableOpacity>
        ) : (
          <View className="gap-2">
            {profiles.map((p) => {
              const active = p.id === selectedProfileId
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => onSelectProfile(p.id)}
                  className={`p-3 rounded-xl border flex-row items-center justify-between ${
                    active ? 'bg-primary-50 border-primary-500' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <View className="flex-1 mr-2">
                    <Text className={`text-sm font-bold ${active ? 'text-primary-800' : 'text-slate-900'}`}>
                      {p.fullName}
                    </Text>
                    <Text className="text-xs text-slate-500 mt-0.5">
                      {p.gender === 'FEMALE' ? 'Nữ' : p.gender === 'MALE' ? 'Nam' : 'Khác'}
                      {p.dateOfBirth ? ` • ${p.dateOfBirth.slice(0, 10)}` : ''}
                    </Text>
                  </View>
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={active ? '#16a34a' : '#94a3b8'}
                  />
                </TouchableOpacity>
              )
            })}
          </View>
        )}
      </View>

      <View className="pt-5 border-t border-slate-100 gap-3.5">
        <Text className="text-sm font-bold text-slate-900">Chỉ số cơ thể</Text>

        <View className="flex-row gap-3">
          <View className="flex-1">
            <Text className="text-xs font-semibold text-slate-600 mb-1.5">Chiều cao (cm)</Text>
            <TextInput
              value={height}
              onChangeText={onChangeHeight}
              keyboardType="numeric"
              placeholder="VD: 168"
              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900"
            />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-semibold text-slate-600 mb-1.5">Cân nặng (kg)</Text>
            <TextInput
              value={weight}
              onChangeText={onChangeWeight}
              keyboardType="numeric"
              placeholder="VD: 60"
              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900"
            />
          </View>
        </View>

        {bmiValue && (
          <View className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 flex-row items-center justify-between">
            <Text className="text-xs font-medium text-emerald-800">Chỉ số BMI ước tính</Text>
            <Text className="text-sm font-bold text-emerald-800">{bmiValue}</Text>
          </View>
        )}

        <View>
          <Text className="text-xs font-semibold text-slate-600 mb-2">Nhóm máu</Text>
          <View className="flex-row flex-wrap gap-2">
            {BLOOD_GROUPS.map((bg) => {
              const active = bloodGroup === bg
              return (
                <TouchableOpacity
                  key={bg}
                  onPress={() => onSelectBloodGroup(bg)}
                  className={`px-3.5 py-2 rounded-xl border ${
                    active ? 'bg-primary-600 border-primary-600' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-slate-700'}`}>
                    {bg}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
      </View>
    </View>
  )
}
