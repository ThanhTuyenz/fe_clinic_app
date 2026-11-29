import React from 'react'
import { Text, TouchableOpacity, View, useWindowDimensions } from 'react-native'
import { Image } from 'expo-image'
import { Doctor } from '../../types/doctor'
import { formatCurrencyVi } from '../../utils/date'

export interface DoctorCardProps {
  doctor: Doctor
  onSelect: (doctor: Doctor) => void
}

export const DoctorCard: React.FC<DoctorCardProps> = ({ doctor, onSelect }) => {
  const docName = (doctor.full_name || doctor.fullName || doctor.name || 'Bác sĩ').trim()
  const docSpecialty =
    typeof doctor.specialty === 'object'
      ? doctor.specialty?.name
      : doctor.specialty || doctor.specialty_name || 'Đa khoa'

  // Làm sạch học vị, tránh lỗi lặp
  const raw = docName
  const cleanName = raw
    .replace(/^(Phó\s+Giáo\s+sư|Giáo\s+sư|Tiến\s+sĩ|Thạc\s+sĩ|Bác\s+sĩ\s+CKII|Bác\s+sĩ\s+CKI|Bác\s+sĩ|PGS\.?\s*TS\.?\s*BS\.?|PGS\.?\s*TS\.?|PGS\.?|GS\.?\s*TS\.?\s*BS\.?|GS\.?\s*TS\.?|GS\.?|TS\.?\s*BS\.?|TS\.?|ThS\.?\s*BS\.?|ThS\.?|BS\.?\s*CKII|BS\.?\s*CKI|BS\.?|CKII|CKI|,\s*|\.\s*|\s+)+/gi, '')
    .trim()

  const rankStr = ((doctor as any).academicRank || (doctor as any).academic_rank || doctor.title || '').trim()
  let displayName = `BS. ${cleanName}`

  if (rankStr) {
    let r = rankStr
      .replace(/Phó\s+Giáo\s+sư/gi, 'PGS.')
      .replace(/Giáo\s+sư/gi, 'GS.')
      .replace(/Tiến\s+sĩ/gi, 'TS.')
      .replace(/Thạc\s+sĩ/gi, 'ThS.')
      .replace(/Bác\s+sĩ\s+CKII/gi, 'BS. CKII')
      .replace(/Bác\s+sĩ\s+CKI/gi, 'BS. CKI')
      .replace(/Bác\s+sĩ/gi, 'BS.')
      .replace(/,\s*/g, ' ')
      .replace(/\.+/g, '.')
      .replace(/\s+/g, ' ')
      .trim()

    if (!/BS\b/i.test(r)) {
      r = `${r} BS.`
    }
    r = r.replace(/\s*BS\.?$/i, ' BS')
    displayName = `${r} ${cleanName}`
  } else {
    const prefixMatch = raw.match(/^(Phó\s+Giáo\s+sư|Giáo\s+sư|Tiến\s+sĩ|Thạc\s+sĩ|PGS|GS|TS|ThS|BS|Bác sĩ)/i)
    if (prefixMatch) {
      let prefix = raw.slice(0, raw.length - cleanName.length).trim()
      prefix = prefix
        .replace(/Phó\s+Giáo\s+sư/gi, 'PGS.')
        .replace(/Giáo\s+sư/gi, 'GS.')
        .replace(/Tiến\s+sĩ/gi, 'TS.')
        .replace(/Thạc\s+sĩ/gi, 'ThS.')
        .replace(/Bác\s+sĩ/gi, 'BS.')
        .replace(/,\s*/g, ' ')
        .replace(/\.+/g, '.')
        .replace(/\s+/g, ' ')
        .trim()
      displayName = `${prefix} ${cleanName}`
    }
  }

  const { width: screenWidth } = useWindowDimensions()
  const cardWidth = Math.min(220, Math.max(145, Math.floor((screenWidth - 62) / 2)))
  const fee = doctor.consultation_fee ?? (doctor as any).consultationFee ?? doctor.price ?? 0

  return (
    <View
      className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden justify-between"
      style={{ width: cardWidth, marginRight: 22 }}
    >
      {/* Ảnh bìa bác sĩ tràn viền */}
      <View className="h-24 w-full bg-slate-100 relative">
        <Image
          source={{ uri: doctor.avatar }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={200}
        />
      </View>

      {/* Nội dung thông tin bác sĩ */}
      <View className="p-3 flex-1 justify-between">
        <View>
          <View style={{ minHeight: 36, justifyContent: 'flex-start' }}>
            <Text numberOfLines={2} className="text-[13px] font-extrabold text-slate-900 leading-[18px]">
              {displayName}
            </Text>
          </View>

          <View style={{ minHeight: 30, justifyContent: 'flex-start', marginTop: 3 }}>
            <Text numberOfLines={2} className="text-[11px] text-slate-500 leading-4">
              Chuyên khoa {docSpecialty}
              {doctor.experience_years ? ` • ${doctor.experience_years} năm kinh nghiệm` : ''}
            </Text>
          </View>
        </View>

        {/* Phần giá & nút bấm */}
        <View className="mt-2 pt-2 border-t border-slate-100">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[11px] text-slate-400 font-medium">Giá khám</Text>
            <Text className="text-[13px] font-bold text-slate-800">{formatCurrencyVi(fee)}</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onSelect(doctor)}
            className="w-full bg-primary-600 active:bg-primary-800 py-2 rounded-lg items-center justify-center shadow-2xs"
          >
            <Text className="text-xs font-semibold text-white">Đặt khám ngay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}
