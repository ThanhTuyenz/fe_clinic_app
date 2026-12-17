import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { bookingService } from '../../services/bookingService'
import { appointmentService } from '../../services/appointmentService'
import type { Appointment } from '../../types/appointment'
import { formatDateVi } from '../../utils/date'

interface SlotOption {
  id: string
  startTime: string
  endTime: string
  remainingSlots: number
  isCurrent: boolean
}

interface Props {
  visible: boolean
  appointment: Appointment
  onClose: () => void
  onSuccess: () => void
}

export function RescheduleModal({ visible, appointment, onClose, onSuccess }: Props) {
  const [dates, setDates] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [slots, setSlots] = useState<SlotOption[]>([])
  const [selectedSlotId, setSelectedSlotId] = useState('')
  const [loadingDates, setLoadingDates] = useState(false)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const methodCode = appointment.bookingMethod?.code
  const isHealthPackage = methodCode === 'HEALTH_PACKAGE'
  const branchId = appointment.branch?.id ? String(appointment.branch.id) : ''
  const doctorId = appointment.doctor?.id ? String(appointment.doctor.id) : undefined
  const packageId = appointment.healthPackage?.id || (appointment as any).servicePackageId || undefined
  const currentDate = String(appointment.appointmentDate || appointment.appointment_date || '').slice(0, 10)
  const currentStart = String(appointment.startTime || '').slice(0, 5)

  useEffect(() => {
    if (!visible) return
    let cancelled = false
    setError(null)
    setSelectedSlotId('')

    async function loadDates() {
      setLoadingDates(true)
      try {
        const res = await bookingService.getBookingSlots({
          bookingMethodCode: methodCode,
          branchId,
          doctorId,
          servicePackageId: packageId ? String(packageId) : undefined,
        })
        if (cancelled) return
        const todayStr = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10)
        const future = res.availableDates.filter(d => d >= todayStr)
        setDates(future)
        setSelectedDate(future.includes(currentDate) ? currentDate : (future[0] || ''))
      } catch (err: any) {
        if (!cancelled) setError(err?.response?.data?.message || err?.message || 'Không tải được ngày khám khả dụng.')
      } finally {
        if (!cancelled) setLoadingDates(false)
      }
    }
    void loadDates()
    return () => { cancelled = true }
  }, [visible, methodCode, branchId, doctorId, packageId, currentDate])

  useEffect(() => {
    if (!visible || !selectedDate) return
    let cancelled = false
    setSelectedSlotId('')
    setError(null)

    async function loadSlots() {
      setLoadingSlots(true)
      try {
        const res = await bookingService.getBookingSlots({
          bookingMethodCode: methodCode,
          branchId,
          doctorId,
          servicePackageId: packageId ? String(packageId) : undefined,
          date: selectedDate,
        })
        if (cancelled) return
        const mapped: SlotOption[] = isHealthPackage
          ? res.slots
              .filter(s => !s.isFull && s.remainingSlots > 0)
              .map(s => ({
                id: String(s.receptionSlotId || s.representativeSlotId),
                startTime: s.startTime.slice(0, 5),
                endTime: s.endTime.slice(0, 5),
                remainingSlots: s.remainingSlots,
                isCurrent: selectedDate === currentDate && s.startTime.slice(0, 5) === currentStart,
              }))
          : res.slots.flatMap(s =>
              s.doctors
                .filter(d => !doctorId || String(d.doctorId) === doctorId)
                .filter(d => d.remainingSlots > 0)
                .map(d => ({
                  id: String(d.slotId),
                  startTime: s.startTime.slice(0, 5),
                  endTime: s.endTime.slice(0, 5),
                  remainingSlots: d.remainingSlots,
                  isCurrent: selectedDate === currentDate && s.startTime.slice(0, 5) === currentStart,
                })),
            )
        setSlots(mapped)
      } catch (err: any) {
        if (!cancelled) {
          setSlots([])
          setError(err?.response?.data?.message || err?.message || 'Không tải được khung giờ.')
        }
      } finally {
        if (!cancelled) setLoadingSlots(false)
      }
    }
    void loadSlots()
    return () => { cancelled = true }
  }, [visible, selectedDate, methodCode, branchId, doctorId, packageId, isHealthPackage, currentDate, currentStart])

  const handleConfirm = async () => {
    if (!selectedSlotId || submitting) return
    const slotNum = Number(selectedSlotId)
    if (!Number.isInteger(slotNum) || slotNum <= 0) {
      setError('Khung giờ đã chọn không hợp lệ.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const payload = isHealthPackage
        ? { newReceptionSlotId: slotNum, reason: 'Người bệnh đổi khung giờ' }
        : { newScheduleSlotId: slotNum, reason: 'Người bệnh đổi khung giờ' }
      const res = await appointmentService.rescheduleAppointment(appointment.id, payload)
      Alert.alert('Đổi lịch thành công', res?.message || 'Đã cập nhật lịch khám mới.')
      onSuccess()
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Không thể đổi lịch hẹn.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { if (!submitting) onClose() }}>
      <View className="flex-1 bg-slate-900/50 justify-end">
        <View className="bg-white rounded-t-2xl p-5 max-h-[85%]">
          <View className="flex-row items-center justify-between pb-3 border-b border-slate-100">
            <View>
              <Text className="text-base font-bold text-slate-900">Đổi lịch khám</Text>
              <Text className="text-xs text-slate-500 mt-0.5">Chọn ngày và khung giờ mới còn trống</Text>
            </View>
            <TouchableOpacity disabled={submitting} onPress={onClose} className="p-1.5 rounded-full bg-slate-100">
              <Ionicons name="close" size={18} color="#334155" />
            </TouchableOpacity>
          </View>

          <ScrollView className="mt-4" showsVerticalScrollIndicator={false}>
            {loadingDates ? (
              <View className="py-8 items-center">
                <ActivityIndicator color="#28a745" />
                <Text className="text-xs text-slate-500 mt-2">Đang tải ngày khám khả dụng...</Text>
              </View>
            ) : dates.length === 0 ? (
              <Text className="text-xs text-slate-500 text-center py-6">
                Hiện chưa có ngày khám khác khả dụng để đổi.
              </Text>
            ) : (
              <>
                <Text className="text-xs font-bold text-slate-700 mb-2">1. Chọn ngày khám mới</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
                  <View className="flex-row gap-2">
                    {dates.map(date => {
                      const active = date === selectedDate
                      return (
                        <TouchableOpacity
                          key={date}
                          onPress={() => setSelectedDate(date)}
                          className={`px-3 py-2 rounded-lg border ${
                            active ? 'bg-primary-600 border-primary-600' : 'bg-white border-slate-200'
                          }`}
                        >
                          <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-slate-700'}`}>
                            {formatDateVi(date)}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                </ScrollView>

                <Text className="text-xs font-bold text-slate-700 mb-2">2. Chọn khung giờ mới</Text>
                {loadingSlots ? (
                  <View className="py-6 items-center">
                    <ActivityIndicator color="#28a745" />
                  </View>
                ) : slots.length === 0 ? (
                  <Text className="text-xs text-slate-500 py-4 text-center">
                    Không còn khung giờ trống trong ngày này.
                  </Text>
                ) : (
                  <View className="flex-row flex-wrap gap-2 mb-4">
                    {slots.map(slot => {
                      const active = slot.id === selectedSlotId
                      return (
                        <TouchableOpacity
                          key={slot.id}
                          disabled={slot.isCurrent}
                          onPress={() => setSelectedSlotId(slot.id)}
                          className={`px-3 py-2 rounded-lg border ${
                            slot.isCurrent
                              ? 'bg-slate-100 border-slate-200 opacity-50'
                              : active
                                ? 'bg-primary-50 border-primary-600'
                                : 'bg-white border-slate-200'
                          }`}
                        >
                          <Text
                            className={`text-xs font-bold ${
                              active ? 'text-primary-800' : 'text-slate-800'
                            }`}
                          >
                            {slot.startTime} - {slot.endTime}
                          </Text>
                          <Text className="text-[10px] text-slate-500 mt-0.5">
                            {slot.isCurrent ? 'Giờ hiện tại' : `Còn ${slot.remainingSlots} chỗ`}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                )}
              </>
            )}

            {error ? (
              <View className="rounded-lg bg-rose-50 border border-rose-200 p-3 mb-3">
                <Text className="text-xs text-rose-700">{error}</Text>
              </View>
            ) : null}
          </ScrollView>

          <TouchableOpacity
            disabled={!selectedSlotId || submitting}
            onPress={() => void handleConfirm()}
            className={`mt-2 py-3 rounded-lg items-center justify-center ${
              !selectedSlotId || submitting ? 'bg-primary-600/50' : 'bg-primary-600'
            }`}
          >
            <Text className="text-xs font-bold text-white">
              {submitting ? 'Đang đổi lịch...' : 'Xác nhận đổi lịch'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}
