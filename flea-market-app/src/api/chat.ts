import { fetchAuthenticated } from './fetchAuthenticated'

export type ChatItem = {
  item_id: string
  item_title: string
  item_status: 'listed' | 'sold'
  other_nickname: string | null
}

export type Conversation = ChatItem & {
  id: string
  other_role: 'seller' | 'questioner'
  last_message_at: string
}

export type ConversationPage = {
  conversations: Conversation[]
  next_cursor: string | null
}

export type ChatMessage = {
  id: string
  sender_id: string
  body: string
  created_at: string
}

type MessagePage = {
  conversation: Conversation
  messages: ChatMessage[]
  has_more: boolean
}

export type MessageDraft = { body: string; client_message_id: string }
export type SentMessage = { conversation_id: string; message: ChatMessage }
export type MessageTarget = { itemId: string } | { conversationId: string }

export class ChatRequestError extends Error {
  readonly code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.code = code
  }
}

async function requestChat<T>(
  path: string, firebaseUid: string, signal: AbortSignal, draft?: MessageDraft,
): Promise<T> {
  const response = await fetchAuthenticated(path, {
    method: draft ? 'POST' : 'GET',
    firebaseUid,
    createError: (message, status) => new ChatRequestError(message, status === 401 ? 'UNAUTHENTICATED' : undefined),
    headers: draft ? { 'Content-Type': 'application/json' } : undefined,
    body: draft ? JSON.stringify(draft) : undefined,
    cache: 'no-store',
    signal,
  })
  if (!response.ok) {
    const payload: { error?: { code?: string; message?: string } } | null = await response.json().catch(() => null)
    const fallback = draft ? 'メッセージを送信できませんでした。' : 'メッセージを読み込めませんでした。'
    throw new ChatRequestError(payload?.error?.message ?? fallback, payload?.error?.code)
  }
  return response.json()
}

export function getItemConversation(itemId: string, firebaseUid: string, signal: AbortSignal) {
  return requestChat<ChatItem & { conversation_id: string | null }>(
    `/items/${encodeURIComponent(itemId)}/conversation`, firebaseUid, signal,
  )
}

export function getConversations(cursor: string | null, firebaseUid: string, signal: AbortSignal) {
  const query = new URLSearchParams({ limit: '20' })
  if (cursor) query.set('cursor', cursor)
  return requestChat<ConversationPage>(`/conversations?${query}`, firebaseUid, signal)
}

export function getMessages(
  conversationId: string, firebaseUid: string, signal: AbortSignal,
  boundary?: { before: string } | { after: string },
) {
  const query = new URLSearchParams({ limit: '30' })
  if (boundary) {
    if ('before' in boundary) query.set('before_id', boundary.before)
    else query.set('after_id', boundary.after)
  }
  return requestChat<MessagePage>(
    `/conversations/${encodeURIComponent(conversationId)}/messages?${query}`, firebaseUid, signal,
  )
}

export function sendMessage(target: MessageTarget, draft: MessageDraft, firebaseUid: string, signal: AbortSignal) {
  const path = 'itemId' in target
    ? `/items/${encodeURIComponent(target.itemId)}/conversation/messages`
    : `/conversations/${encodeURIComponent(target.conversationId)}/messages`
  return requestChat<SentMessage>(path, firebaseUid, signal, draft)
}
