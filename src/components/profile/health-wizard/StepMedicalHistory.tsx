import React from 'react'
import { Text, TextInput, TouchableOpacity, View } from 'react-native'

const MEDICAL_SUGGESTIONS = [
  'Không có',
  'Tăng huyết áp',
  'Đái tháo đường',
  'Rối loạn mỡ máu',
  'Tim mạch',
  'Đau dạ dày / Trào ngược',
  'Viêm gan B / Gan nhiễm mỡ',
  'Hen suyễn',
  'Bệnh tuyến giáp',
  'Bệnh thận mạn',
  'Gout / Xương khớp',
]

const ALLERGY_SUGGESTIONS = [
  'Không có',
  'Kháng sinh (Penicillin)',
  'Thuốc giảm đau / NSAID',
  'Hải sản',
  'Sữa / Đậu phộng',
  'Phấn hoa',
  'Lông thú cưng',
  'Thời tiết / Bụi mịn',
]

const FAMILY_SUGGESTIONS = [
  'Không có',
  'Đái tháo đường',
  'Tăng huyết áp',
  'Bệnh tim mạch',
  'Ung thư',
  'Đột quỵ',
  'Rối loạn mỡ máu',
  'Bệnh tuyến giáp',
  'Hen suyễn',
]

export interface StepMedicalHistoryProps {
  medicalHistory: string
  onChangeMedicalHistory: (val: string) => void
  allergies: string
  onChangeAllergies: (val: string) => void
  familyHistory: string
  onChangeFamilyHistory: (val: string) => void
}

const isItemSelected = (current: string, item: string): boolean => {
  const parts = current
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean)
  if (item === 'Không có') return parts.length === 1 && parts[0] === 'không có'
  return parts.some((p) => p === item.toLowerCase() || p.includes(item.toLowerCase()))
}

const toggleSuggestion = (current: string, setter: (val: string) => void, item: string) => {
  if (item === 'Không có') {
    setter(isItemSelected(current, 'Không có') ? '' : 'Không có')
    return
  }
  const parts = current
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p && p.toLowerCase() !== 'không có')

  const idx = parts.findIndex((p) => p.toLowerCase() === item.toLowerCase())
  if (idx >= 0) {
    parts.splice(idx, 1)
  } else {
    parts.push(item)
  }
  setter(parts.join(', '))
}

const SuggestionChips: React.FC<{
  items: string[]
  currentValue: string
  onToggle: (item: string) => void
}> = ({ items, currentValue, onToggle }) => (
  <View className="flex-row flex-wrap gap-2">
    {items.map((item) => {
      const selected = isItemSelected(currentValue, item)
      return (
        <TouchableOpacity
          key={item}
          onPress={() => onToggle(item)}
          className={`px-3 py-1.5 rounded-lg border ${
            selected ? 'bg-primary-50 border-primary-500' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <Text
            className={`text-xs ${
              selected ? 'text-primary-700 font-semibold' : 'text-slate-700'
            }`}
          >
            {item === 'Không có' || selected ? item : `+ ${item}`}
          </Text>
        </TouchableOpacity>
      )
    })}
  </View>
)

export const StepMedicalHistory: React.FC<StepMedicalHistoryProps> = ({
  medicalHistory,
  onChangeMedicalHistory,
  allergies,
  onChangeAllergies,
  familyHistory,
  onChangeFamilyHistory,
}) => {
  return (
    <View className="gap-5">
      <View className="gap-3">
        <Text className="text-sm font-bold text-slate-900">Tiền sử bệnh nền / Mạn tính</Text>
        <TextInput
          value={medicalHistory}
          onChangeText={onChangeMedicalHistory}
          multiline
          numberOfLines={3}
          placeholder="VD: Tăng huyết áp, viêm dạ dày, tiểu đường..."
          className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900"
          style={{ textAlignVertical: 'top', minHeight: 76 }}
        />
        <SuggestionChips
          items={MEDICAL_SUGGESTIONS}
          currentValue={medicalHistory}
          onToggle={(item) => toggleSuggestion(medicalHistory, onChangeMedicalHistory, item)}
        />
      </View>

      <View className="pt-5 border-t border-slate-100 gap-3">
        <Text className="text-sm font-bold text-slate-900">Tiền sử dị ứng (thuốc / thực phẩm)</Text>
        <TextInput
          value={allergies}
          onChangeText={onChangeAllergies}
          multiline
          numberOfLines={2}
          placeholder="VD: Dị ứng hải sản, penicillin..."
          className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900"
          style={{ textAlignVertical: 'top', minHeight: 56 }}
        />
        <SuggestionChips
          items={ALLERGY_SUGGESTIONS}
          currentValue={allergies}
          onToggle={(item) => toggleSuggestion(allergies, onChangeAllergies, item)}
        />
      </View>

      <View className="pt-5 border-t border-slate-100 gap-3">
        <Text className="text-sm font-bold text-slate-900">Tiền sử bệnh gia đình</Text>
        <TextInput
          value={familyHistory}
          onChangeText={onChangeFamilyHistory}
          multiline
          numberOfLines={2}
          placeholder="VD: Bố bị tiểu đường, mẹ tăng huyết áp..."
          className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900"
          style={{ textAlignVertical: 'top', minHeight: 64 }}
        />
        <SuggestionChips
          items={FAMILY_SUGGESTIONS}
          currentValue={familyHistory}
          onToggle={(item) => toggleSuggestion(familyHistory, onChangeFamilyHistory, item)}
        />
      </View>
    </View>
  )
}
