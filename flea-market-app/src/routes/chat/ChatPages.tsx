import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { generatePath, Link, Navigate, useNavigate, useParams } from 'react-router'
import {
  ChatRequestError, getConversations, getItemConversation, getMessages,
  type ChatItem, type ChatMessage, type Conversation, type ConversationPage,
} from '../../api/chat'
import { useAuth } from '../../auth/authContext'
import { BackLink } from '../../components/Storefront/BackLink'
import { Icon } from '../../components/Storefront/Icon'
import { StoreEntry } from '../../components/Storefront/StoreEntry'
import { useBackOriginState } from '../backNavigation'
import { useCatalogRequest } from '../catalog/useCatalogRequest'
import { paths } from '../paths'
import { MessageComposer } from './MessageComposer'
import { useChatPolling } from './useChatPolling'
import './chat.css'

const dateFormat = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'short', timeStyle: 'short' })

function conversationPath(conversationId: string) {
  return generatePath(paths.conversation, { conversationId })
}

function errorMessage(cause: unknown) {
  return cause instanceof ChatRequestError ? cause.message : 'メッセージを読み込めませんでした。'
}

function ChatError({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="chat-panel chat-feedback">
      <p className="chat-error" role="alert">{message}</p>
      {retry && <button className="store-button" type="button" onClick={retry}>再試行</button>}
    </div>
  )
}

function ChatItemHeading({ item, nickname, showItemLink = true }: { item: ChatItem; nickname: string; showItemLink?: boolean }) {
  const backOrigin = useBackOriginState()
  return (
    <header className="chat-panel chat-heading">
      <h1>{item.item_title}</h1>
      <p>相手 <strong>{nickname}</strong></p>
      {showItemLink && (
        <Link className="store-button" to={generatePath(paths.item, { itemId: item.item_id })} state={backOrigin}>
          商品詳細を見る <Icon name="arrow" />
        </Link>
      )}
    </header>
  )
}

export function ItemQuestionPage() {
  const { itemId } = useParams()
  const { state } = useAuth()
  if (!itemId || state.status !== 'ready') return null
  return <ItemQuestion key={JSON.stringify([state.firebaseUid, itemId])} itemId={itemId} firebaseUid={state.firebaseUid} />
}

function ItemQuestion({ itemId, firebaseUid }: { itemId: string; firebaseUid: string }) {
  const navigate = useNavigate()
  const load = useCallback((signal: AbortSignal) => getItemConversation(itemId, firebaseUid, signal), [itemId, firebaseUid])
  const { state, retry } = useCatalogRequest(load)

  if (state.status === 'ready' && state.data.conversation_id) {
    return <Navigate to={conversationPath(state.data.conversation_id)} replace />
  }

  return (
    <main className="store-shell chat">
      <BackLink to={generatePath(paths.item, { itemId })} restoreOrigin>商品詳細に戻る</BackLink>
      {state.status === 'loading' && <p role="status">質問画面を読み込み中…</p>}
      {state.status === 'failed' && <ChatError message={errorMessage(state.error)} retry={retry} />}
      {state.status === 'ready' && <>
        <ChatItemHeading item={state.data} nickname={state.data.other_nickname ?? '出品者'} showItemLink={false} />
        <MessageComposer target={{ itemId }} firebaseUid={firebaseUid} sold={state.data.item_status === 'sold'}
          onSent={({ conversation_id }) => { void navigate(conversationPath(conversation_id), { replace: true }) }} />
      </>}
    </main>
  )
}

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
      setError(errorMessage(cause))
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

function otherName(conversation: Conversation) {
  return conversation.other_nickname ?? (conversation.other_role === 'seller' ? '出品者' : '質問者')
}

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
  const [history, setHistory] = useState<History | null>(null)
  const [error, setError] = useState('')
  const [olderError, setOlderError] = useState('')
  const [loadingOlder, setLoadingOlder] = useState(false)
  // 送信結果はすぐ表示するが、途中の返信を取りこぼさないよう取得済みの位置は更新しない。
  const latestFetched = useRef<string | null>(null)
  const olderRequest = useRef<AbortController | null>(null)
  const scrollArea = useRef<HTMLDivElement>(null)
  const scrollSnapshot = useRef<{ height: number; top: number } | 'bottom' | null>(null)

  useEffect(() => () => olderRequest.current?.abort(), [])

  useLayoutEffect(() => {
    const area = scrollArea.current
    const snapshot = scrollSnapshot.current
    if (area && snapshot) {
      area.scrollTop = snapshot === 'bottom' ? area.scrollHeight : snapshot.top + area.scrollHeight - snapshot.height
    }
    scrollSnapshot.current = null
  }, [history?.messages])

  const load = useCallback(async (signal: AbortSignal) => {
    try {
      const after = latestFetched.current
      const page = await getMessages(conversationId, firebaseUid, signal, after ? { after } : undefined)
      if (signal.aborted) return
      const latest = page.messages.at(-1)
      if (latest) {
        latestFetched.current = latest.id
        const area = scrollArea.current
        if (!area || area.scrollHeight - area.scrollTop - area.clientHeight < 40) scrollSnapshot.current ??= 'bottom'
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
      setError(errorMessage(cause))
    }
  }, [conversationId, firebaseUid])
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
      const area = scrollArea.current
      if (area && page.messages.length) scrollSnapshot.current = { height: area.scrollHeight, top: area.scrollTop }
      setHistory((current) => current && {
        ...current, messages: mergeMessages(current.messages, page.messages), hasOlder: page.has_more,
      })
    } catch (cause) {
      if (!controller.signal.aborted) setOlderError(errorMessage(cause))
    } finally {
      olderRequest.current = null
      if (!controller.signal.aborted) setLoadingOlder(false)
    }
  }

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
              onSent={({ message }) => {
                scrollSnapshot.current = 'bottom'
                setHistory((current) => current && { ...current, messages: mergeMessages(current.messages, [message]) })
                retry()
              }} />
          </div>
        </>
      )}
    </main>
  )
}
