import React from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'

const SMOKING_OPTIONS = [
  { value: 'NEVER', label: 'Không hút' },
  { value: 'FORMER', label: 'Đã bỏ' },
  { value: 'OCCASIONAL', label: 'Thỉnh thoảng' },
  { value: 'DAILY', label: 'Hàng ngày' },
]

const ALCOHOL_OPTIONS = [
  { value: 'NEVER', label: 'Không uống' },
  { value: 'OCCASIONAL', label: 'Thỉnh thoảng' },
  { value: 'FREQUENT', label: 'Thường xuyên' },
]

const ACTIVITY_OPTIONS = [
  { value: 'LOW', label: 'Ít vận động' },
  { value: 'MODERATE', label: 'Trung bình' },
  { value: 'HIGH', label: 'Thường xuyên' },
]

const PREGNANCY_OPTIONS = [
  { value: 'NOT_PREGNANT', label: 'Không mang thai' },
  { value: 'PLANNING', label: 'Đang dự định' },
  { value: 'PREGNANT', label: 'Đang mang thai' },
]

export interface StepLifestyleProps {
  isFemale: boolean
  smokingStatus: string
  onChangeSmokingStatus: (val: string) => void
  alcoholUse: string
  onChangeAlcoholUse: (val: string) => void
  activityLevel: string
  onChangeActivityLevel: (val: string) => void
  pregnancyStatus: string
  onChangePregnancyStatus: (val: string) => void
  isBreastfeeding: boolean
  onToggleBreastfeeding: () => void
}

const OptionGroup: React.FC<{
  title: string
  options: { value: string; label: string }[]
  selected: string
  onSelect: (val: string) => void
}> = ({ title, options, selected, onSelect }) => (
  <View>
    <Text className="text-sm font-bold text-slate-900 mb-2.5">{title}</Text>
    <View className="flex-row flex-wrap gap-2">
      {options.map((opt) => {
        const active = selected === opt.value
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onSelect(opt.value)}
            className={`px-3.5 py-2 rounded-xl border ${
              active ? 'bg-primary-600 border-primary-600' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-slate-700'}`}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        )
      })}
    </View>
  </View>
)

export const StepLifestyle: React.FC<StepLifestyleProps> = ({
  isFemale,
  smokingStatus,
  onChangeSmokingStatus,
  alcoholUse,
  onChangeAlcoholUse,
  activityLevel,
  onChangeActivityLevel,
  pregnancyStatus,
  onChangePregnancyStatus,
  isBreastfeeding,
  onToggleBreastfeeding,
}) => {
  return (
    <View className="gap-5">
      <OptionGroup
        title="Thói quen hút thuốc"
        options={SMOKING_OPTIONS}
        selected={smokingStatus}
        onSelect={onChangeSmokingStatus}
      />

      <OptionGroup
        title="Sử dụng rượu bia"
        options={ALCOHOL_OPTIONS}
        selected={alcoholUse}
        onSelect={onChangeAlcoholUse}
      />

      <OptionGroup
        title="Mức độ vận động"
        options={ACTIVITY_OPTIONS}
        selected={activityLevel}
        onSelect={onChangeActivityLevel}
      />

      {isFemale && (
        <View className="pt-2 border-t border-slate-100 gap-3">
          <OptionGroup
            title="Thông tin thai sản"
            options={PREGNANCY_OPTIONS}
            selected={pregnancyStatus}
            onSelect={onChangePregnancyStatus}
          />

          <TouchableOpacity
            onPress={onToggleBreastfeeding}
            className="flex-row items-center gap-2.5 py-1"
          >
            <Ionicons
              name={isBreastfeeding ? 'checkbox' : 'square-outline'}
              size={20}
              color={isBreastfeeding ? '#16a34a' : '#64748b'}
            />
            <Text className="text-xs font-medium text-slate-700">Đang cho con bú</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )
}
