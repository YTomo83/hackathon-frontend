import { generatePath, Link } from 'react-router'
import type { ChatItem } from '../../api/chat'
import { Icon } from '../../components/Storefront/Icon'
import { useBackOriginState } from '../backNavigation'
import { paths } from '../paths'
import './chat.css'

export function ChatError({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="chat-panel chat-feedback">
      <p className="chat-error" role="alert">{message}</p>
      {retry && <button className="store-button" type="button" onClick={retry}>再試行</button>}
    </div>
  )
}

export function ChatItemHeading({ item, nickname, showItemLink = true }: { item: ChatItem; nickname: string; showItemLink?: boolean }) {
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
