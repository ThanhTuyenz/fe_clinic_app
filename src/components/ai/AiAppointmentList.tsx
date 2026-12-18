import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Modal, Text, TouchableOpacity, View } from 'react-native'
import { appointmentService } from '../../services/appointmentService'
import type { Appointment } from '../../types/appointment'
import { formatCurrencyVi } from '../../utils/date'

const STATUS_LABELS: Record<string, { label: string; bg: string; text: string }> = {
  HOLD: { label: 'Chờ thanh toán', bg: 'bg-amber-50', text: 'text-amber-700' },
  CONFIRMED: { label: 'Đã xác nhận', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  CHECKED_IN: { label: 'Đã check-in', bg: 'bg-blue-50', text: 'text-blue-700' },
  COMPLETED: { label: 'Đã khám', bg: 'bg-slate-100', text: 'text-slate-700' },
  CANCELLED: { label: 'Đã hủy', bg: 'bg-rose-50', text: 'text-rose-700' },
}

interface AiAppointmentListProps {
  userId?: string | number
  disabled?: boolean
  onViewDetail: (id: string) => void
  onManage: () => void
  onLogin: () => void
  onCancelSuccess: (message: string) => void
}

export function AiAppointmentList({
  userId,
  disabled,
  onViewDetail,
  onManage,
  onLogin,
  onCancelSuccess,
}: AiAppointmentListProps) {
  const [items, setItems] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(Boolean(userId))
  const [error, setError] = useState<string | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null)
  const [quote, setQuote] = useState<{
    isPaid: boolean
    refundAmount: number | null
    refundRate: number | null
    quoteKey: string
    cancellationReasons: string[]
  } | null>(null)
  const [selectedReason, setSelectedReason] = useState('')
  const [cancelBusy, setCancelBusy] = useState(false)

  const loadAppointments = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const list = await appointmentService.getMyAppointments()
      setItems(list.slice(0, 5))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được lịch hẹn.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void loadAppointments()
  }, [loadAppointments])

  const openCancelModal = async (apt: Appointment) => {
    setCancelTarget(apt)
    setCancelBusy(true)
    try {
      const q = await appointmentService.getCancellationQuote(apt.id)
      setQuote(q)
      setSelectedReason(q.cancellationReasons?.[0] || 'Bận việc đột xuất')
    } catch {
      setQuote({
        isPaid: false,
        refundAmount: null,
        refundRate: null,
        quoteKey: '',
        cancellationReasons: ['Bận việc đột xuất', 'Đổi lịch khám khác', 'Không còn nhu cầu'],
      })
      setSelectedReason('Bận việc đột xuất')
    } finally {
      setCancelBusy(false)
    }
  }

  const confirmCancel = async () => {
    if (!cancelTarget || cancelBusy) return
    setCancelBusy(true)
    try {
      await appointmentService.cancelAppointment(
        cancelTarget.id,
        selectedReason || 'Khách hàng hủy qua trợ lý AI',
        quote?.quoteKey || undefined,
      )
      const label = cancelTarget.code || cancelTarget.id
      setCancelTarget(null)
      setQuote(null)
      await loadAppointments()
      onCancelSuccess(`Đã hủy lịch hẹn ${label} thành công.`)
    } catch (err) {
      Alert.alert('Không thể hủy lịch', err instanceof Error ? err.message : 'Vui lòng thử lại sau.')
    } finally {
      setCancelBusy(false)
    }
  }

  if (!userId) {
    return (
      <View className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <Text className="text-xs text-slate-600">Bạn cần đăng nhập để xem danh sách lịch hẹn.</Text>
        <TouchableOpacity onPress={onLogin} className="mt-2 self-start rounded-lg bg-primary-600 px-3 py-1.5">
          <Text className="text-xs font-semibold text-white">Đăng nhập</Text>
        </TouchableOpacity>
      </View>
    )
  }

  if (loading) return <ActivityIndicator className="my-3" size="small" color="#047857" />
  if (error) return <Text className="mt-2 text-xs text-rose-600">{error}</Text>
  if (!items.length) return <Text className="mt-2 text-xs text-slate-500">Hiện bạn chưa có lịch hẹn nào.</Text>

  return (
    <View className="mt-3 gap-2.5">
      {items.map(apt => {
        const statusUpper = String(apt.status).toUpperCase()
        const statusInfo = STATUS_LABELS[statusUpper] || { label: String(apt.status), bg: 'bg-slate-100', text: 'text-slate-700' }
        const title = apt.healthPackage?.name || apt.service?.name || (apt.doctor ? `Khám BS ${(apt.doctor as { fullName?: string }).fullName || ''}` : 'Lịch khám VitaCare')
        const dateStr = (apt.appointmentDate || apt.appointment_date || '').slice(0, 10)
        const canCancel = statusUpper === 'HOLD' || statusUpper === 'CONFIRMED'

        return (
          <View key={apt.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <View className="flex-row items-start justify-between gap-2">
              <Text className="flex-1 text-xs font-bold text-slate-900">{title}</Text>
              <View className={`rounded px-2 py-0.5 ${statusInfo.bg}`}>
                <Text className={`text-[10px] font-semibold ${statusInfo.text}`}>{statusInfo.label}</Text>
              </View>
            </View>
            <Text className="mt-1 text-[11px] text-slate-600">
              {dateStr}{apt.startTime ? ` · ${apt.startTime}` : ''}{apt.branch?.name ? ` · ${apt.branch.name}` : ''}
            </Text>
            {apt.code ? <Text className="mt-0.5 text-[10px] text-slate-400">Mã lịch: {apt.code}</Text> : null}

            <View className="mt-2.5 flex-row flex-wrap items-center gap-2">
              <TouchableOpacity
                disabled={disabled}
                onPress={() => onViewDetail(apt.id)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
              >
                <Text className="text-[11px] font-semibold text-slate-700">Xem chi tiết</Text>
              </TouchableOpacity>
              {canCancel && (
                <TouchableOpacity
                  disabled={disabled}
                  onPress={() => { void openCancelModal(apt) }}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5"
                >
                  <Text className="text-[11px] font-semibold text-rose-700">Hủy lịch</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )
      })}

      <TouchableOpacity onPress={onManage} className="mt-0.5 self-start rounded-lg bg-primary-50 px-3 py-1.5">
        <Text className="text-xs font-semibold text-primary-700">Xem &amp; quản lý tất cả lịch hẹn →</Text>
      </TouchableOpacity>

      <Modal visible={Boolean(cancelTarget)} transparent animationType="fade" onRequestClose={() => setCancelTarget(null)}>
        <View className="flex-1 items-center justify-center bg-slate-900/50 p-4">
          <View className="w-full max-w-sm rounded-2xl bg-white p-4">
            <Text className="text-sm font-bold text-slate-900">Xác nhận hủy lịch hẹn</Text>
            {cancelTarget?.code && (
              <Text className="mt-1 text-xs text-slate-500">Mã lịch: {cancelTarget.code}</Text>
            )}
            {quote?.isPaid && quote.refundAmount !== null && (
              <Text className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
                Số tiền dự kiến hoàn lại: {formatCurrencyVi(quote.refundAmount)}
                {quote.refundRate !== null ? ` (${Math.round(quote.refundRate * 100)}%)` : ''}
              </Text>
            )}
            <Text className="mt-3 text-xs font-semibold text-slate-700">Lý do hủy:</Text>
            <View className="mt-2 gap-1.5">
              {(quote?.cancellationReasons?.length ? quote.cancellationReasons : ['Bận việc đột xuất', 'Đổi lịch khám khác']).map(reason => (
                <TouchableOpacity
                  key={reason}
                  onPress={() => setSelectedReason(reason)}
                  className={`rounded-lg border px-3 py-2 ${selectedReason === reason ? 'border-primary-600 bg-primary-50' : 'border-slate-200 bg-white'}`}
                >
                  <Text className={`text-xs ${selectedReason === reason ? 'font-semibold text-primary-800' : 'text-slate-700'}`}>
                    {reason}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View className="mt-4 flex-row justify-end gap-2">
              <TouchableOpacity
                disabled={cancelBusy}
                onPress={() => setCancelTarget(null)}
                className="rounded-lg border border-slate-200 px-3 py-2"
              >
                <Text className="text-xs font-semibold text-slate-600">Đóng</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={cancelBusy}
                onPress={() => { void confirmCancel() }}
                className="rounded-lg bg-rose-600 px-3 py-2"
              >
                <Text className="text-xs font-semibold text-white">
                  {cancelBusy ? 'Đang hủy...' : 'Xác nhận hủy'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}
