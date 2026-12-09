import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Linking, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import QRCode from 'react-native-qrcode-svg'
import type { AiProposal } from '../../services/aiService'
import { appointmentService } from '../../services/appointmentService'
import { patientProfileService, type PatientProfile } from '../../services/patientProfileService'
import { paymentService, type PayosCreatePaymentResponse } from '../../services/paymentService'
import { voucherService, type Voucher } from '../../services/voucherService'
import { useAuthStore } from '../../store/useAuthStore'
import { formatCurrencyVi } from '../../utils/date'

export interface AiProposalCardProps {
  proposal: AiProposal
  initialProfileId?: string
  initialVoucherCode?: string
  initialDiscountAmount?: number
  hideSelectionFields?: boolean
  disabled?: boolean
  onPaymentConfirmed: (appointmentId: string, orderCode: string, transferAmount: number) => void
  onViewAppointment: (appointmentId: string) => void
  onEditInBookingFlow: (proposal: AiProposal) => void
  onLogin: () => void
}

const formatCountdown = (seconds: number): string => {
  const safe = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function AiProposalCard({
  proposal,
  initialProfileId,
  initialVoucherCode,
  initialDiscountAmount = 0,
  hideSelectionFields = false,
  disabled = false,
  onPaymentConfirmed,
  onViewAppointment,
  onEditInBookingFlow,
  onLogin,
}: AiProposalCardProps) {
  const isAuthenticated = useAuthStore(state => Boolean(state.user?.id))
  const [profiles, setProfiles] = useState<PatientProfile[]>([])
  const [loadingProfiles, setLoadingProfiles] = useState(false)
  const [profileId, setProfileId] = useState(initialProfileId || '')
  const [vouchers, setVouchers] = useState<Voucher[]>([])
  const [selectedVoucherCode, setSelectedVoucherCode] = useState(initialVoucherCode || '')
  const [discountAmount, setDiscountAmount] = useState(initialDiscountAmount)
  const [validatingVoucher, setValidatingVoucher] = useState(false)
  const [voucherError, setVoucherError] = useState<string | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdOrder, setCreatedOrder] = useState<{
    appointmentId: string
    orderCode: string
    holdExpiresAt: number
    totalAmount: number
    transferAmount: number
    payos: PayosCreatePaymentResponse
  } | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState(0)
  const [paid, setPaid] = useState(false)
  const [checkingPay, setCheckingPay] = useState(false)

  const notifiedRef = useRef(false)
  const heldBookingRef = useRef<{
    appointmentId: string
    orderCode: string
    holdExpiresAt: number
    totalAmount: number
    profileId: string
    slotId: string
    voucherCode: string
  } | null>(null)
  const onPaymentConfirmedRef = useRef(onPaymentConfirmed)
  onPaymentConfirmedRef.current = onPaymentConfirmed

  const expired = Boolean(createdOrder && !paid && remainingSeconds <= 0)

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    setLoadingProfiles(true)
    patientProfileService
      .getPatientProfiles()
      .then(list => {
        if (!active) return
        setProfiles(list)
        if (!initialProfileId && list.length > 0) {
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
  }, [isAuthenticated, initialProfileId])

  useEffect(() => {
    if (hideSelectionFields || !isAuthenticated) return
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
  }, [hideSelectionFields, isAuthenticated])

  useEffect(() => {
    if (!createdOrder || paid) return
    const update = () => {
      setRemainingSeconds(Math.max(0, Math.floor((createdOrder.holdExpiresAt - Date.now()) / 1000)))
    }
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [createdOrder, paid])

  useEffect(() => {
    if (!createdOrder || paid || expired) return
    let active = true
    let pollCount = 0

    const notifyPaid = () => {
      setPaid(true)
      if (!notifiedRef.current) {
        notifiedRef.current = true
        onPaymentConfirmedRef.current(
          createdOrder.appointmentId,
          createdOrder.orderCode,
          createdOrder.transferAmount,
        )
      }
    }

    const poll = async (forceSync = false) => {
      pollCount += 1
      try {
        const res = forceSync || pollCount % 4 === 0
          ? await paymentService.refreshPaymentStatus(createdOrder.appointmentId)
          : await paymentService.checkPaymentStatus(createdOrder.appointmentId)
        if (!active) return
        if (res.isPaid) notifyPaid()
      } catch {
        // ignore transient polling errors
      }
    }

    const interval = setInterval(() => {
      void poll(false)
    }, 4000)

    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void poll(true)
    })

    return () => {
      active = false
      clearInterval(interval)
      sub.remove()
    }
  }, [createdOrder, paid, expired])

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
      const res = await voucherService.validateVoucher(code, proposal.fee)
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

  const handleConfirm = async () => {
    if (!profileId || submitting) return
    setSubmitting(true)
    setError(null)
    notifiedRef.current = false
    setPaid(false)
    try {
      const reusable = heldBookingRef.current
      const activeVoucherCode = selectedVoucherCode && !voucherError ? selectedVoucherCode : ''
      const canReuse =
        reusable &&
        reusable.profileId === profileId &&
        reusable.slotId === proposal.slotId &&
        reusable.voucherCode === activeVoucherCode &&
        reusable.holdExpiresAt > Date.now()

      let held = canReuse ? reusable : null
      if (!held) {
        const booking = await appointmentService.checkout({
          bookingMethodCode: proposal.bookingMethodCode,
          patientProfileId: profileId,
          ...(proposal.servicePackageId ? { servicePackageId: String(proposal.servicePackageId) } : {}),
          ...(proposal.bookingMethodCode === 'HEALTH_PACKAGE'
            ? { receptionSlotId: String(proposal.slotId) }
            : { scheduleSlotId: String(proposal.slotId) }),
          ...(activeVoucherCode ? { voucherCode: activeVoucherCode } : {}),
        })
        const expiresAtMs = booking.holdExpiresAt
          ? Date.parse(booking.holdExpiresAt)
          : Date.now() + 15 * 60 * 1000
        held = {
          appointmentId: booking.appointmentId,
          orderCode: booking.orderCode,
          holdExpiresAt: Number.isFinite(expiresAtMs) ? expiresAtMs : Date.now() + 15 * 60 * 1000,
          totalAmount: Number(booking.totalAmount ?? proposal.fee),
          profileId,
          slotId: proposal.slotId,
          voucherCode: activeVoucherCode,
        }
        heldBookingRef.current = held
      }

      const payos = await paymentService.createPayosPayment({
        appointmentId: held.appointmentId,
        amount: held.totalAmount,
      })
      const transferAmount = Number(
        payos.amount && payos.amount > 0 ? payos.amount : Math.min(held.totalAmount, 2000),
      )

      setRemainingSeconds(Math.max(0, Math.floor((held.holdExpiresAt - Date.now()) / 1000)))
      setCreatedOrder({
        appointmentId: held.appointmentId,
        orderCode: held.orderCode,
        holdExpiresAt: held.holdExpiresAt,
        totalAmount: held.totalAmount,
        transferAmount,
        payos,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xác nhận lịch khám. Vui lòng thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleManualCheck = async () => {
    if (!createdOrder || checkingPay) return
    setCheckingPay(true)
    try {
      const res = await paymentService.refreshPaymentStatus(createdOrder.appointmentId)
      if (res.isPaid) {
        setPaid(true)
        if (!notifiedRef.current) {
          notifiedRef.current = true
          onPaymentConfirmed(
            createdOrder.appointmentId,
            createdOrder.orderCode,
            createdOrder.transferAmount,
          )
        }
      }
    } catch {
      // ignore
    } finally {
      setCheckingPay(false)
    }
  }

  const selectedProfile = profiles.find(p => p.id === profileId)
  const finalAmount = hideSelectionFields
    ? proposal.fee
    : Math.max(0, proposal.fee - discountAmount)

  return (
    <View className="mt-3 rounded-xl border border-primary-200 bg-primary-50/70 p-3.5">
      <Text className="text-[11px] font-semibold uppercase tracking-wider text-primary-700">
        Lịch khám đề xuất
      </Text>
      <Text className="mt-1 text-sm font-bold text-slate-900">
        {proposal.packageName || proposal.doctorName}
      </Text>
      <Text className="mt-1 text-xs text-slate-600">
        {proposal.branchName} · {proposal.date.slice(0, 10)} · {proposal.startTime}–{proposal.endTime}
      </Text>
      {selectedProfile ? (
        <Text className="mt-1 text-xs text-slate-700">
          Người khám: <Text className="font-semibold">{selectedProfile.fullName}</Text>
        </Text>
      ) : null}

      {!hideSelectionFields && !createdOrder && (
        <View className="mt-2.5 border-t border-primary-200/60 pt-2.5">
          <Text className="text-xs font-semibold text-slate-700">Hồ sơ người khám</Text>
          {!isAuthenticated ? (
            <View className="mt-1.5 flex-row items-center justify-between rounded-lg bg-white p-2.5">
              <Text className="flex-1 text-xs text-slate-600">Đăng nhập để xác nhận đặt lịch.</Text>
              <TouchableOpacity onPress={onLogin} className="rounded-lg bg-primary-600 px-3 py-1.5">
                <Text className="text-xs font-semibold text-white">Đăng nhập</Text>
              </TouchableOpacity>
            </View>
          ) : loadingProfiles ? (
            <ActivityIndicator className="my-2" size="small" color="#047857" />
          ) : (
            <View className="mt-1.5 flex-row flex-wrap gap-1.5">
              {profiles.map(p => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setProfileId(p.id)}
                  className={`rounded-lg border px-2.5 py-1.5 ${profileId === p.id ? 'border-primary-600 bg-white' : 'border-slate-200 bg-white/70'}`}
                >
                  <Text className={`text-xs ${profileId === p.id ? 'font-semibold text-primary-800' : 'text-slate-700'}`}>
                    {p.fullName}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {isAuthenticated && vouchers.length > 0 && (
            <>
              <Text className="mt-2.5 text-xs font-semibold text-slate-700">Mã ưu đãi</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-1.5" contentContainerStyle={{ gap: 6 }}>
                {vouchers.map(v => (
                  <TouchableOpacity
                    key={v.code}
                    disabled={validatingVoucher}
                    onPress={() => { void handleVoucherSelect(v.code) }}
                    className={`rounded-lg border px-2.5 py-1.5 ${selectedVoucherCode === v.code ? 'border-primary-600 bg-white' : 'border-slate-200 bg-white/70'}`}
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
        </View>
      )}

      <View className="mt-2.5 flex-row items-center justify-between border-t border-primary-200/60 pt-2.5">
        <Text className="text-xs text-slate-600">Chi phí dự kiến:</Text>
        <Text className="text-sm font-bold text-slate-900">{formatCurrencyVi(finalAmount)}</Text>
      </View>

      {error ? <Text className="mt-2 text-xs text-rose-600">{error}</Text> : null}

      {!createdOrder ? (
        <View className="mt-3 flex-row gap-2">
          <TouchableOpacity
            disabled={disabled || submitting || !profileId}
            onPress={() => { void handleConfirm() }}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-lg bg-primary-600 py-2.5 disabled:opacity-50"
          >
            {submitting ? <ActivityIndicator size="small" color="#ffffff" /> : null}
            <Text className="text-center text-xs font-bold text-white">
              {submitting ? 'Đang tạo đơn...' : 'Xác nhận & Thanh toán'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={disabled || submitting}
            onPress={() => onEditInBookingFlow(proposal)}
            className="rounded-lg border border-primary-300 bg-white px-3 py-2.5"
          >
            <Text className="text-center text-xs font-semibold text-primary-700">Chỉnh sửa</Text>
          </TouchableOpacity>
        </View>
      ) : paid ? (
        <View className="mt-3 rounded-xl border border-emerald-200 bg-white p-3">
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="checkmark-circle" size={18} color="#15803d" />
            <Text className="text-xs font-bold text-emerald-700">Đã thanh toán thành công!</Text>
          </View>
          <Text className="mt-1 text-xs text-slate-600">
            Mã đơn: <Text className="font-semibold text-slate-800">{createdOrder.orderCode}</Text>
          </Text>
          <TouchableOpacity
            onPress={() => onViewAppointment(createdOrder.appointmentId)}
            className="mt-2.5 rounded-lg bg-primary-600 py-2"
          >
            <Text className="text-center text-xs font-bold text-white">Xem vé khám &amp; QR check-in</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-bold text-slate-900">Quét mã VietQR để thanh toán</Text>
            <Text className={`text-xs font-bold ${expired ? 'text-rose-600' : 'text-amber-700'}`}>
              {expired ? 'Hết hạn giữ chỗ' : formatCountdown(remainingSeconds)}
            </Text>
          </View>
          <Text className="mt-0.5 text-[11px] text-slate-500">
            Mã đơn: {createdOrder.orderCode} · Cần thanh toán: {formatCurrencyVi(createdOrder.transferAmount)}
          </Text>

          {createdOrder.payos.qrCode ? (
            <View className="my-3 items-center justify-center rounded-lg bg-white p-2">
              <QRCode value={createdOrder.payos.qrCode} size={156} />
            </View>
          ) : null}

          <View className="flex-row flex-wrap gap-2">
            {createdOrder.payos.checkoutUrl ? (
              <TouchableOpacity
                onPress={() => { void Linking.openURL(createdOrder.payos.checkoutUrl!) }}
                className="flex-1 rounded-lg bg-primary-600 py-2 px-3"
              >
                <Text className="text-center text-xs font-bold text-white">Mở cổng PayOS</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              disabled={checkingPay}
              onPress={() => { void handleManualCheck() }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <Text className="text-center text-xs font-semibold text-slate-700">
                {checkingPay ? 'Đang kiểm tra...' : 'Kiểm tra'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  )
}
