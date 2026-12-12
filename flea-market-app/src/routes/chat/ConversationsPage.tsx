import { useCallback, useState } from 'react'
import { ChatRequestError, getConversations, type ConversationPage } from '../../api/chat'
import { useAuth } from '../../auth/authContext'
import { BackLink } from '../../components/Storefront/BackLink'
import { Icon } from '../../components/Storefront/Icon'
import { StoreEntry } from '../../components/Storefront/StoreEntry'
import { paths } from '../paths'
import { ChatError } from './ChatComponents'
import { chatErrorMessage, conversationPath, dateFormat, otherName } from './chatDisplay'
import { useChatPolling } from './useChatPolling'

export function ConversationsPage() {
  const { state } = useAuth()
  if (state.status !== 'ready') return null
  return <Inbox key={state.firebaseUid} firebaseUid={state.firebaseUid} />
}

function Inbox({ firebaseUid }: { firebaseUid: string }) {
  const [cursors, setCursors] = useState<string[]>([])
  const cursor = cursors.at(-1) ?? null
  return (
    <main className="store-shell chat">
      <BackLink className="store-button" to={paths.myPage}>マイページに戻る</BackLink>
      <h1>メッセージ</h1>
      <InboxPage key={cursor} firebaseUid={firebaseUid} cursor={cursor}
        previous={() => setCursors((current) => current.slice(0, -1))}
        next={(nextCursor) => setCursors((current) => [...current, nextCursor])} />
    </main>
  )
}

function InboxPage({ firebaseUid, cursor, previous, next }: {
  firebaseUid: string
  cursor: string | null
  previous: () => void
  next: (cursor: string) => void
}) {
  const [page, setPage] = useState<ConversationPage | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(async (signal: AbortSignal) => {
    try {
      const result = await getConversations(cursor, firebaseUid, signal)
      if (!signal.aborted) {
        setPage(result)
        setError('')
      }
    } catch (cause) {
      if (signal.aborted) return
      if (cause instanceof ChatRequestError && cause.code === 'UNAUTHENTICATED') setPage(null)
      setError(chatErrorMessage(cause))
    }
  }, [cursor, firebaseUid])
  const retry = useChatPolling(load)
  const nextCursor = page?.next_cursor

  return (
    <>
      {error && <ChatError message={error} retry={retry} />}
      {!page && !error && <p role="status">会話を読み込み中…</p>}
      {page && (
        page.conversations.length === 0
          ? <p className="chat-panel">{cursor ? 'このページに会話はありません。' : '会話はまだありません。'}</p>
          : <ul className="store-entry-list" role="list">
              {page.conversations.map((conversation) => (
                <li key={conversation.id}>
                  <StoreEntry to={conversationPath(conversation.id)} icon="message">
                    <strong>{conversation.item_title}</strong>
                    <span className="chat-inbox-meta">
                      <span>{otherName(conversation)}{conversation.item_status === 'sold' && ' · 売り切れ'}</span>
                      <time dateTime={conversation.last_message_at}>
                        {dateFormat.format(new Date(conversation.last_message_at))}
                      </time>
                    </span>
                  </StoreEntry>
                </li>
              ))}
            </ul>
      )}
      {(cursor || nextCursor) && (
        <nav className="chat-pagination" aria-label="会話一覧のページ切り替え">
          {cursor && <button className="store-button" type="button" onClick={previous}><Icon name="back" />前へ</button>}
          {nextCursor && <button className="store-button" type="button" onClick={() => next(nextCursor)}>次へ<Icon name="arrow" /></button>}
        </nav>
      )}
    </>
  )
}
