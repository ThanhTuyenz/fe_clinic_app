import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { io, type Socket } from 'socket.io-client'
import { ScreenShell } from '../../src/components/common/ScreenShell'
import { resolveApiBaseUrl } from '../../src/constants/config'
import { appointmentService } from '../../src/services/appointmentService'
import type { AppointmentQueueStatus } from '../../src/types/appointment'

function formatQueueNum(num: number | null | undefined) {
  if (num == null) return '—'
  return String(num).padStart(2, '0')
}

export default function DoctorQueueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [data, setData] = useState<AppointmentQueueStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [socketConnected, setSocketConnected] = useState(false)
  const doctorIdRef = useRef<string | null>(null)

  const fetchQueue = useCallback(async (silent = false) => {
    if (!id) return
    if (!silent) setLoading(true)
    else setRefreshing(true)
    setError(null)
    try {
      const res = await appointmentService.getQueueStatus(id)
      setData(res)
      doctorIdRef.current = res.doctor?.id ?? null
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải hàng đợi.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [id])

  useEffect(() => {
    void fetchQueue(false)
    const timer = setInterval(() => void fetchQueue(true), 15000)
    return () => clearInterval(timer)
  }, [fetchQueue])

  useEffect(() => {
    const socketBase = resolveApiBaseUrl().replace(/\/api\/v1\/?$/, '')
    const socket: Socket = io(socketBase, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    })

    socket.on('connect', () => {
      setSocketConnected(true)
      if (doctorIdRef.current) {
        socket.emit('join:room', `doctor:${doctorIdRef.current}`)
      }
    })
    socket.on('disconnect', () => setSocketConnected(false))
    socket.on('appointment:status_changed', (payload?: { doctorId?: string }) => {
      if (!payload?.doctorId || !doctorIdRef.current || payload.doctorId === doctorIdRef.current) {
        void fetchQueue(true)
      }
    })

    return () => {
      if (doctorIdRef.current) {
        socket.emit('leave:room', `doctor:${doctorIdRef.current}`)
      }
      socket.disconnect()
    }
  }, [fetchQueue])

  const doctorLabel = (() => {
    if (!data?.doctor) return 'Bác sĩ phụ trách'
    const name = data.doctor.fullName?.trim() || ''
    if (!data.doctor.academicRank || /^(BS\.|ThS\.|TS\.|PGS\.|GS\.|Bác sĩ)/i.test(name)) {
      return name || 'Bác sĩ phụ trách'
    }
    return `${data.doctor.academicRank} ${name}`
  })()

  return (
    <ScreenShell title="Hàng đợi phòng khám" showBackButton>
      <ScrollView
        className="flex-1 bg-slate-50 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void fetchQueue(true)} tintColor="#28a745" />}
      >
        {loading ? (
          <View className="py-16 items-center justify-center">
            <ActivityIndicator size="large" color="#28a745" />
            <Text className="text-xs text-slate-500 mt-3">Đang tải hàng đợi bác sĩ...</Text>
          </View>
        ) : error ? (
          <View className="rounded-lg border border-rose-200 bg-rose-50 p-4">
            <Text className="text-xs font-medium text-rose-700">{error}</Text>
            <TouchableOpacity
              onPress={() => void fetchQueue(false)}
              className="mt-3 self-start rounded-lg bg-rose-600 px-3 py-1.5"
            >
              <Text className="text-xs font-bold text-white">Thử lại</Text>
            </TouchableOpacity>
          </View>
        ) : data ? (
          <View className="gap-3">
            {/* Thông tin phòng khám & trạng thái lượt của bạn */}
            <View className="bg-white rounded-lg border border-slate-200 p-4">
              <View className="flex-row items-center justify-between mb-2">
                <Text className={`text-[11px] font-semibold ${socketConnected ? 'text-blue-700' : 'text-slate-500'}`}>
                  {socketConnected ? 'Cập nhật trực tiếp' : 'Đang đồng bộ'}
                </Text>
                {data.bookingCode ? (
                  <Text className="text-xs font-mono text-slate-400">#{data.bookingCode}</Text>
                ) : null}
              </View>

              <Text className="text-base font-bold text-slate-900">{doctorLabel}</Text>
              <Text className="text-xs text-slate-500 mt-1">
                {data.branch?.name || 'VitaCare Clinic'}
                {data.room?.name ? ` · ${data.room.code || ''} (${data.room.name})` : ''}
              </Text>
              {data.startTime ? (
                <Text className="text-xs text-slate-500 mt-0.5">
                  Khung giờ: {data.startTime}{data.endTime ? ` - ${data.endTime}` : ''} · {data.appointmentDate}
                </Text>
              ) : null}

              <View className="mt-3 pt-2.5 border-t border-slate-100">
                <Text className="text-xs font-medium text-slate-700">
                  {data.status === 'CHECKED_IN'
                    ? data.aheadCount === 0
                      ? 'Đến lượt bạn hoặc sắp được gọi vào khám.'
                      : `Hiện có ${data.aheadCount} người đã check-in đứng trước bạn.`
                    : data.status === 'COMPLETED'
                      ? 'Ca khám của bạn đã hoàn tất.'
                      : `Chưa check-in tại quầy · Hiện có ${data.totalWaiting} người đang chờ.`}
                </Text>
              </View>
            </View>

            {/* Danh sách hàng đợi dạng dòng phẳng */}
            <View className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <View className="px-4 py-3 border-b border-slate-100 flex-row items-center justify-between">
                <Text className="text-xs font-bold text-slate-700">
                  Thứ tự chờ khám ({data.totalWaiting})
                </Text>
                {data.queueNumber != null ? (
                  <Text className="text-xs font-bold text-primary-700">
                    STT của bạn: {formatQueueNum(data.queueNumber)}
                  </Text>
                ) : null}
              </View>

              {data.queue.length === 0 ? (
                <Text className="text-xs text-slate-500 text-center py-6">
                  Hiện chưa có bệnh nhân nào check-in trong hàng đợi của bác sĩ.
                </Text>
              ) : (
                <View>
                  {data.queue.map((entry, index) => (
                    <View
                      key={`${entry.position}-${entry.queueNumber}`}
                      className={`flex-row items-center justify-between px-4 py-3 ${
                        index < data.queue.length - 1 ? 'border-b border-slate-100' : ''
                      } ${entry.isMe ? 'bg-primary-50/70' : ''}`}
                    >
                      <View className="flex-row items-center gap-2">
                        <Text className={`text-sm font-bold ${entry.isMe ? 'text-primary-800' : 'text-slate-900'}`}>
                          STT {formatQueueNum(entry.queueNumber)}
                        </Text>
                        {entry.isMe ? (
                          <Text className="text-xs font-bold text-primary-700">· Bạn</Text>
                        ) : null}
                        {entry.isLateCheckIn ? (
                          <Text className="text-xs font-semibold text-amber-700">· Đến trễ</Text>
                        ) : null}
                      </View>
                      <Text className="text-xs text-slate-500">
                        {entry.startTime ? `Khung ${entry.startTime}` : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </ScreenShell>
  )
}
