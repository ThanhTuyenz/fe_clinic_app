import React, { useState, useEffect, useMemo } from 'react'
import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Calendar, LocaleConfig } from 'react-native-calendars'
import { formatDateVi, getTodayDateString, normalizeBirthDate } from '../../utils/date'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Input, Button, CccdScannerModal } from '../common'
import { SelectModal } from '../common/SelectModal'
import { ParsedCccd } from '../../utils/cccdParser'
import { getNativeCameraModule } from '../common/NativeCccdCamera'
import { getProvinces, getWards, parseAndMatchVietnamAddress } from '../../utils/vietnamAddressParser'
import {
  patientProfileService,
  PatientProfile,
  CreatePatientProfilePayload,
} from '../../services/patientProfileService'

LocaleConfig.locales.vi ??= {
  monthNames: Array.from({ length: 12 }, (_, i) => `Tháng ${i + 1}`),
  monthNamesShort: Array.from({ length: 12 }, (_, i) => `Th${i + 1}`),
  dayNames: ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'],
  dayNamesShort: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  today: 'Hôm nay',
}
LocaleConfig.defaultLocale = 'vi'

interface CreateProfileModalProps {
  visible: boolean
  onClose: () => void
  onSuccess: (profile: PatientProfile) => void
  defaultPhone?: string
  initialData?: PatientProfile | null
}

