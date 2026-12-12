import { useCallback } from 'react'
import { generatePath, Navigate, useNavigate, useParams } from 'react-router'
import { getItemConversation } from '../../api/chat'
import { useAuth } from '../../auth/authContext'
import { BackLink } from '../../components/Storefront/BackLink'
import { useCatalogRequest } from '../catalog/useCatalogRequest'
import { paths } from '../paths'
import { ChatError, ChatItemHeading } from './ChatComponents'
import { chatErrorMessage, conversationPath } from './chatDisplay'
import { MessageComposer } from './MessageComposer'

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
      {state.status === 'failed' && <ChatError message={chatErrorMessage(state.error)} retry={retry} />}
      {state.status === 'ready' && <>
        <ChatItemHeading item={state.data} nickname={state.data.other_nickname ?? '出品者'} showItemLink={false} />
        <MessageComposer target={{ itemId }} firebaseUid={firebaseUid} sold={state.data.item_status === 'sold'}
          onSent={({ conversation_id }) => { void navigate(conversationPath(conversation_id), { replace: true }) }} />
      </>}
    </main>
  )
}
