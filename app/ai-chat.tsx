import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Animated,
  FlatList,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import {
  aiService,
  type AiBookingPreferences,
  type AiChatResponse,
  type AiDoctorCard,
  type AiPackageCard,
  type AiProposal,
  type ChatMessage,
  type InChatBookingTarget,
} from '../src/services/aiService'
import { ScreenShell } from '../src/components/common/ScreenShell'
import { AiPaymentStatusCard } from '../src/components/ai/AiPaymentStatusCard'
import { AiAppointmentList } from '../src/components/ai/AiAppointmentList'
import { AiDoctorCardItem, AiPackageCardItem } from '../src/components/ai/AiSearchResultCards'
import { AiInChatBookingForm } from '../src/components/ai/AiInChatBookingForm'
import { AiProposalCard } from '../src/components/ai/AiProposalCard'
import { useAuthStore } from '../src/store/useAuthStore'
import { useAiChatStore } from '../src/store/useAiChatStore'
import { useBookingStore } from '../src/store/useBookingStore'

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

function TypingDots() {
  const dots = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current

  useEffect(() => {
    const animations = dots.map((dot, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(idx * 140),
          Animated.timing(dot, { toValue: 1, duration: 280, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 280, useNativeDriver: true }),
          Animated.delay((2 - idx) * 140),
        ]),
      ),
    )
    animations.forEach(a => a.start())
    return () => animations.forEach(a => a.stop())
  }, [dots])

  return (
    <View className="flex-row items-center gap-1.5 py-1">
      {dots.map((dot, idx) => (
        <Animated.View
          key={idx}
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: '#047857',
            opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
            transform: [{ translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
          }}
        />
      ))}
    </View>
  )
}

const initialSuggestions = [
  'Tìm gói khám',
  'Tìm bác sĩ tư vấn trực tuyến',
  'Xem lịch đã đặt',
  'Kiểm tra thanh toán lịch hẹn',
]

