import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import type { AiProposal, InChatBookingTarget } from '../../services/aiService'
import { bookingService, type BookingSlot } from '../../services/bookingService'
import { patientProfileService, type PatientProfile } from '../../services/patientProfileService'
import { voucherService, type Voucher } from '../../services/voucherService'
import { useAuthStore } from '../../store/useAuthStore'
import { formatCurrencyVi } from '../../utils/date'

const PACKAGE_METHODS = [
  { code: 'SPECIALTY_EXAM', label: 'Khám chuyên khoa' },
  { code: 'AFTER_HOURS', label: 'Khám ngoài giờ' },
]

const DOCTOR_METHODS = [
  { code: 'CONSULTATION', label: 'Khám trực tiếp' },
  { code: 'ONLINE_CONSULTATION', label: 'Tư vấn trực tuyến' },
]

function buildUpcomingDays(count = 7): Array<{ iso: string; label: string; sub: string }> {
  const days: Array<{ iso: string; label: string; sub: string }> = []
  const now = new Date()
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getTime() + i * 86_400_000)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const iso = `${yyyy}-${mm}-${dd}`
    const label = i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : d.getDay() === 0 ? 'CN' : `Thứ ${d.getDay() + 1}`
    days.push({ iso, label, sub: `${dd}/${mm}` })
  }
  return days
}

export interface AiInChatBookingFormProps {
  target: InChatBookingTarget
  disabled?: boolean
  onCancel: () => void
  onLogin: () => void
  onSubmitQuery: (queryMessage: string) => void
  onDirectConfirm: (payload: {
    proposal: AiProposal
    profileId: string
    voucherCode?: string
    discountAmount?: number
  }) => void
}