export const CreateProfileModal: React.FC<CreateProfileModalProps> = ({
  visible,
  onClose,
  onSuccess,
  defaultPhone = '',
  initialData = null,
}) => {
  const insets = useSafeAreaInsets()
  const [showScanner, setShowScanner] = useState(false)
  const [showBirthDatePicker, setShowBirthDatePicker] = useState(false)
  const [showBirthYears, setShowBirthYears] = useState(false)
  const [birthCalendarMonth, setBirthCalendarMonth] = useState(getTodayDateString)
  const today = getTodayDateString()
  const birthYears = useMemo(() => Array.from({ length: Number(today.slice(0, 4)) },
    (_, index) => Number(today.slice(0, 4)) - index), [today])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pickerMode, setPickerMode] = useState<'province' | 'ward' | 'bloodGroup' | null>(null)
  const [heightText, setHeightText] = useState('')
  const [weightText, setWeightText] = useState('')
  const [form, setForm] = useState<CreatePatientProfilePayload>({
    fullName: '',
    phoneNumber: defaultPhone,
    dateOfBirth: '',
    gender: 'MALE',
    nationalId: '',
    healthInsuranceNumber: '',
    relationshipToAccount: 'OTHER',
    address: '',
    provinceCode: '',
    provinceName: '',
    wardCode: '',
    wardName: '',
    streetAddress: '',
    medicalHistory: '',
    allergies: '',
    familyHistory: '',
    smokingStatus: null,
    alcoholUse: null,
    activityLevel: null,
    pregnancyStatus: null,
    isBreastfeeding: null,
    bloodGroup: '',
  })

  const provincesList = useMemo(() => getProvinces(), [])
  const wardsList = useMemo(() => getWards(form.provinceCode || ''), [form.provinceCode])

  useEffect(() => {
    if (visible) {
      setShowBirthDatePicker(false)
      setShowBirthYears(false)
      setPickerMode(null)
      // Load the module while the form is open; camera access starts only after tapping scan.
      if (Platform.OS !== 'web') getNativeCameraModule()
      if (initialData) {
        const fullAddr =
          initialData.address?.trim() ||
          [
            initialData.streetAddress,
            initialData.wardName,
            initialData.provinceName,
          ]
            .filter(Boolean)
            .join(', ') ||
          ''

        const matched = fullAddr ? parseAndMatchVietnamAddress(fullAddr) : null
        const provinceCode = initialData.provinceCode || matched?.provinceCode || ''
        const provinceName = initialData.provinceName || matched?.provinceName || ''
        const wardCode = initialData.wardCode || matched?.wardCode || ''
        const wardName = initialData.wardName || matched?.wardName || ''
        const streetAddress = initialData.streetAddress || matched?.streetAddress || fullAddr

        const dob = normalizeBirthDate(initialData.dateOfBirth || '') || ''

        setHeightText(initialData.height != null ? String(initialData.height) : '')
        setWeightText(initialData.weight != null ? String(initialData.weight) : '')
        setForm({
          fullName: initialData.fullName || '',
          phoneNumber: initialData.phoneNumber || defaultPhone,
          dateOfBirth: dob,
          gender: (initialData.gender as any) || 'MALE',
          nationalId: initialData.identityCardNumber || initialData.nationalId || '',
          healthInsuranceNumber: initialData.healthInsuranceNumber || '',
          relationshipToAccount:
            initialData.relationshipToAccount ||
            (initialData.id === 'self' || initialData.isMainProfile ? 'SELF' : 'OTHER'),
          address: fullAddr,
          provinceCode,
          provinceName,
          wardCode,
          wardName,
          streetAddress,
          medicalHistory: initialData.medicalHistory || '',
          allergies: initialData.allergies || '',
          familyHistory: initialData.familyHistory || '',
          smokingStatus: initialData.smokingStatus || null,
          alcoholUse: initialData.alcoholUse || null,
          activityLevel: initialData.activityLevel || null,
          pregnancyStatus: initialData.pregnancyStatus || null,
          isBreastfeeding: initialData.isBreastfeeding ?? null,
          bloodGroup: initialData.bloodGroup || '',
        })
      } else {
        setHeightText('')
        setWeightText('')
        setForm({
          fullName: '',
          phoneNumber: defaultPhone,
          dateOfBirth: '',
          gender: 'MALE',
          nationalId: '',
          healthInsuranceNumber: '',
          relationshipToAccount: 'OTHER',
          address: '',
          provinceCode: '',
          provinceName: '',
          wardCode: '',
          wardName: '',
          streetAddress: '',
          medicalHistory: '',
          allergies: '',
          familyHistory: '',
          smokingStatus: null,
          alcoholUse: null,
          activityLevel: null,
          pregnancyStatus: null,
          isBreastfeeding: null,
          bloodGroup: '',
        })
      }
    }
  }, [visible, defaultPhone, initialData])

  const handleCccdScanned = (parsed: ParsedCccd) => {
    const matched = parsed.address ? parseAndMatchVietnamAddress(parsed.address) : null
    setForm((prev) => ({
      ...prev,
      fullName: parsed.fullName,
      nationalId: parsed.nationalId,
      dateOfBirth: normalizeBirthDate(parsed.dateOfBirth) || '',
      gender: parsed.gender,
      address: parsed.address || prev.address,
      provinceCode: matched?.provinceCode || prev.provinceCode,
      provinceName: matched?.provinceName || prev.provinceName,
      wardCode: matched?.wardCode || prev.wardCode,
      wardName: matched?.wardName || prev.wardName,
      streetAddress: matched?.streetAddress || parsed.address || prev.streetAddress,
    }))
  }

  const handleSubmit = async () => {
    if (!form.fullName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập họ và tên bệnh nhân.')
      return
    }
    if (!form.phoneNumber?.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập số điện thoại liên hệ.')
      return
    }
    if (!normalizeBirthDate(form.dateOfBirth)) {
      Alert.alert('Ngày sinh không hợp lệ', 'Vui lòng chọn ngày sinh bệnh nhân từ lịch.')
      return
    }
    if (!form.provinceCode || !form.wardCode || !form.streetAddress?.trim()) {
      Alert.alert('Thiếu địa chỉ', 'Vui lòng chọn Tỉnh/Thành phố, Phường/Xã và nhập địa chỉ cụ thể.')
      return
    }

    const parsedHeight = heightText.trim() ? Number(heightText) : undefined
    const parsedWeight = weightText.trim() ? Number(weightText) : undefined
    const formattedAddress = [form.streetAddress?.trim(), form.wardName, form.provinceName]
      .filter(Boolean)
      .join(', ')

    const payloadBase: CreatePatientProfilePayload = {
      ...form,
      address: formattedAddress,
      streetAddress: form.streetAddress?.trim(),
      medicalHistory: form.medicalHistory?.trim() || undefined,
      allergies: form.allergies?.trim() || undefined,
      familyHistory: form.familyHistory?.trim() || null,
      bloodGroup: form.bloodGroup || undefined,
      height: parsedHeight && Number.isFinite(parsedHeight) ? parsedHeight : undefined,
      weight: parsedWeight && Number.isFinite(parsedWeight) ? parsedWeight : undefined,
      pregnancyStatus: form.gender === 'FEMALE' ? form.pregnancyStatus : null,
      isBreastfeeding: form.gender === 'FEMALE' ? form.isBreastfeeding : null,
    }

    try {
      setIsSubmitting(true)
      let res: PatientProfile
      if (initialData?.id && initialData.id !== 'self') {
        res = await patientProfileService.updatePatientProfile(String(initialData.id), payloadBase)
        Alert.alert('Thành công', `Đã cập nhật thông tin cho ${res.fullName}.`)
      } else {
        const payload: CreatePatientProfilePayload = {
          ...payloadBase,
          isMainProfile:
            initialData?.id === 'self' ||
            initialData?.isMainProfile ||
            form.relationshipToAccount === 'SELF',
        }
        res = await patientProfileService.createPatientProfile(payload)
        Alert.alert(
          'Thành công',
          `Đã ${initialData?.id === 'self' ? 'cập nhật' : 'tạo'} hồ sơ cho ${res.fullName}.`
        )
      }
      onSuccess(res)
      onClose()
    } catch (err: any) {
      Alert.alert(
        initialData?.id && initialData.id !== 'self' ? 'Cập nhật thất bại' : 'Lưu hồ sơ thất bại',
        err.message || 'Không thể lưu hồ sơ. Vui lòng thử lại.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const RELATIONSHIPS = [
    { key: 'SELF', label: 'Bản thân' },
    { key: 'SPOUSE', label: 'Vợ/Chồng' },
    { key: 'CHILD', label: 'Con ruột' },
    { key: 'PARENT', label: 'Bố/Mẹ' },
    { key: 'OTHER', label: 'Người thân khác' },
  ]

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-slate-900/60 justify-end"
        >
          <View
            className="bg-white rounded-t-2xl max-h-[92%] flex-col overflow-hidden"
            style={{ paddingBottom: insets.bottom }}
          >
            {/* Header */}
            <View className="flex-row items-center justify-between px-5 py-3.5 border-b border-slate-100">
              <Text className="text-base font-bold text-slate-900">
                {showBirthDatePicker ? 'Chọn ngày sinh' : initialData ? 'Xem chi tiết & Cập nhật hồ sơ' : 'Thêm hồ sơ bệnh nhân mới'}
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onClose}
                className="p-1 items-center justify-center ml-2"
                style={{ outline: 'none' } as any}
              >
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            {showBirthDatePicker && (
              <View className="px-4 pb-4">
                <TouchableOpacity
                  onPress={() => showBirthYears ? setShowBirthYears(false) : setShowBirthDatePicker(false)}
                  accessibilityRole="button"
                  className="flex-row items-center py-3"
                >
                  <Ionicons name="chevron-back" size={18} color="#047857" />
                  <Text className="text-sm text-emerald-700 ml-1">
                    {showBirthYears ? 'Quay lại lịch' : 'Quay lại hồ sơ'}
                  </Text>
                </TouchableOpacity>
                {showBirthYears ? (
                  <FlatList
                    style={{ height: 320 }}
                    data={birthYears}
                    numColumns={4}
                    keyExtractor={year => String(year)}
                    keyboardShouldPersistTaps="handled"
                    renderItem={({ item: year }) => (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`Chọn năm ${year}`}
                        onPress={() => {
                          setBirthCalendarMonth(`${String(year).padStart(4, '0')}-${birthCalendarMonth.slice(5, 7)}-01`)
                          setShowBirthYears(false)
                        }}
                        className={`flex-1 m-1 py-3 rounded-lg items-center ${Number(birthCalendarMonth.slice(0, 4)) === year ? 'bg-emerald-600' : 'bg-slate-50'}`}
                      >
                        <Text className={Number(birthCalendarMonth.slice(0, 4)) === year ? 'text-white font-semibold' : 'text-slate-700'}>
                          {year}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                ) : (
                  <>
                    <Text className="text-xs text-slate-500 text-center mb-1">Nhấn vào tháng/năm để chọn nhanh năm sinh</Text>
                    <Calendar
                      key={birthCalendarMonth}
                      current={birthCalendarMonth}
                      maxDate={today}
                      firstDay={1}
                      disableAllTouchEventsForDisabledDays
                      onMonthChange={month => setBirthCalendarMonth(month.dateString)}
                      renderHeader={() => (
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel="Chọn năm sinh"
                          onPress={() => setShowBirthYears(true)}
                          className="flex-row items-center px-3 py-2"
                        >
                          <Text className="text-base font-bold text-slate-800">
                            Tháng {Number(birthCalendarMonth.slice(5, 7))} / {birthCalendarMonth.slice(0, 4)}
                          </Text>
                          <Ionicons name="chevron-down" size={16} color="#047857" style={{ marginLeft: 6 }} />
                        </TouchableOpacity>
                      )}
                      markedDates={form.dateOfBirth ? {
                        [form.dateOfBirth]: { selected: true, selectedColor: '#059669' },
                      } : {}}
                      onDayPress={day => {
                        const dateOfBirth = normalizeBirthDate(day.dateString)
                        if (!dateOfBirth) return
                        setForm(previous => ({ ...previous, dateOfBirth }))
                        setShowBirthDatePicker(false)
                      }}
                      theme={{ arrowColor: '#059669', todayTextColor: '#059669', selectedDayBackgroundColor: '#059669' }}
                    />
                  </>
                )}
              </View>
            )}

            <ScrollView
              style={{ flexShrink: 1, display: showBirthDatePicker ? 'none' : 'flex' }}
              contentContainerStyle={{ padding: 20 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Quick Scan CCCD Banner */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowScanner(true)}
                className="flex-row items-center justify-between bg-white border border-slate-200/90 rounded-lg px-3.5 py-3 mb-4"
                style={{ outline: 'none' } as any}
              >
                <View className="flex-row items-center flex-1 pr-2">
                  <Ionicons name="qr-code-outline" size={22} color="#2563eb" style={{ marginRight: 10 }} />
                  <Text className="text-xs font-bold text-slate-800">
                    Quét mã QR trên CCCD
                  </Text>
                </View>
                <View className="border border-blue-600 bg-white px-3 py-1.5 rounded">
                  <Text className="text-xs font-bold text-blue-600">Quét ngay</Text>
                </View>
              </TouchableOpacity>

              {/* Form Fields */}
              <Input
                label="Họ và tên bệnh nhân *"
                placeholder="Ví dụ: NGUYỄN VĂN AN"
                value={form.fullName}
                onChangeText={(val) => setForm((p) => ({ ...p, fullName: val }))}
              />

              <Input
                label="Số điện thoại liên hệ *"
                placeholder="Ví dụ: 0912345678"
                keyboardType="phone-pad"
                value={form.phoneNumber}
                onChangeText={(val) => setForm((p) => ({ ...p, phoneNumber: val }))}
              />

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">Ngày sinh *</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Chọn ngày sinh"
                    disabled={isSubmitting}
                    onPress={() => {
                      Keyboard.dismiss()
                      setBirthCalendarMonth(normalizeBirthDate(form.dateOfBirth) || today)
                      setShowBirthYears(false)
                      setShowBirthDatePicker(true)
                    }}
                    className="flex-row items-center justify-between border border-slate-200 rounded-lg px-3.5 h-[46px] bg-slate-50/60 mb-3.5"
                  >
                    <Text className={form.dateOfBirth ? 'text-sm text-slate-800' : 'text-sm text-slate-400'}>
                      {form.dateOfBirth ? formatDateVi(form.dateOfBirth) : 'Chọn ngày sinh'}
                    </Text>
                    <Ionicons name="calendar-outline" size={18} color="#64748b" />
                  </TouchableOpacity>
                </View>

                {/* Giới tính */}
                <View className="flex-1">
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">Giới tính *</Text>
                  <View className="flex-row border border-slate-200 rounded-lg overflow-hidden h-[46px] bg-white">
                    <TouchableOpacity
                      onPress={() => setForm((p) => ({ ...p, gender: 'MALE' }))}
                      className={`flex-1 items-center justify-center ${
                        form.gender === 'MALE' ? 'bg-slate-900' : 'bg-white'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          form.gender === 'MALE' ? 'text-white' : 'text-slate-600 font-medium'
                        }`}
                      >
                        Nam
                      </Text>
                    </TouchableOpacity>
                    <View className="w-[1px] bg-slate-200" />
                    <TouchableOpacity
                      onPress={() => setForm((p) => ({ ...p, gender: 'FEMALE' }))}
                      className={`flex-1 items-center justify-center ${
                        form.gender === 'FEMALE' ? 'bg-slate-900' : 'bg-white'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          form.gender === 'FEMALE' ? 'text-white' : 'text-slate-600 font-medium'
                        }`}
                      >
                        Nữ
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <Input
                label="Số thẻ Căn cước công dân (12 số)"
                placeholder="001201012345"
                keyboardType="numeric"
                value={form.nationalId}
                onChangeText={(val) => setForm((p) => ({ ...p, nationalId: val }))}
              />

              <Input
                label="Mã thẻ BHYT (nếu có)"
                placeholder="DN4791234567890"
                value={form.healthInsuranceNumber}
                onChangeText={(val) => setForm((p) => ({ ...p, healthInsuranceNumber: val }))}
              />

              {/* Địa chỉ: Tỉnh/TP & Phường/Xã (Select giống web) + Địa chỉ cụ thể */}
              <View className="flex-row gap-3 mb-3.5">
                <View className="flex-1">
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">
                    Tỉnh / Thành phố *
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      Keyboard.dismiss()
                      setPickerMode('province')
                    }}
                    className="flex-row items-center justify-between border border-slate-200 rounded-lg px-3 h-[46px] bg-white"
                  >
                    <Text
                      numberOfLines={1}
                      className={`text-xs flex-1 mr-1 ${
                        form.provinceName ? 'text-slate-800 font-medium' : 'text-slate-400'
                      }`}
                    >
                      {form.provinceName || 'Chọn Tỉnh/Thành'}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#64748b" />
                  </TouchableOpacity>
                </View>

                <View className="flex-1">
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">
                    Phường / Xã *
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={!form.provinceCode}
                    onPress={() => {
                      Keyboard.dismiss()
                      setPickerMode('ward')
                    }}
                    className={`flex-row items-center justify-between border border-slate-200 rounded-lg px-3 h-[46px] ${
                      form.provinceCode ? 'bg-white' : 'bg-slate-100'
                    }`}
                  >
                    <Text
                      numberOfLines={1}
                      className={`text-xs flex-1 mr-1 ${
                        form.wardName ? 'text-slate-800 font-medium' : 'text-slate-400'
                      }`}
                    >
                      {form.wardName || 'Chọn Phường/Xã'}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#64748b" />
                  </TouchableOpacity>
                </View>
              </View>

              <Input
                label="Địa chỉ cụ thể (Số nhà, tên đường, xóm...) *"
                placeholder="Số nhà, đường, thôn/xóm..."
                value={form.streetAddress}
                onChangeText={(val) => setForm((p) => ({ ...p, streetAddress: val }))}
              />

              {/* Quan hệ với tài khoản */}
              <View className="mb-5">
                <Text className="text-xs font-semibold text-slate-700 mb-2">
                  Mối quan hệ với chủ tài khoản
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {RELATIONSHIPS.map((rel) => {
                    const isSelected = form.relationshipToAccount === rel.key
                    return (
                      <TouchableOpacity
                        key={rel.key}
                        activeOpacity={0.7}
                        onPress={() => setForm((p) => ({ ...p, relationshipToAccount: rel.key }))}
                        className={`px-3 py-2 rounded-lg border ${
                          isSelected
                            ? 'bg-slate-900 border-slate-900'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <Text
                          className={`text-xs ${
                            isSelected ? 'text-white font-bold' : 'text-slate-600 font-medium'
                          }`}
                        >
                          {rel.label}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </View>

              {/* Khảo sát thể trạng & Tiền sử sức khỏe (Tùy chọn) */}
              <View className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 mb-4">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-xs font-bold text-slate-900">
                    Thông tin thể trạng & Tiền sử sức khỏe
                  </Text>
                  <View className="bg-slate-200/70 px-2 py-0.5 rounded">
                    <Text className="text-[10px] font-semibold text-slate-600">Tùy chọn</Text>
                  </View>
                </View>
                <Text className="text-[11px] text-slate-500 mb-3.5">
                  Giúp bác sĩ nắm bắt tiền sử y khoa và chẩn đoán chính xác hơn
                </Text>

                {/* Chiều cao, Cân nặng, Nhóm máu */}
                <View className="flex-row gap-2.5">
                  <View className="flex-1">
                    <Input
                      label="Chiều cao (cm)"
                      placeholder="170"
                      keyboardType="numeric"
                      value={heightText}
                      onChangeText={setHeightText}
                    />
                  </View>
                  <View className="flex-1">
                    <Input
                      label="Cân nặng (kg)"
                      placeholder="65"
                      keyboardType="numeric"
                      value={weightText}
                      onChangeText={setWeightText}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs font-semibold text-slate-700 mb-1.5">Nhóm máu</Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        Keyboard.dismiss()
                        setPickerMode('bloodGroup')
                      }}
                      className="flex-row items-center justify-between border border-slate-200 rounded-lg px-2.5 h-[46px] bg-white mb-3.5"
                    >
                      <Text className={`text-xs ${form.bloodGroup ? 'text-slate-800 font-semibold' : 'text-slate-400'}`}>
                        {form.bloodGroup || 'Chọn'}
                      </Text>
                      <Ionicons name="chevron-down" size={14} color="#64748b" />
                    </TouchableOpacity>
                  </View>
                </View>

                {(() => {
                  const h = Number(heightText)
                  const w = Number(weightText)
                  if (h > 50 && w > 10) {
                    const bmi = +(w / ((h / 100) * (h / 100))).toFixed(1)
                    const label =
                      bmi < 18.5
                        ? 'Thiếu cân'
                        : bmi < 23
                          ? 'Thể trạng bình thường'
                          : bmi < 25
                            ? 'Thừa cân nhẹ (Tiền béo phì)'
                            : 'Béo phì'
                    return (
                      <View className="bg-white border border-slate-200 rounded-lg px-3 py-2 mb-3.5 flex-row items-center justify-between">
                        <Text className="text-xs text-slate-600 font-medium">Chỉ số BMI: <Text className="font-bold text-slate-900">{bmi}</Text></Text>
                        <Text className="text-xs font-semibold text-emerald-700">{label}</Text>
                      </View>
                    )
                  }
                  return null
                })()}

                <Input
                  label="Tiền sử bệnh lý mạn tính"
                  placeholder="Ví dụ: Tăng huyết áp 3 năm, Đái tháo đường type 2..."
                  value={form.medicalHistory}
                  onChangeText={(val) => setForm((p) => ({ ...p, medicalHistory: val }))}
                />
                <View className="flex-row flex-wrap gap-1.5 -mt-1.5 mb-3.5">
                  {[
                    'Tăng huyết áp',
                    'Đái tháo đường',
                    'Tim mạch',
                    'Đau dạ dày / Trào ngược',
                    'Hen suyễn',
                    'Thoái hóa khớp',
                    'Rối loạn mỡ máu',
                    'Viêm gan B',
                  ].map((item) => {
                    const curVal = form.medicalHistory || ''
                    const selected = curVal.includes(item)
                    return (
                      <TouchableOpacity
                        key={item}
                        activeOpacity={0.7}
                        onPress={() => {
                          setForm((prev) => {
                            const cur = prev.medicalHistory || ''
                            const escaped = item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
                            const updated = cur.includes(item)
                              ? cur.replace(new RegExp(`(^|,\\s*)${escaped}`, 'g'), '').replace(/^,\s*/, '').trim()
                              : cur
                                ? `${cur}, ${item}`
                                : item
                            return { ...prev, medicalHistory: updated }
                          })
                        }}
                        className={`px-2.5 py-1 rounded-lg border ${
                          selected ? 'bg-emerald-50 border-emerald-400' : 'bg-white border-slate-200'
                        }`}
                      >
                        <Text className={`text-[11px] font-medium ${selected ? 'text-emerald-800 font-semibold' : 'text-slate-600'}`}>
                          {selected ? item : `+ ${item}`}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>

                <Input
                  label="Tiền sử dị ứng (Thuốc, thức ăn, thời tiết...)"
                  placeholder="Ví dụ: Dị ứng Penicillin, dị ứng hải sản..."
                  value={form.allergies}
                  onChangeText={(val) => setForm((p) => ({ ...p, allergies: val }))}
                />
                <View className="flex-row flex-wrap gap-1.5 -mt-1.5 mb-3.5">
                  {[
                    'Không có tiền sử dị ứng',
                    'Kháng sinh Penicillin / Amoxicillin',
                    'Kháng viêm NSAID (Aspirin, Ibuprofen)',
                    'Hải sản / Tôm cua',
                    'Phấn hoa / Bụi nhà',
                    'Thuốc cản quang / Thuốc tê',
                  ].map((item) => {
                    const curVal = form.allergies || ''
                    const selected = curVal.includes(item)
                    return (
                      <TouchableOpacity
                        key={item}
                        activeOpacity={0.7}
                        onPress={() => {
                          setForm((prev) => {
                            if (item === 'Không có tiền sử dị ứng') {
                              return {
                                ...prev,
                                allergies: prev.allergies === item ? '' : item,
                              }
                            }
                            const cur = (prev.allergies || '').replace('Không có tiền sử dị ứng', '').trim()
                            const escaped = item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
                            const updated = cur.includes(item)
                              ? cur.replace(new RegExp(`(^|,\\s*)${escaped}`, 'g'), '').replace(/^,\s*/, '').trim()
                              : cur
                                ? `${cur}, ${item}`
                                : item
                            return { ...prev, allergies: updated }
                          })
                        }}
                        className={`px-2.5 py-1 rounded-lg border ${
                          selected ? 'bg-amber-50 border-amber-400' : 'bg-white border-slate-200'
                        }`}
                      >
                        <Text className={`text-[11px] font-medium ${selected ? 'text-amber-900 font-semibold' : 'text-slate-600'}`}>
                          {selected ? item : `+ ${item}`}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>

                <Input
                  label="Tiền sử bệnh trong gia đình"
                  placeholder="Ví dụ: Bố mắc đái tháo đường..."
                  value={form.familyHistory ?? ''}
                  onChangeText={(val) => setForm((p) => ({ ...p, familyHistory: val }))}
                />
                <View className="flex-row flex-wrap gap-1.5 -mt-1.5 mb-3.5">
                  {['Không ghi nhận', 'Tim mạch', 'Đái tháo đường', 'Ung thư', 'Đột quỵ'].map((item) => {
                    const current = (form.familyHistory || '').split(', ').filter(Boolean)
                    const selected = current.includes(item)
                    return (
                      <TouchableOpacity
                        key={item}
                        activeOpacity={0.7}
                        onPress={() => {
                          if (item === 'Không ghi nhận') {
                            setForm((p) => ({ ...p, familyHistory: p.familyHistory === item ? '' : item }))
                            return
                          }
                          const next = current.filter((v) => v !== 'Không ghi nhận')
                          const updated = selected ? next.filter((v) => v !== item) : [...next, item]
                          setForm((p) => ({ ...p, familyHistory: updated.join(', ') }))
                        }}
                        className={`px-2.5 py-1 rounded-lg border ${
                          selected ? 'bg-emerald-50 border-emerald-400' : 'bg-white border-slate-200'
                        }`}
                      >
                        <Text className={`text-[11px] font-medium ${selected ? 'text-emerald-800 font-semibold' : 'text-slate-600'}`}>
                          {selected ? item : `+ ${item}`}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>

                {/* Hút thuốc lá */}
                <View className="mb-3">
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">Hút thuốc lá</Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {[
                      { key: 'NEVER', label: 'Không hút thuốc' },
                      { key: 'FORMER', label: 'Đã ngừng hút' },
                      { key: 'OCCASIONAL', label: 'Thỉnh thoảng' },
                      { key: 'DAILY', label: 'Hằng ngày' },
                    ].map((opt) => {
                      const active = form.smokingStatus === opt.key
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          onPress={() => setForm((p) => ({ ...p, smokingStatus: active ? null : opt.key }))}
                          className={`px-2.5 py-1.5 rounded-lg border ${
                            active ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200'
                          }`}
                        >
                          <Text className={`text-[11px] ${active ? 'text-emerald-800 font-bold' : 'text-slate-600'}`}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                </View>

                {/* Sử dụng rượu bia */}
                <View className="mb-3">
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">Sử dụng rượu bia</Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {[
                      { key: 'NEVER', label: 'Không sử dụng' },
                      { key: 'OCCASIONAL', label: 'Thỉnh thoảng' },
                      { key: 'FREQUENT', label: 'Thường xuyên' },
                    ].map((opt) => {
                      const active = form.alcoholUse === opt.key
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          onPress={() => setForm((p) => ({ ...p, alcoholUse: active ? null : opt.key }))}
                          className={`px-2.5 py-1.5 rounded-lg border ${
                            active ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200'
                          }`}
                        >
                          <Text className={`text-[11px] ${active ? 'text-emerald-800 font-bold' : 'text-slate-600'}`}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                </View>

                {/* Mức độ vận động */}
                <View className={form.gender === 'FEMALE' ? 'mb-3' : 'mb-0'}>
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">Mức độ vận động</Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {[
                      { key: 'LOW', label: 'Ít vận động' },
                      { key: 'MODERATE', label: 'Vận động trung bình' },
                      { key: 'HIGH', label: 'Vận động thường xuyên' },
                    ].map((opt) => {
                      const active = form.activityLevel === opt.key
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          onPress={() => setForm((p) => ({ ...p, activityLevel: active ? null : opt.key }))}
                          className={`px-2.5 py-1.5 rounded-lg border ${
                            active ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200'
                          }`}
                        >
                          <Text className={`text-[11px] ${active ? 'text-emerald-800 font-bold' : 'text-slate-600'}`}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                </View>

                {/* Thai kỳ & cho con bú (chỉ hiện khi Nữ) */}
                {form.gender === 'FEMALE' && (
                  <View className="pt-3 mt-1 border-t border-slate-200">
                    <Text className="text-xs font-bold text-slate-800 mb-2">Thai kỳ & cho con bú</Text>
                    <Text className="text-xs font-semibold text-slate-700 mb-1.5">Tình trạng thai kỳ</Text>
                    <View className="flex-row flex-wrap gap-1.5 mb-3">
                      {[
                        { key: 'NOT_PREGNANT', label: 'Không mang thai' },
                        { key: 'PREGNANT', label: 'Đang mang thai' },
                        { key: 'PLANNING', label: 'Dự định mang thai' },
                      ].map((opt) => {
                        const active = form.pregnancyStatus === opt.key
                        return (
                          <TouchableOpacity
                            key={opt.key}
                            onPress={() => setForm((p) => ({ ...p, pregnancyStatus: active ? null : opt.key }))}
                            className={`px-2.5 py-1.5 rounded-lg border ${
                              active ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200'
                            }`}
                          >
                            <Text className={`text-[11px] ${active ? 'text-emerald-800 font-bold' : 'text-slate-600'}`}>
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        )
                      })}
                    </View>

                    <Text className="text-xs font-semibold text-slate-700 mb-1.5">Đang cho con bú</Text>
                    <View className="flex-row gap-2">
                      {[
                        { value: true, label: 'Có' },
                        { value: false, label: 'Không' },
                      ].map((opt) => {
                        const active = form.isBreastfeeding === opt.value
                        return (
                          <TouchableOpacity
                            key={opt.label}
                            onPress={() => setForm((p) => ({ ...p, isBreastfeeding: active ? null : opt.value }))}
                            className={`px-3 py-1.5 rounded-lg border ${
                              active ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200'
                            }`}
                          >
                            <Text className={`text-[11px] ${active ? 'text-emerald-800 font-bold' : 'text-slate-600'}`}>
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        )
                      })}
                    </View>
                  </View>
                )}
              </View>

            </ScrollView>

            {/* Keep actions above the Android navigation bar while the form scrolls. */}
            <View className="flex-row gap-3 px-5 py-3 border-t border-slate-100 bg-white" style={{ display: showBirthDatePicker ? 'none' : 'flex' }}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onClose}
                className="flex-1 py-3 rounded-lg border border-slate-200 items-center justify-center bg-white"
              >
                <Text className="text-xs font-semibold text-slate-700">Hủy</Text>
              </TouchableOpacity>

              <Button
                title={initialData?.id ? 'Lưu thay đổi' : 'Lưu hồ sơ bệnh nhân'}
                singleLine
                onPress={handleSubmit}
                isLoading={isSubmitting}
                className="py-3 rounded-lg"
                style={{ flex: 2 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Sub-modal: Scanner */}
      <CccdScannerModal
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onSuccess={handleCccdScanned}
      />

      {/* Sub-modal: Select Tỉnh/Thành phố, Phường/Xã, Nhóm máu */}
      <SelectModal
        visible={pickerMode !== null}
        onClose={() => setPickerMode(null)}
        title={
          pickerMode === 'province'
            ? 'Chọn Tỉnh / Thành phố'
            : pickerMode === 'ward'
              ? 'Chọn Phường / Xã'
              : 'Chọn nhóm máu'
        }
        searchPlaceholder={
          pickerMode === 'province'
            ? 'Tìm Tỉnh / Thành phố...'
            : pickerMode === 'ward'
              ? 'Tìm Phường / Xã...'
              : 'Tìm nhóm máu...'
        }
        selectedId={
          pickerMode === 'province'
            ? form.provinceCode
            : pickerMode === 'ward'
              ? form.wardCode
              : form.bloodGroup
        }
        options={
          pickerMode === 'province'
            ? provincesList.map((p) => ({ id: p.code, title: p.name }))
            : pickerMode === 'ward'
              ? wardsList.map((w) => ({ id: w.code, title: w.name }))
              : ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => ({
                  id: bg,
                  title: bg,
                }))
        }
        onSelect={(option) => {
          if (pickerMode === 'province') {
            setForm((p) => ({
              ...p,
              provinceCode: String(option.id),
              provinceName: option.title,
              wardCode: '',
              wardName: '',
            }))
          } else if (pickerMode === 'ward') {
            setForm((p) => ({
              ...p,
              wardCode: String(option.id),
              wardName: option.title,
            }))
          } else if (pickerMode === 'bloodGroup') {
            setForm((p) => ({
              ...p,
              bloodGroup: String(option.id),
            }))
          }
        }}
      />
    </>
  )
}
