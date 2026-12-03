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

  const fee = Number(doctor.consultation_fee ?? (doctor as any).consultationFee ?? doctor.price ?? 0)
  const years = doctor.experience_years || (doctor as any).experienceYears
  const rating = Number((doctor as any).ratingAverage ?? (doctor as any).rating ?? 0)
  const avatar = doctor.avatar || 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&auto=format&fit=crop&q=80'
  const { width: screenWidth } = useWindowDimensions()

  return (
    <View
      className="mr-4 items-center justify-between rounded-lg border border-slate-200 bg-white p-2.5"
      style={{ width: Math.max(150, (screenWidth - 56) / 2) }}
    >
      <View className="w-full items-center">
        <View className="w-full items-center">
          <Image source={{ uri: avatar }} style={{ width: 58, height: 58, borderRadius: 29 }} contentFit="cover" />
          <View className="mt-1 w-full items-center">
            <Text numberOfLines={1} className="text-center text-[9px] font-bold uppercase text-emerald-700">{docSpecialty}</Text>
            <Text numberOfLines={2} className="mt-0.5 text-center text-[11px] font-bold leading-4 text-slate-900">{displayName}</Text>
            <Text numberOfLines={1} className="mt-0.5 text-center text-[9px] text-slate-500">
              {rating > 0 ? `★ ${rating.toFixed(1)} • ` : ''}
              {years ? `${years} năm kinh nghiệm` : 'Nhiều năm kinh nghiệm'}
            </Text>
          </View>
        </View>
        <Text numberOfLines={2} className="hidden">
          {doctor.bio || 'Bác sĩ chuyên khoa có nhiều năm kinh nghiệm trong thăm khám và điều trị.'}
        </Text>
      </View>
      <View className="mt-2.5 w-full items-center pt-1">
        <View className="hidden">
          <Text className="text-[11px] text-slate-400">Giá khám từ</Text>
          <Text className="mt-0.5 text-[12px] font-extrabold text-slate-900">{formatCurrencyVi(fee || 300000)}</Text>
        </View>
        <TouchableOpacity onPress={() => onSelect(doctor)} className="w-full items-center rounded-lg bg-primary-600 px-2 py-2.5">
          <Text className="text-xs font-bold text-white">Đặt lịch ngay</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
