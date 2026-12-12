import { generatePath } from 'react-router'
import { ChatRequestError, type Conversation } from '../../api/chat'
import { paths } from '../paths'

export const dateFormat = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'short', timeStyle: 'short' })

export function conversationPath(conversationId: string) {
  return generatePath(paths.conversation, { conversationId })
}

export function chatErrorMessage(cause: unknown) {
  return cause instanceof ChatRequestError ? cause.message : 'メッセージを読み込めませんでした。'
}

export function otherName(conversation: Conversation) {
  return conversation.other_nickname ?? (conversation.other_role === 'seller' ? '出品者' : '質問者')
}
