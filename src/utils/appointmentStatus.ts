export const canCancelAppointment = (status?: string) => ['HOLD', 'PENDING', 'CONFIRMED'].includes(String(status).toUpperCase())
export function canRescheduleAppointment(appointment: {
  status?: string
  rescheduleCount?: number | null
  appointment_date?: string | null
  appointmentDate?: string | null
  startTime?: string | null
}) {
  if (String(appointment.status).toUpperCase() !== 'CONFIRMED') return false
  if ((appointment.rescheduleCount ?? 0) >= 2) return false
  const datePart = String(appointment.appointmentDate || appointment.appointment_date || '').slice(0, 10)
  const timePart = String(appointment.startTime || '').slice(0, 5)
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart) && /^\d{2}:\d{2}$/.test(timePart)) {
    const startMs = Date.parse(`${datePart}T${timePart}:00+07:00`)
    if (Number.isFinite(startMs) && startMs <= Date.now()) return false
  }
  return true
}
export const canShowCheckInQr = (appointment: { status?: string; qrPayload?: string; isTelehealth?: boolean; invoiceStatus?: string | null; paymentStatus?: string | null; bookingMethod?: { code?: string } | null }) =>
  !['REFUNDED', 'REFUND_PENDING', 'VOID', 'VOIDED', 'CANCELLED'].includes(String(appointment.invoiceStatus || '').toUpperCase())
  && !['REFUNDED', 'REFUND_PENDING', 'CANCELLED'].includes(String(appointment.paymentStatus || '').toUpperCase())
  && ['CONFIRMED', 'CHECKED_IN'].includes(String(appointment.status).toUpperCase()) && Boolean(appointment.qrPayload)
export function appointmentStatusTitle(status?: string) {
  return ({ HOLD: 'Đang giữ chỗ, chờ thanh toán', PENDING: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận lịch khám', CHECKED_IN: 'Đã tiếp nhận', COMPLETED: 'Đã hoàn thành', CANCELLED: 'Lịch khám đã hủy', NO_SHOW: 'Không đến khám', EXPIRED: 'Đã hết hạn giữ chỗ' } as Record<string, string>)[String(status).toUpperCase()] || 'Thông tin lịch khám'
}