export function AiInChatBookingForm({
  target,
  disabled = false,
  onCancel,
  onLogin,
  onSubmitQuery,
  onDirectConfirm,
}: AiInChatBookingFormProps) {
  const isAuthenticated = useAuthStore(state => Boolean(state.user?.id))
  const upcomingDays = useMemo(() => buildUpcomingDays(7), [])

  const initialBranches = useMemo(() => {
    if (target.type === 'doctor') {
      return target.doctor.branchId
        ? [{ id: String(target.doctor.branchId), name: target.doctor.branchName }]
        : []
    }
    return (target.pkg.branches || []).map(b => ({ id: String(b.id), name: b.name }))
  }, [target])

  const preferredBranchId = target.preferences?.branchId ? String(target.preferences.branchId) : ''
  const [branches, setBranches] = useState(initialBranches)
  const [branchId, setBranchId] = useState(
    (preferredBranchId && initialBranches.some(b => b.id === preferredBranchId) ? preferredBranchId : '') ||
      initialBranches[0]?.id ||
      '',
  )

  const allMethods = target.type === 'doctor' ? DOCTOR_METHODS : PACKAGE_METHODS
  const fixedMethod =
    target.type === 'doctor'
      ? target.doctor.bookingMethodCode || ''
      : target.pkg.bookingMethodCode && PACKAGE_METHODS.some(m => m.code === target.pkg.bookingMethodCode)
        ? target.pkg.bookingMethodCode
        : ''
  const methodOptions = fixedMethod ? allMethods.filter(m => m.code === fixedMethod) : allMethods
  const [methodCode, setMethodCode] = useState(fixedMethod || methodOptions[0].code)

  const [selectedDate, setSelectedDate] = useState(
    target.preferences?.date ? target.preferences.date.slice(0, 10) : '',
  )
  const [hasManualDate, setHasManualDate] = useState(Boolean(target.preferences?.date))
  const [slots, setSlots] = useState<BookingSlot[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [selectedStartTime, setSelectedStartTime] = useState('')

  const [profiles, setProfiles] = useState<PatientProfile[]>([])
  const [loadingProfiles, setLoadingProfiles] = useState(false)
  const [profileId, setProfileId] = useState('')

  const [vouchers, setVouchers] = useState<Voucher[]>([])
  const [selectedVoucherCode, setSelectedVoucherCode] = useState('')
  const [discountAmount, setDiscountAmount] = useState(0)
  const [validatingVoucher, setValidatingVoucher] = useState(false)
  const [voucherError, setVoucherError] = useState<string | null>(null)

  useEffect(() => {
    if (initialBranches.length > 0) return
    let active = true
    bookingService
      .getBookingInit()
      .then(res => {
        if (!active || !res.branches?.length) return
        const list = res.branches.map((b: { id: string; name: string }) => ({
          id: String(b.id),
          name: b.name,
        }))
        setBranches(list)
        if (list.length > 0) setBranchId(prev => prev || list[0].id)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [initialBranches])

  useEffect(() => {
    if (!isAuthenticated) {
      setProfiles([])
      setProfileId('')
      return
    }
    let active = true
    setLoadingProfiles(true)
    patientProfileService
      .getPatientProfiles()
      .then(list => {
        if (!active) return
        setProfiles(list)
        if (list.length > 0) {
          const main = list.find(p => p.isMainProfile || p.relationshipToAccount === 'SELF') || list[0]
          setProfileId(main.id)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProfiles(false)
      })
    return () => {
      active = false
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    voucherService
      .getAvailableVouchers()
      .then(list => {
        if (active) setVouchers(list)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!branchId || !methodCode) {
      setSlots([])
      setSelectedStartTime('')
      return
    }
    let active = true
    setLoadingSlots(true)
    setSelectedStartTime('')
    bookingService
      .getBookingSlots({
        branchId,
        bookingMethodCode: methodCode,
        ...(target.type === 'doctor' ? { doctorId: target.doctor.id } : { servicePackageId: target.pkg.id }),
        ...(selectedDate ? { date: selectedDate } : { days: 7 }),
      })
      .then(res => {
        if (!active) return
        if (!selectedDate && res.date) {
          setSelectedDate(res.date.slice(0, 10))
        } else if (!hasManualDate && (res.slots || []).every(s => s.isFull) && res.availableDates?.length) {
          const nextAvailable = res.availableDates.find(d => d.slice(0, 10) !== selectedDate)
          if (nextAvailable) {
            setSelectedDate(nextAvailable.slice(0, 10))
            return
          }
        }
        const available = (res.slots || []).filter(s => !s.isFull)
        setSlots(available)
        if (available.length > 0) {
          const prefTime = target.preferences?.startTime
          const prefPeriod = target.preferences?.period
          const matched =
            (prefTime && available.find(s => s.startTime === prefTime)) ||
            (prefPeriod && available.find(s => s.period === prefPeriod)) ||
            available[0]
          setSelectedStartTime(matched.startTime)
        }
      })
      .catch(() => {
        if (active) setSlots([])
      })
      .finally(() => {
        if (active) setLoadingSlots(false)
      })
    return () => {
      active = false
    }
  }, [branchId, methodCode, selectedDate, hasManualDate, target])

  const selectedBranch = branches.find(b => b.id === branchId)
  const selectedMethod = methodOptions.find(m => m.code === methodCode)
  const selectedSlot = useMemo(
    () => slots.find(s => s.startTime === selectedStartTime),
    [slots, selectedStartTime],
  )

  const targetFee = useMemo(() => {
    if (target.type === 'package') return Number(target.pkg.price ?? 0)
    const slotDoctor =
      selectedSlot?.doctors.find(d => String(d.doctorId) === String(target.doctor.id)) ||
      selectedSlot?.doctors[0]
    return Number(slotDoctor?.consultationFee ?? target.doctor.consultationFee ?? 0)
  }, [target, selectedSlot])

  const handleVoucherSelect = async (code: string) => {
    if (code === selectedVoucherCode) {
      setSelectedVoucherCode('')
      setDiscountAmount(0)
      setVoucherError(null)
      return
    }
    setSelectedVoucherCode(code)
    setVoucherError(null)
    setValidatingVoucher(true)
    try {
      const res = await voucherService.validateVoucher(code, targetFee)
      if (!res?.valid) {
        setDiscountAmount(0)
        setVoucherError(res?.message || 'Mã giảm giá chưa đủ điều kiện áp dụng.')
        return
      }
      setDiscountAmount(Number(res.discountAmount || 0))
    } catch (err) {
      setDiscountAmount(0)
      setVoucherError(err instanceof Error ? err.message : 'Không thể kiểm tra mã giảm giá.')
    } finally {
      setValidatingVoucher(false)
    }
  }

  const handleSubmit = () => {
    if (!selectedBranch || !selectedMethod || !selectedDate) return

    if (selectedSlot && profileId) {
      const slotDoctor =
        target.type === 'doctor'
          ? selectedSlot.doctors.find(d => String(d.doctorId) === String(target.doctor.id)) ||
            selectedSlot.doctors[0]
          : selectedSlot.doctors[0]
      const slotId =
        target.type === 'doctor'
          ? slotDoctor?.slotId || selectedSlot.representativeSlotId || selectedSlot.receptionSlotId || ''
          : selectedSlot.representativeSlotId || slotDoctor?.slotId || selectedSlot.receptionSlotId || ''

      if (slotId) {
        const proposal: AiProposal = {
          id: `direct-${Date.now()}`,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          bookingMethodCode: selectedMethod.code,
          slotId: String(slotId),
          ...(target.type === 'package'
            ? {
                servicePackageId: String(target.pkg.id),
                packageName: target.pkg.name,
                specialtyId: target.pkg.specialtyId ? String(target.pkg.specialtyId) : undefined,
                doctorId: String(slotDoctor?.doctorId || ''),
                doctorName: slotDoctor?.doctorName || 'Bác sĩ chuyên khoa',
              }
            : {
                doctorId: String(target.doctor.id),
                doctorName: target.doctor.fullName,
                specialtyName: target.doctor.specialtyName,
              }),
          branchId: selectedBranch.id,
          branchName: selectedBranch.name,
          date: selectedDate,
          startTime: selectedSlot.startTime,
          endTime: selectedSlot.endTime,
          fee: Math.max(0, targetFee - discountAmount),
        }
        onDirectConfirm({
          proposal,
          profileId,
          voucherCode: selectedVoucherCode || undefined,
          discountAmount: discountAmount || undefined,
        })
        return
      }
    }

    const label = target.type === 'doctor' ? `bác sĩ ${target.doctor.fullName}` : `gói khám ${target.pkg.name}`
    const timeText = selectedStartTime ? ` lúc ${selectedStartTime}` : ''
    onSubmitQuery(
      `Tôi muốn đặt ${label} (${selectedMethod.label}) tại ${selectedBranch.name} vào ngày ${selectedDate}${timeText}.`,
    )
  }

  return (
    <View className="mt-3 rounded-xl border border-primary-200 bg-white p-3.5">
      <View className="flex-row items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <View className="flex-1">
          <Text className="text-[11px] font-semibold uppercase tracking-wider text-primary-700">
            Điền thông tin đặt lịch
          </Text>
          <Text className="mt-0.5 text-sm font-bold text-slate-900">
            {target.type === 'doctor' ? target.doctor.fullName : target.pkg.name}
          </Text>
        </View>
        <TouchableOpacity onPress={onCancel} className="rounded-full p-1 bg-slate-100">
          <Ionicons name="close" size={16} color="#64748b" />
        </TouchableOpacity>
      </View>

      {/* Chi nhánh */}
      <Text className="mt-3 text-xs font-semibold text-slate-700">Chi nhánh</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-1.5" contentContainerStyle={{ gap: 6 }}>
        {branches.map(b => (
          <TouchableOpacity
            key={b.id}
            onPress={() => setBranchId(b.id)}
            className={`rounded-lg border px-3 py-1.5 ${branchId === b.id ? 'border-primary-600 bg-primary-50' : 'border-slate-200 bg-slate-50'}`}
          >
            <Text className={`text-xs ${branchId === b.id ? 'font-semibold text-primary-800' : 'text-slate-700'}`}>
              {b.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Hình thức */}
      {methodOptions.length > 1 && (
        <>
          <Text className="mt-3 text-xs font-semibold text-slate-700">Hình thức khám</Text>
          <View className="mt-1.5 flex-row flex-wrap gap-1.5">
            {methodOptions.map(m => (
              <TouchableOpacity
                key={m.code}
                onPress={() => setMethodCode(m.code)}
                className={`rounded-lg border px-3 py-1.5 ${methodCode === m.code ? 'border-primary-600 bg-primary-50' : 'border-slate-200 bg-slate-50'}`}
              >
                <Text className={`text-xs ${methodCode === m.code ? 'font-semibold text-primary-800' : 'text-slate-700'}`}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      {/* Ngày khám */}
      <Text className="mt-3 text-xs font-semibold text-slate-700">Ngày khám</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-1.5" contentContainerStyle={{ gap: 6 }}>
        {upcomingDays.map(d => (
          <TouchableOpacity
            key={d.iso}
            onPress={() => {
              setHasManualDate(true)
              setSelectedDate(d.iso)
            }}
            className={`items-center rounded-lg border px-3 py-1.5 ${selectedDate === d.iso ? 'border-primary-600 bg-primary-50' : 'border-slate-200 bg-slate-50'}`}
          >
            <Text className={`text-[11px] font-semibold ${selectedDate === d.iso ? 'text-primary-800' : 'text-slate-700'}`}>
              {d.label}
            </Text>
            <Text className={`text-[10px] ${selectedDate === d.iso ? 'text-primary-700' : 'text-slate-500'}`}>
              {d.sub}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Khung giờ */}
      <Text className="mt-3 text-xs font-semibold text-slate-700">Khung giờ trống</Text>
      {loadingSlots ? (
        <ActivityIndicator className="my-2" size="small" color="#047857" />
      ) : slots.length === 0 ? (
        <Text className="mt-1 text-xs text-slate-500">Không có khung giờ trống trong ngày này.</Text>
      ) : (
        <View className="mt-1.5 flex-row flex-wrap gap-1.5">
          {slots.map(s => (
            <TouchableOpacity
              key={s.startTime}
              onPress={() => setSelectedStartTime(s.startTime)}
              className={`rounded-lg border px-2.5 py-1.5 ${selectedStartTime === s.startTime ? 'border-primary-600 bg-primary-50' : 'border-slate-200 bg-slate-50'}`}
            >
              <Text className={`text-xs ${selectedStartTime === s.startTime ? 'font-semibold text-primary-800' : 'text-slate-700'}`}>
                {s.startTime}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Hồ sơ người khám */}
      <Text className="mt-3 text-xs font-semibold text-slate-700">Hồ sơ người khám</Text>
      {!isAuthenticated ? (
        <View className="mt-1.5 flex-row items-center justify-between rounded-lg bg-slate-50 p-2.5">
          <Text className="flex-1 text-xs text-slate-600">Đăng nhập để chọn hồ sơ bệnh nhân.</Text>
          <TouchableOpacity onPress={onLogin} className="rounded-lg bg-primary-600 px-3 py-1.5">
            <Text className="text-xs font-semibold text-white">Đăng nhập</Text>
          </TouchableOpacity>
        </View>
      ) : loadingProfiles ? (
        <ActivityIndicator className="my-2" size="small" color="#047857" />
      ) : profiles.length === 0 ? (
        <Text className="mt-1 text-xs text-amber-700">Chưa có hồ sơ người khám trong tài khoản.</Text>
      ) : (
        <View className="mt-1.5 flex-row flex-wrap gap-1.5">
          {profiles.map(p => (
            <TouchableOpacity
              key={p.id}
              onPress={() => setProfileId(p.id)}
              className={`rounded-lg border px-3 py-1.5 ${profileId === p.id ? 'border-primary-600 bg-primary-50' : 'border-slate-200 bg-slate-50'}`}
            >
              <Text className={`text-xs ${profileId === p.id ? 'font-semibold text-primary-800' : 'text-slate-700'}`}>
                {p.fullName}{p.relationshipToAccount === 'SELF' ? ' (Bản thân)' : ''}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Voucher */}
      {isAuthenticated && vouchers.length > 0 && (
        <>
          <Text className="mt-3 text-xs font-semibold text-slate-700">Mã ưu đãi</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-1.5" contentContainerStyle={{ gap: 6 }}>
            {vouchers.map(v => (
              <TouchableOpacity
                key={v.code}
                disabled={validatingVoucher}
                onPress={() => { void handleVoucherSelect(v.code) }}
                className={`rounded-lg border px-2.5 py-1.5 ${selectedVoucherCode === v.code ? 'border-primary-600 bg-primary-50' : 'border-slate-200 bg-slate-50'}`}
              >
                <Text className={`text-[11px] ${selectedVoucherCode === v.code ? 'font-semibold text-primary-800' : 'text-slate-700'}`}>
                  {v.code}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {voucherError ? <Text className="mt-1 text-[11px] text-rose-600">{voucherError}</Text> : null}
        </>
      )}

      {/* Tổng phí & Submit */}
      <View className="mt-3.5 flex-row items-center justify-between border-t border-slate-100 pt-3">
        <View>
          <Text className="text-[10px] text-slate-500">Chi phí dự kiến</Text>
          <Text className="text-sm font-bold text-slate-900">
            {formatCurrencyVi(Math.max(0, targetFee - discountAmount))}
          </Text>
        </View>
        {!isAuthenticated ? (
          <TouchableOpacity
            onPress={onLogin}
            className="rounded-lg bg-primary-600 px-4 py-2.5"
          >
            <Text className="text-xs font-bold text-white">Đăng nhập để đặt lịch</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            disabled={
              disabled ||
              !selectedBranch ||
              !selectedDate ||
              loadingSlots ||
              slots.length === 0 ||
              !selectedStartTime ||
              !profileId ||
              validatingVoucher ||
              Boolean(voucherError)
            }
            onPress={handleSubmit}
            className="rounded-lg bg-primary-600 px-4 py-2.5 disabled:opacity-50"
          >
            <Text className="text-xs font-bold text-white">Tiếp tục đặt lịch</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}
