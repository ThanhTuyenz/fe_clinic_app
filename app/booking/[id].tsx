import { useState } from 'react'
import { SelectModal } from '../../src/components/common/SelectModal'
import {
  Alert,
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { appointmentStatusTitle, canCancelAppointment, canRescheduleAppointment, canShowCheckInQr } from '../../src/utils/appointmentStatus'
import { RescheduleModal } from '../../src/components/booking/RescheduleModal'
import { useAuthStore } from '../../src/store/useAuthStore'
import QRCode from 'react-native-qrcode-svg'
import { appointmentService } from '../../src/services/appointmentService'
import { formatDateVi } from '../../src/utils/date'
import { ScreenShell } from '../../src/components/common/ScreenShell'

export default function BookingConfirmationScreen() {
  const router = useRouter()
  const { id, justBooked } = useLocalSearchParams<{ id: string; justBooked?: string }>()
  const isJustBooked = justBooked === '1'

  const client = useQueryClient()
  const userId = useAuthStore(state => state.user?.id)
  const [cancelDialog, setCancelDialog] = useState(false)
  const [rescheduleDialog, setRescheduleDialog] = useState(false)
  const quote = useQuery({ queryKey: ['cancellation-quote', userId, id], queryFn: () => appointmentService.getCancellationQuote(id!), enabled: cancelDialog && Boolean(userId && id), staleTime: 0 })
  const { data: appointment, isLoading, refetch } = useQuery({
    queryKey: ['appointment', userId, id],
    queryFn: () => appointmentService.getAppointmentById(id!),
    enabled: Boolean(userId && id && id !== 'new'),
  })

  const cancel = useMutation({ mutationFn: (reason: string) => appointmentService.cancelAppointment(id!, reason, quote.data?.quoteKey), onSuccess: async (result) => {
    setCancelDialog(false)
    Alert.alert('Hủy lịch khám', result.message)
    await Promise.all([client.invalidateQueries({ queryKey: ['myAppointments'] }), client.invalidateQueries({ queryKey: ['appointment'] }), client.invalidateQueries({ queryKey: ['family-order'] })])
  }, onError: (error: Error) => Alert.alert('Không thể hủy lịch', error.message) })
  if (isLoading) return <ScreenShell title="Thông tin lịch khám"><ActivityIndicator color="#28a745" /></ScreenShell>
  if (!appointment) return <ScreenShell showBackButton title="Thông tin lịch khám"><View className="p-5"><Text className="text-slate-600">Không tải được lịch khám. Vui lòng kiểm tra đăng nhập và thử lại.</Text><TouchableOpacity onPress={() => { void refetch() }}><Text className="mt-4 text-primary-700">Thử lại</Text></TouchableOpacity></View></ScreenShell>

  const doctorName =
    appointment?.doctor?.full_name ||
    appointment?.doctor?.fullName ||
    appointment?.doctor?.name ||
    'Bác sĩ chuyên khoa'
  const serviceTitle =
    appointment?.healthPackage?.name ||
    appointment?.service?.name ||
    doctorName
  const actualDate = appointment.appointment_date || appointment.appointmentDate
  const dateFormatted = actualDate ? formatDateVi(actualDate) : 'Chưa có ngày khám'
  const slotTime =
    appointment?.startTime && appointment?.endTime
      ? `${String(appointment.startTime).slice(0, 5)} - ${String(appointment.endTime).slice(0, 5)}`
      : appointment?.startTime || appointment?.slot || 'Chưa có giờ khám'
  const appointmentCode = appointment.code || appointment.bookingCode || 'Chưa phát hành mã vé'
  const qrString = appointment.qrPayload || appointment.bookingCode || appointment.code || String(appointment.id || '')
  const isArchivedOrInactive = ['COMPLETED', 'NO_SHOW', 'CANCELLED', 'HOLD', 'EXPIRED'].includes(String(appointment.status || '').toUpperCase())
  const branchName = appointment?.branch?.name || appointment?.branch?.address || 'Chưa cập nhật cơ sở'
  const roomName = appointment.bookingMethod?.code !== 'HEALTH_PACKAGE' && appointment?.room?.name ? `Phòng ${appointment.room.name}` : null
  const queueNum = appointment.bookingMethod?.code === 'HEALTH_PACKAGE' ? null : appointment?.queueNumber
  const isOnline = Boolean(appointment?.isTelehealth || appointment?.bookingMethod?.code === 'ONLINE_CONSULTATION')
  const status = appointment?.status?.toUpperCase()
  const statusLabel = appointmentStatusTitle(status)

  return (
    <ScreenShell
      title={isOnline ? 'Phiếu tư vấn trực tuyến' : 'Phiếu khám bệnh'}
      showBackButton
      onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/appointments'))}
    >
      <View className="flex-1 bg-slate-50">
        <ScrollView
          className="flex-1 px-5 pt-3.5"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {/* Thông báo đặt lịch thành công gọn gàng */}
          <View className="mb-3 items-center">
            <Text className="text-base font-extrabold text-slate-900 text-center">
              {statusLabel}
            </Text>
            <Text className="text-xs text-slate-500 text-center mt-0.5">
              {isOnline
                ? 'Lịch tư vấn của bạn đã được ghi nhận. Xem lại thông tin trong mục Lịch hẹn.'
                : isArchivedOrInactive
                  ? 'Phiếu lưu trữ thông tin lịch hẹn (mã QR không còn hiệu lực check-in).'
                  : canShowCheckInQr(appointment) ? 'Vui lòng lưu lại mã QR phiếu khám này để check-in tại quầy tiếp đón.' : 'Mã QR chỉ được hiển thị khi lịch hợp lệ và máy chủ đã phát hành vé.'}
            </Text>
          </View>

          {/* Thẻ Vé Khám Y Tế & Mã QR */}
          <View className="bg-white rounded-lg p-5 border border-slate-200/90 shadow-2xs mb-4 items-center">
            <Text className="text-xs font-semibold text-slate-400 mb-1">
              {isOnline ? 'MÃ LỊCH TƯ VẤN' : 'MÃ PHIẾU KHÁM'}
            </Text>
            <Text className="text-xl font-black text-primary-700 tracking-wider mb-2">
              {appointmentCode}
            </Text>
            {queueNum != null && (
              <View className="bg-primary-50 border border-primary-200 px-3 py-1 rounded-md mb-4">
                <Text className="text-xs font-bold text-primary-800">
                  Số thứ tự dự kiến: #{queueNum}
                </Text>
              </View>
            )}

            {/* QR Code */}
            {canShowCheckInQr(appointment) && qrString && <>
            <View className="p-3 bg-white border border-slate-200 rounded-lg shadow-2xs mb-3.5">
              <QRCode
                value={qrString}
                size={160}
                color="#0f172a"
                backgroundColor="#ffffff"
              />
            </View>
            <Text className="text-[11px] text-slate-400 text-center mb-4">
              {isOnline ? 'Mã QR xác nhận lịch tư vấn trực tuyến của bạn' : 'Đưa mã QR cho nhân viên y tế tại sảnh phòng khám để quét mã'}
            </Text>
            </>}

            {/* Thông tin chi tiết */}
            <View className="w-full pt-3.5 border-t border-dashed border-slate-200">
              {isLoading ? (
                <ActivityIndicator size="small" color="#28a745" className="py-4" />
              ) : (
                <>
                  <View className="flex-row justify-between py-1.5">
                    <Text className="text-xs text-slate-400">Dịch vụ / Bác sĩ</Text>
                    <Text className="text-xs font-bold text-slate-800 text-right max-w-[200px]">{serviceTitle}</Text>
                  </View>
                  <View className="flex-row justify-between py-1.5">
                    <Text className="text-xs text-slate-400">Thời gian</Text>
                    <Text className="text-xs font-bold text-slate-800">
                      {slotTime} - {dateFormatted}
                    </Text>
                  </View>
                  {!isOnline && roomName && (
                    <View className="flex-row justify-between py-1.5">
                      <Text className="text-xs text-slate-400">Phòng khám</Text>
                      <Text className="text-xs font-bold text-slate-800">{roomName}</Text>
                    </View>
                  )}
                  <View className="flex-row justify-between py-1.5">
                    <Text className="text-xs text-slate-400">Trạng thái</Text>
                    <Text className="text-xs font-bold text-primary-700">
                      {statusLabel}
                    </Text>
                  </View>
                  <View className="flex-row justify-between py-1.5">
                    <Text className="text-xs text-slate-400">{isOnline ? 'Đơn vị phụ trách' : 'Cơ sở khám'}</Text>
                    <Text className="text-xs font-medium text-slate-700 text-right max-w-[200px]">
                      {branchName}
                    </Text>
                  </View>
                </>
              )}
            </View>
          </View>
          {!isOnline && appointment.bookingMethod?.code !== 'HEALTH_PACKAGE' && String(status) === 'CHECKED_IN' && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push(`/queue/${appointment.id}`)}
              className="mb-3 rounded-lg border border-primary-200 bg-primary-50 p-3 items-center justify-center"
            >
              <Text className="text-center text-xs font-bold text-primary-800">Xem hàng đợi trực tiếp</Text>
            </TouchableOpacity>
          )}
          {isJustBooked ? (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.replace('/')}
              className="mb-5 rounded-lg bg-primary-600 p-3.5 items-center justify-center"
            >
              <Text className="text-center font-bold text-white">Về trang chủ</Text>
            </TouchableOpacity>
          ) : (canRescheduleAppointment(appointment) || canCancelAppointment(appointment.status)) && (
            <View className="flex-row gap-2.5 mb-5">
              {canRescheduleAppointment(appointment) && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={cancel.isPending}
                  onPress={() => setRescheduleDialog(true)}
                  className="flex-1 rounded-lg bg-primary-600 p-3"
                >
                  <Text className="text-center font-bold text-white">Đổi lịch</Text>
                </TouchableOpacity>
              )}
              {canCancelAppointment(appointment.status) && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={cancel.isPending}
                  onPress={() => setCancelDialog(true)}
                  className="flex-1 rounded-lg bg-rose-600 p-3"
                >
                  <Text className="text-center font-bold text-white">
                    {cancel.isPending ? 'Đang hủy...' : 'Hủy lịch'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </ScrollView>
        <RescheduleModal
          visible={rescheduleDialog}
          appointment={appointment}
          onClose={() => setRescheduleDialog(false)}
          onSuccess={() => {
            setRescheduleDialog(false)
            client.invalidateQueries({ queryKey: ['my-appointments'] })
            void refetch()
          }}
        />
        <SelectModal visible={cancelDialog} onClose={() => { if (!cancel.isPending) setCancelDialog(false) }} title="Chọn lý do hủy lịch" loading={quote.isLoading || cancel.isPending}
          subtitle={quote.data?.isPaid ? quote.data.refundAmount === 0 ? 'Không hoàn tiền: hủy dưới 2 giờ hoặc thiếu dữ liệu tính tiền.' : `Khoản hoàn ${quote.data.refundRate}%: ${Number(quote.data.refundAmount || 0).toLocaleString('vi-VN')} đ. Chưa chuyển tiền.` : 'Lịch chưa thanh toán, không phát sinh khoản hoàn.'}
          emptyText={quote.isError ? 'Không tải được khoản hoàn. Đóng và mở lại để thử lại.' : 'Đang tải lý do hủy'}
          options={(quote.data?.cancellationReasons || []).map(reason => ({ id: reason, title: reason }))}
          onSelect={option => Alert.alert('Xác nhận hủy lịch', `Lý do: ${option.title}. Bạn muốn hủy lịch này?`, [{ text: 'Đóng', style: 'cancel' }, { text: 'Hủy lịch', style: 'destructive', onPress: () => cancel.mutate(String(option.id)) }])}
        />
      </View>
    </ScreenShell>
  )
}
