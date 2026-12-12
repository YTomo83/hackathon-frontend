import { useCallback, useEffect, useRef, useState } from 'react'
import { ChatRequestError, getMessages, type ChatMessage, type Conversation } from '../../api/chat'
import { chatErrorMessage } from './chatDisplay'
import { useChatPolling } from './useChatPolling'

function mergeMessages(current: ChatMessage[], received: ChatMessage[]) {
  if (received.length === 0) return current
  const byId = new Map(current.map((message) => [message.id, message]))
  for (const message of received) byId.set(message.id, message)
  return [...byId.values()].sort((left, right) => {
    if (left.id === right.id) return 0
    return BigInt(left.id) < BigInt(right.id) ? -1 : 1
  })
}

type History = {
  conversation: Conversation
  messages: ChatMessage[]
  hasOlder: boolean
}

export type MessageUpdate = 'new' | 'older' | 'sent'

export function useConversationMessages(
  conversationId: string,
  firebaseUid: string,
  beforeMessagesChange: (update: MessageUpdate) => void,
) {
  const [history, setHistory] = useState<History | null>(null)
  const [error, setError] = useState('')
  const [olderError, setOlderError] = useState('')
  const [loadingOlder, setLoadingOlder] = useState(false)
  // 送信結果はすぐ表示するが、途中の返信を取りこぼさないよう取得済みの位置は更新しない。
  const latestFetched = useRef<string | null>(null)
  const olderRequest = useRef<AbortController | null>(null)

  useEffect(() => () => olderRequest.current?.abort(), [])

  const load = useCallback(async (signal: AbortSignal) => {
    try {
      const after = latestFetched.current
      const page = await getMessages(conversationId, firebaseUid, signal, after ? { after } : undefined)
      if (signal.aborted) return
      const latest = page.messages.at(-1)
      if (latest) {
        latestFetched.current = latest.id
        beforeMessagesChange('new')
      }
      setHistory((current) => ({
        conversation: page.conversation,
        messages: mergeMessages(current?.messages ?? [], page.messages),
        hasOlder: after ? current?.hasOlder ?? false : page.has_more,
      }))
      setError('')
    } catch (cause) {
      if (signal.aborted) return
      if (cause instanceof ChatRequestError && ['CONVERSATION_NOT_FOUND', 'UNAUTHENTICATED'].includes(cause.code ?? '')) {
        setHistory(null)
        latestFetched.current = null
      }
      setError(chatErrorMessage(cause))
    }
  }, [conversationId, firebaseUid, beforeMessagesChange])
  const retry = useChatPolling(load)

  async function loadOlder() {
    const oldest = history?.messages[0]
    if (!oldest || olderRequest.current) return
    const controller = new AbortController()
    olderRequest.current = controller
    setLoadingOlder(true)
    setOlderError('')
    try {
      const page = await getMessages(conversationId, firebaseUid, controller.signal, { before: oldest.id })
      if (controller.signal.aborted) return
      if (page.messages.length) beforeMessagesChange('older')
      setHistory((current) => current && {
        ...current, messages: mergeMessages(current.messages, page.messages), hasOlder: page.has_more,
      })
    } catch (cause) {
      if (!controller.signal.aborted) setOlderError(chatErrorMessage(cause))
    } finally {
      olderRequest.current = null
      if (!controller.signal.aborted) setLoadingOlder(false)
    }
  }

  function addSentMessage(message: ChatMessage) {
    beforeMessagesChange('sent')
    setHistory((current) => current && { ...current, messages: mergeMessages(current.messages, [message]) })
    retry()
  }

  return { history, error, olderError, loadingOlder, loadOlder, retry, addSentMessage }
}