export default function AiChatScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const userId = useAuthStore(state => state.user?.id)
  const {
    messages,
    sessionId,
    response,
    setMessages,
    setSessionId,
    setResponse,
    syncUser,
    reset: resetChatStore,
  } = useAiChatStore()
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  const list = useRef<FlatList<ChatMessage>>(null)

  const latestAppointmentMsgIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant' && messages[i].data?.showAppointments) {
        return i
      }
    }
    return -1
  }, [messages])

  const reset = () => {
    generation.current++
    resetChatStore(userId)
    setInput('')
    setBusy(false)
  }

  useEffect(() => {
    syncUser(userId)
  }, [userId, syncUser])

  useEffect(() => () => {
    generation.current++
  }, [])

  const accept = (data: AiChatResponse) => {
    setSessionId(data.sessionId)
    setResponse(data)
    setMessages(previous => [...previous, { id: makeId(), role: 'assistant', content: data.message, data }])
  }

  const send = async (text = input, paymentAppointmentId?: string) => {
    const message = text.trim()
    if (!message || busy) return
    const current = generation.current
    if (!paymentAppointmentId) setInput('')
    setBusy(true)
    setResponse(null)
    setMessages(previous => [...previous, { id: makeId(), role: 'user', content: message }])
    try {
      const data = await aiService.sendMessage(message, sessionId, paymentAppointmentId)
      if (current === generation.current) accept(data)
    } catch (error) {
      if (current === generation.current) {
        setMessages(previous => [
          ...previous,
          {
            id: makeId(),
            role: 'assistant',
            content: error instanceof Error ? error.message : 'Không kết nối được trợ lý AI. Vui lòng thử lại.',
          },
        ])
      }
    } finally {
      if (current === generation.current) setBusy(false)
    }
  }

  const openInChatBookingForm = (target: InChatBookingTarget) => {
    const label =
      target.type === 'doctor'
        ? `bác sĩ ${target.doctor.title ? `${target.doctor.title} ` : ''}${target.doctor.fullName}`
        : target.pkg.name
    setMessages(previous => [
      ...previous.filter(item => !item.bookingFormTarget),
      {
        id: makeId(),
        role: 'assistant',
        content: `Vui lòng chọn thông tin để đặt lịch ${label}:`,
        bookingFormTarget: target,
      },
    ])
  }

  const handleBookDoctor = (doctor: AiDoctorCard, preferences?: AiBookingPreferences) => {
    openInChatBookingForm({ type: 'doctor', doctor, preferences })
  }

  const handleBookPackage = (pkg: AiPackageCard, preferences?: AiBookingPreferences) => {
    if (pkg.bookingMethodCode === 'HEALTH_PACKAGE') {
      useBookingStore.getState().resetBooking()
      const branchId =
        (preferences?.branchId ? String(preferences.branchId) : '') ||
        pkg.branchId ||
        (pkg.branches?.length === 1 ? pkg.branches[0].id : '')
      router.push({
        pathname: '/booking/package',
        params: {
          serviceId: pkg.id,
          branchId,
          date: preferences?.date ? preferences.date.slice(0, 10) : '',
        },
      })
      return
    }
    openInChatBookingForm({ type: 'package', pkg, preferences })
  }

  const handlePaymentConfirmed = (appointmentId: string, orderCode: string) => {
    setMessages(previous => [
      ...previous,
      {
        id: makeId(),
        role: 'assistant',
        content: `Thanh toán thành công cho đơn ${orderCode}! Bạn có thể xem chi tiết và mã QR check-in trong mục Lịch hẹn hoặc tra cứu ngay tại đây.`,
        data: {
          sessionId: sessionId || 'paid',
          message: 'Đã thanh toán',
          step: 'PROPOSED',
          showAppointments: true,
        },
      },
    ])
    void appointmentId
  }

  const handleEditProposal = (proposal: AiProposal) => {
    if (busy) return
    useBookingStore.getState().resetBooking()
    router.push({
      pathname:
        proposal.bookingMethodCode === 'ONLINE_CONSULTATION'
          ? '/booking/online'
          : proposal.bookingMethodCode === 'CONSULTATION'
            ? '/booking/doctor'
            : proposal.bookingMethodCode === 'AFTER_HOURS'
              ? '/booking/after-hours'
              : '/booking/specialty',
      params: {
        flow: proposal.bookingMethodCode === 'AFTER_HOURS' ? 'after-hours' : 'specialty',
        branchId: proposal.branchId,
        doctorId: proposal.doctorId,
        specialtyId: proposal.specialtyId || '',
        serviceId: proposal.servicePackageId || '',
        date: proposal.date.slice(0, 10),
        time: proposal.startTime,
        slotId: proposal.slotId,
      },
    })
  }

  const renderBotAvatar = () => (
    <View className="mt-0.5 h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white">
      <Image
        source={require('../assets/images/ai-bot.png')}
        style={{ width: 24, height: 24 }}
        resizeMode="contain"
      />
    </View>
  )

  const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => {
    if (item.role === 'user') {
      return (
        <View className="mb-3 max-w-[85%] self-end rounded-2xl rounded-br-sm border border-primary-100 bg-primary-50 px-3.5 py-2.5">
          <Text className="text-sm leading-6 text-slate-800">{item.content}</Text>
        </View>
      )
    }

    return (
      <View className="mb-3 w-full flex-row items-start gap-2">
        {renderBotAvatar()}
        <View className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-3">
          <Text className="mb-1 text-[11px] font-semibold text-primary-700">VitaCare</Text>
          <Text className="text-sm leading-6 text-slate-800">{item.content}</Text>

          {item.bookingFormTarget ? (
            <AiInChatBookingForm
              target={item.bookingFormTarget}
              disabled={busy}
              onCancel={() => {
                setMessages(previous => previous.filter(m => m.id !== item.id))
              }}
              onLogin={() => router.push('/(auth)/login' as never)}
              onSubmitQuery={queryMessage => {
                setMessages(previous => previous.filter(m => m.id !== item.id))
                void send(queryMessage)
              }}
              onDirectConfirm={({ proposal, profileId, voucherCode, discountAmount }) => {
                setMessages(previous => [
                  ...previous.filter(m => m.id !== item.id),
                  {
                    id: makeId(),
                    role: 'assistant',
                    content:
                      'Đây là lịch khám đề xuất của bạn. Vui lòng kiểm tra lại thông tin trước khi xác nhận thanh toán:',
                    proposalProfileId: profileId,
                    proposalVoucherCode: voucherCode,
                    proposalDiscountAmount: discountAmount,
                    directDraft: true,
                    data: {
                      sessionId: sessionId || 'direct',
                      message: 'Lịch khám đề xuất',
                      step: 'PROPOSED',
                      proposal,
                    },
                  },
                ])
              }}
            />
          ) : null}

          {item.data?.paymentStatus ? (
            <AiPaymentStatusCard
              payment={item.data.paymentStatus}
              disabled={busy}
              onRefresh={() => {
                const p = item.data!.paymentStatus!
                void send(
                  `Kiểm tra lại thanh toán lịch hẹn ${p.bookingCode || p.appointmentId}`,
                  p.appointmentId,
                )
              }}
            />
          ) : null}

          {item.data?.showAppointments ? (
            index === latestAppointmentMsgIndex ? (
              <AiAppointmentList
                userId={userId}
                disabled={busy}
                onViewDetail={id => router.push({ pathname: '/booking/[id]', params: { id } })}
                onManage={() => router.push('/(tabs)/appointments')}
                onLogin={() => router.push('/(auth)/login' as never)}
                onCancelSuccess={text => {
                  setMessages(prev => [...prev, { id: makeId(), role: 'assistant', content: text }])
                }}
              />
            ) : (
              <Text className="mt-2 text-xs text-slate-500">
                Xem danh sách lịch khám ở phản hồi mới nhất.
              </Text>
            )
          ) : null}

          {item.data?.doctors?.map(doctor => (
            <AiDoctorCardItem
              key={`${doctor.id}-${doctor.branchId}`}
              doctor={doctor}
              preferences={item.data?.bookingPreferences}
              disabled={busy}
              onBook={handleBookDoctor}
            />
          ))}

          {item.data?.proposedPackages?.map(pkg => (
            <AiPackageCardItem
              key={pkg.id}
              pkg={pkg}
              preferences={item.data?.bookingPreferences}
              disabled={busy}
              onBook={handleBookPackage}
              onDetail={id => router.push({ pathname: '/package/[id]', params: { id } })}
            />
          ))}

          {item.data?.proposal ? (
            <AiProposalCard
              proposal={item.data.proposal}
              initialProfileId={item.proposalProfileId}
              initialVoucherCode={item.proposalVoucherCode}
              initialDiscountAmount={item.proposalDiscountAmount}
              hideSelectionFields={item.directDraft}
              disabled={busy}
              onPaymentConfirmed={handlePaymentConfirmed}
              onViewAppointment={id => router.push({ pathname: '/booking/[id]', params: { id } })}
              onEditInBookingFlow={handleEditProposal}
              onLogin={() => router.push('/(auth)/login' as never)}
            />
          ) : null}
        </View>
      </View>
    )
  }

  const dynamicSuggestions = response?.quickSuggestions?.filter(Boolean) || []

  return (
    <ScreenShell
      title="Trợ lý đặt lịch VitaCare"
      showBackButton
      rightElement={
        <TouchableOpacity
          onPress={reset}
          disabled={busy}
          accessibilityLabel="Cuộc trò chuyện mới"
          className="flex-row items-center rounded-lg px-2 py-1 active:bg-slate-100"
        >
          <Ionicons name="refresh-outline" size={16} color="#047857" />
          <Text className="ml-1 text-xs font-medium text-primary-700">Mới</Text>
        </TouchableOpacity>
      }
    >
      <KeyboardAvoidingView
        className="flex-1 bg-slate-50/40 px-4"
        behavior="padding"
        keyboardVerticalOffset={64 + insets.top}
      >
        {messages.length === 1 ? (
          <View className="flex-1 px-2 pt-6">
            <View className="mb-6 items-center">
              <Image
                source={require('../assets/images/logo-icon.jpg')}
                style={{ width: 64, height: 64, marginBottom: 12 }}
                resizeMode="contain"
              />
              <Text className="text-center text-base font-bold text-slate-900">
                Xin chào! Tôi có thể giúp gì cho bạn?
              </Text>
              <Text className="mt-1.5 px-4 text-center text-xs leading-5 text-slate-500">
                Hỗ trợ tìm dịch vụ, bác sĩ, lịch trống, tra cứu lịch hẹn và kiểm tra thanh toán tại VitaCare.
              </Text>
            </View>

            <Text className="mb-2.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Gợi ý nhanh
            </Text>
            <View className="gap-2">
              {initialSuggestions.map(text => (
                <TouchableOpacity
                  key={text}
                  disabled={busy}
                  onPress={() => { void send(text) }}
                  activeOpacity={0.7}
                  className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-white px-4 py-3.5"
                >
                  <Text className="text-sm font-medium text-slate-700">{text}</Text>
                  <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          <FlatList
            ref={list}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item, index) => item.id || String(index)}
            contentContainerStyle={{ paddingTop: 12, paddingBottom: 8 }}
            onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
            ListFooterComponent={
              busy ? (
                <View className="mb-3 flex-row items-center gap-2 self-start">
                  {renderBotAvatar()}
                  <View className="flex-row items-center rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3">
                    <TypingDots />
                  </View>
                </View>
              ) : undefined
            }
          />
        )}

        {dynamicSuggestions.length > 0 && !busy ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-2 max-h-10"
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          >
            {dynamicSuggestions.map(text => (
              <TouchableOpacity
                key={text}
                onPress={() => { void send(text) }}
                className="rounded-full border border-primary-200 bg-primary-50/70 px-3 py-1.5"
              >
                <Text className="text-xs font-medium text-primary-800">{text}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        <View className="mb-2 flex-row items-center rounded-xl border border-slate-200 bg-white px-3 py-1">
          <TextInput
            value={input}
            onChangeText={setInput}
            maxLength={1000}
            editable={!busy}
            returnKeyType="send"
            onSubmitEditing={() => { void send() }}
            placeholder="Bạn muốn tìm dịch vụ hoặc lịch khám nào?"
            placeholderTextColor="#94a3b8"
            style={{ height: 40 }}
            className="flex-1 text-sm text-slate-800 outline-none"
          />
          <TouchableOpacity
            accessibilityLabel="Gửi tin nhắn"
            disabled={busy || !input.trim()}
            onPress={() => { void send() }}
            className="p-2"
          >
            <Ionicons name="send" size={20} color={busy || !input.trim() ? '#94a3b8' : '#047857'} />
          </TouchableOpacity>
        </View>
        <Text className="mb-3 text-center text-[10px] text-slate-400">
          Hỗ trợ tìm kiếm và đặt lịch. Không tư vấn triệu chứng hoặc chẩn đoán bệnh.
        </Text>
      </KeyboardAvoidingView>
    </ScreenShell>
  )
}
