import { Text, TouchableOpacity, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import type { AiPaymentStatus } from '../../services/aiService'
import { formatCurrencyVi } from '../../utils/date'

interface AiPaymentStatusCardProps {
  payment: AiPaymentStatus
  onRefresh: () => void
  disabled?: boolean
}

export function AiPaymentStatusCard({ payment, onRefresh, disabled }: AiPaymentStatusCardProps) {
  const statusColor = ['CANCELLED', 'EXPIRED', 'FAILED'].includes(payment.status)
    ? 'text-rose-700'
    : payment.status === 'REFUND_REQUIRED'
      ? 'text-amber-700'
      : ['PAID', 'REFUNDED'].includes(payment.status)
        ? 'text-primary-700'
        : 'text-slate-700'

  return (
    <View className="mt-3 rounded-xl border border-slate-200 bg-white p-3.5">
      <Text className="text-[11px] text-slate-500">
        Lịch hẹn: {payment.bookingCode || payment.appointmentId}
      </Text>
      <Text className={`mt-1 text-sm font-bold ${statusColor}`}>
        {payment.label}
      </Text>
      {payment.appointmentStatus === 'CANCELLED' && (
        <Text className="mt-1 text-xs text-slate-600">Lịch hẹn đã bị hủy.</Text>
      )}
      {payment.invoiceTotal !== null && (
        <View className="mt-2.5 flex-row items-center justify-between">
          <Text className="text-xs text-slate-600">
            {payment.scope === 'BOOKING_ORDER' ? 'Tổng hóa đơn nhóm' : 'Tổng hóa đơn'}
          </Text>
          <Text className="text-xs font-bold text-slate-900">
            {formatCurrencyVi(payment.invoiceTotal)}
          </Text>
        </View>
      )}
      {payment.paymentAmount !== null && (
        <View className="mt-1 flex-row items-center justify-between">
          <Text className="text-xs text-slate-500">Số tiền giao dịch</Text>
          <Text className="text-xs text-slate-700">{formatCurrencyVi(payment.paymentAmount)}</Text>
        </View>
      )}
      {payment.freshness === 'GATEWAY_UNAVAILABLE' && (
        <View className="mt-2.5 border-l-2 border-amber-400 pl-2.5">
          <Text className="text-[11px] leading-4 text-amber-800">
            Chưa đồng bộ được với PayOS. Kết quả trên là trạng thái hệ thống đang ghi nhận; chưa thể kết luận giao dịch ngân hàng mới nhất.
          </Text>
        </View>
      )}
      {payment.status === 'REFUND_REQUIRED' && (
        <Text className="mt-1.5 text-[11px] text-amber-800">
          Yêu cầu đã được ghi nhận, chưa xác nhận tiền đã được hoàn.
        </Text>
      )}
      <Text className="mt-2 text-[10px] text-slate-400">
        Kiểm tra lúc {new Date(payment.checkedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
      </Text>
      <TouchableOpacity
        disabled={disabled}
        onPress={onRefresh}
        activeOpacity={0.7}
        className="mt-2.5 flex-row items-center self-start rounded-lg bg-primary-50 px-3 py-1.5"
      >
        <Ionicons name="refresh-outline" size={14} color="#047857" />
        <Text className="ml-1.5 text-xs font-semibold text-primary-700">Kiểm tra lại</Text>
      </TouchableOpacity>
    </View>
  )
}
