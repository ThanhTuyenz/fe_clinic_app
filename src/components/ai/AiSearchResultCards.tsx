import { useState } from 'react'
import { Image, Text, TouchableOpacity, View } from 'react-native'
import type { AiBookingPreferences, AiDoctorCard, AiPackageCard } from '../../services/aiService'
import { resolveDoctorAvatarUrl } from '../../services/doctorService'
import { formatCurrencyVi } from '../../utils/date'

export function AiDoctorCardItem({
  doctor,
  preferences,
  disabled,
  onBook,
}: {
  doctor: AiDoctorCard
  preferences?: AiBookingPreferences
  disabled?: boolean
  onBook: (doctor: AiDoctorCard, preferences?: AiBookingPreferences) => void
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const source = doctor.avatarUrl?.trim() || null
  const initials = doctor.fullName.trim().split(/\s+/).slice(-2).map(part => part[0]).join('').toUpperCase()
  const displayName = doctor.title ? `${doctor.title} ${doctor.fullName}` : doctor.fullName

  return (
    <View className="mt-3 flex-row items-start gap-3 rounded-xl border border-slate-200 bg-white p-3">
      <View className="h-20 w-16 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
        {source && source !== failedUrl ? (
          <Image
            source={{ uri: resolveDoctorAvatarUrl(source) }}
            accessibilityLabel={`Ảnh bác sĩ ${doctor.fullName}`}
            style={{ width: 64, height: 80 }}
            resizeMode="cover"
            onError={() => setFailedUrl(source)}
          />
        ) : (
          <Text className="text-lg font-semibold text-slate-500">{initials || 'BS'}</Text>
        )}
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-sm font-semibold leading-5 text-slate-900">{displayName}</Text>
        <Text className="mt-0.5 text-xs leading-5 text-slate-600">{doctor.specialtyName}</Text>
        <Text className="text-xs leading-5 text-slate-500">{doctor.branchName}</Text>
        <View className="mt-2 flex-row items-center justify-between gap-2">
          <View>
            <Text className="text-[10px] text-slate-400">Phí khám</Text>
            <Text className="text-sm font-semibold text-slate-900">
              {formatCurrencyVi(doctor.consultationFee)}
            </Text>
          </View>
          <TouchableOpacity
            disabled={disabled}
            onPress={() => onBook(doctor, preferences)}
            activeOpacity={0.7}
            className="rounded-lg bg-primary-600 px-3.5 py-2"
          >
            <Text className="text-xs font-semibold text-white">Đặt lịch</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}

export function AiPackageCardItem({
  pkg,
  preferences,
  disabled,
  onBook,
  onDetail,
}: {
  pkg: AiPackageCard
  preferences?: AiBookingPreferences
  disabled?: boolean
  onBook: (pkg: AiPackageCard, preferences?: AiBookingPreferences) => void
  onDetail: (packageId: string) => void
}) {
  return (
    <View className="mt-2.5 rounded-xl border border-slate-200/80 bg-primary-50/40 p-3.5">
      <View className="flex-row items-start justify-between gap-2">
        <Text className="flex-1 text-sm font-semibold leading-5 text-slate-900">{pkg.name}</Text>
        <Text className="text-sm font-semibold text-slate-900">{formatCurrencyVi(pkg.price)}</Text>
      </View>
      {pkg.description ? (
        <Text numberOfLines={2} className="mt-1 text-xs leading-5 text-slate-500">
          {pkg.description}
        </Text>
      ) : null}
      {pkg.branches?.length ? (
        <Text className="mt-1.5 text-[11px] text-slate-600">
          Chi nhánh: {pkg.branches.map(b => b.name).join(', ')}
        </Text>
      ) : null}
      <View className="mt-3 flex-row items-center justify-between gap-2">
        <TouchableOpacity
          disabled={disabled}
          onPress={() => onBook(pkg, preferences)}
          activeOpacity={0.7}
          className="rounded-lg bg-primary-600 px-3.5 py-2"
        >
          <Text className="text-xs font-semibold text-white">Đặt lịch</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onDetail(pkg.id)}
          className="px-2 py-1.5"
        >
          <Text className="text-xs font-medium text-slate-600 underline">Chi tiết</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
