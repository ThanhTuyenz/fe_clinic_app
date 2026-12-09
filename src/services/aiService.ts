import { api, unwrapNestResponse } from './api'

export interface AiProposal {
  id: string
  expiresAt: string
  bookingMethodCode: string
  slotId: string
  doctorId: string
  branchId: string
  specialtyId?: string
  specialtyName?: string
  servicePackageId?: string
  doctorName: string
  branchName: string
  packageName?: string
  date: string
  startTime: string
  endTime: string
  fee: number
}

export interface AiDoctorCard {
  id: string
  fullName: string
  title?: string
  avatarUrl?: string | null
  specialtyName: string
  branchId: string
  branchName: string
  consultationFee: number
  bookingMethodCode?: 'CONSULTATION' | 'ONLINE_CONSULTATION'
}

export interface AiPackageCard {
  id: string
  code?: string
  name: string
  price: number
  description?: string
  branchId?: string
  specialtyId?: number
  bookingMethodCode?: string
  branches?: Array<{
    id: string
    name: string
    receptionHours: Array<{ days: number[]; startTime: string; endTime: string }>
  }>
}

export interface AiPaymentStatus {
  appointmentId: string
  bookingCode: string | null
  appointmentStatus: string
  status: string
  label: string
  invoiceTotal: number | null
  paymentAmount: number | null
  scope: 'APPOINTMENT' | 'BOOKING_ORDER'
  checkedAt: string
  freshness: 'DATABASE' | 'GATEWAY_SYNCED' | 'GATEWAY_UNAVAILABLE'
}

export interface AiBookingPreferences {
  branchId?: string | number | null
  date?: string | null
  period?: 'MORNING' | 'AFTERNOON' | 'EVENING' | null
  startTime?: string | null
}

export interface AiChatResponse {
  sessionId: string
  message: string
  step: 'GREETING' | 'COLLECTING_INFO' | 'PROPOSED' | 'ERROR'
  proposal?: AiProposal | null
  proposedPackages?: AiPackageCard[]
  doctors?: AiDoctorCard[]
  bookingPreferences?: AiBookingPreferences
  showAppointments?: boolean
  quickSuggestions?: string[]
  paymentStatus?: AiPaymentStatus | null
}

export type InChatBookingTarget =
  | { type: 'package'; pkg: AiPackageCard; preferences?: AiBookingPreferences }
  | { type: 'doctor'; doctor: AiDoctorCard; preferences?: AiBookingPreferences }

export interface ChatMessage {
  id?: string
  role: 'user' | 'assistant'
  content: string
  data?: AiChatResponse
  bookingFormTarget?: InChatBookingTarget
  proposalProfileId?: string
  proposalVoucherCode?: string
  proposalDiscountAmount?: number
  directDraft?: boolean
}

export const aiService = {
  async sendMessage(message: string, sessionId?: string, paymentAppointmentId?: string): Promise<AiChatResponse> {
    const response = await api.post(
      '/api/v1/ai/chat',
      { message, sessionId, ...(paymentAppointmentId ? { paymentAppointmentId } : {}) },
      { timeout: 60000 },
    )
    return unwrapNestResponse<AiChatResponse>(response.data)
  },
}
