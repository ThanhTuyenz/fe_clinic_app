import { create } from 'zustand'
import type { AiChatResponse, ChatMessage } from '../services/aiService'

const MAX_CHAT_MESSAGES = 50

export const INITIAL_GREETING_MESSAGE: ChatMessage = {
  id: 'greeting',
  role: 'assistant',
  content:
    'Xin chào! Tôi hỗ trợ tìm dịch vụ, bác sĩ, lịch trống và tra cứu lịch hẹn tại VitaCare. Tôi không tư vấn triệu chứng hay chẩn đoán bệnh.',
}

interface AiChatState {
  messages: ChatMessage[]
  sessionId?: string
  response: AiChatResponse | null
  ownerUserId?: string | number
  setMessages: (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void
  setSessionId: (sessionId?: string) => void
  setResponse: (response: AiChatResponse | null) => void
  syncUser: (userId?: string | number) => void
  reset: (userId?: string | number) => void
}

export const useAiChatStore = create<AiChatState>((set, get) => ({
  messages: [INITIAL_GREETING_MESSAGE],
  sessionId: undefined,
  response: null,
  ownerUserId: undefined,

  setMessages: updater =>
    set(state => {
      const next = typeof updater === 'function' ? updater(state.messages) : updater
      return { messages: next.slice(-MAX_CHAT_MESSAGES) }
    }),

  setSessionId: sessionId => set({ sessionId }),

  setResponse: response => set({ response }),

  syncUser: userId => {
    const currentOwner = get().ownerUserId
    if (currentOwner !== userId) {
      set({
        ownerUserId: userId,
        messages: [INITIAL_GREETING_MESSAGE],
        sessionId: undefined,
        response: null,
      })
    }
  },

  reset: userId =>
    set({
      ownerUserId: userId,
      messages: [INITIAL_GREETING_MESSAGE],
      sessionId: undefined,
      response: null,
    }),
}))
