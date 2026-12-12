import { useCallback, useLayoutEffect, useRef } from 'react'
import { useParams } from 'react-router'
import { useAuth } from '../../auth/authContext'
import { BackLink } from '../../components/Storefront/BackLink'
import { Icon } from '../../components/Storefront/Icon'
import { paths } from '../paths'
import { ChatError, ChatItemHeading } from './ChatComponents'
import { dateFormat, otherName } from './chatDisplay'
import { MessageComposer } from './MessageComposer'
import { useConversationMessages, type MessageUpdate } from './useConversationMessages'

export function ConversationPage() {
  const { conversationId } = useParams()
  const { state } = useAuth()
  if (!conversationId || state.status !== 'ready') return null
  return <ConversationRoom key={JSON.stringify([state.firebaseUid, conversationId])} conversationId={conversationId}
    firebaseUid={state.firebaseUid} userId={state.user.id} />
}

function ConversationRoom({ conversationId, firebaseUid, userId }: {
  conversationId: string
  firebaseUid: string
  userId: string
}) {
  const scrollArea = useRef<HTMLDivElement>(null)
  const scrollSnapshot = useRef<{ height: number; top: number } | 'bottom' | null>(null)
  const prepareScroll = useCallback((update: MessageUpdate) => {
    const area = scrollArea.current
    switch (update) {
      case 'new':
        if (!area || area.scrollHeight - area.scrollTop - area.clientHeight < 40) scrollSnapshot.current ??= 'bottom'
        break
      case 'older':
        if (area) scrollSnapshot.current = { height: area.scrollHeight, top: area.scrollTop }
        break
      case 'sent':
        scrollSnapshot.current = 'bottom'
        break
    }
  }, [])
  const { history, error, olderError, loadingOlder, loadOlder, retry, addSentMessage } =
    useConversationMessages(conversationId, firebaseUid, prepareScroll)

  useLayoutEffect(() => {
    const area = scrollArea.current
    const snapshot = scrollSnapshot.current
    if (area && snapshot) {
      area.scrollTop = snapshot === 'bottom' ? area.scrollHeight : snapshot.top + area.scrollHeight - snapshot.height
    }
    scrollSnapshot.current = null
  }, [history?.messages])

  return (
    <main className="store-shell chat">
      <BackLink className="store-button" to={paths.conversations}>メッセージ一覧に戻る</BackLink>
      {error && <ChatError message={error} retry={retry} />}
      {!history && !error && <p role="status">会話を読み込み中…</p>}
      {history && (
        <>
          <ChatItemHeading item={history.conversation} nickname={otherName(history.conversation)} />
          <div className="chat-panel chat-thread">
            <section className="chat-history" aria-label="メッセージ履歴">
              {history.hasOlder && (
                <button className="store-button" type="button" disabled={loadingOlder} onClick={() => void loadOlder()}>
                  <Icon name="history" />
                  {loadingOlder ? '読み込み中…' : '以前のメッセージを表示'}
                </button>
              )}
              {olderError && <p className="chat-error" role="alert">{olderError}</p>}
              <div className="chat-scroll" ref={scrollArea} tabIndex={0} role="region" aria-label="会話の内容">
                <ol className="chat-messages" role="list">
                  {history.messages.map((message) => {
                    const mine = message.sender_id === userId
                    return (
                      <li key={message.id} className={mine ? 'chat-message chat-message--mine' : 'chat-message'}>
                        <div className="chat-message-meta">
                          <strong>{mine ? '自分' : otherName(history.conversation)}</strong>
                          <time dateTime={message.created_at}>{dateFormat.format(new Date(message.created_at))}</time>
                        </div>
                        <p className="chat-bubble">{message.body}</p>
                      </li>
                    )
                  })}
                </ol>
              </div>
            </section>
            <MessageComposer target={{ conversationId }} firebaseUid={firebaseUid} sold={history.conversation.item_status === 'sold'}
              onSent={({ message }) => addSentMessage(message)} />
          </div>
        </>
      )}
    </main>
  )
}
