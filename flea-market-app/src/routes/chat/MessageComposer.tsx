import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChatRequestError, sendMessage, type MessageDraft, type MessageTarget, type SentMessage } from '../../api/chat'
import { Icon } from '../../components/Storefront/Icon'

const maxLength = 1000

export function MessageComposer({ target, firebaseUid, sold, onSent }: {
  target: MessageTarget
  firebaseUid: string
  sold: boolean
  onSent: (result: SentMessage) => void
}) {
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [soldOnSend, setSoldOnSend] = useState(false)
  const submission = useRef<AbortController | null>(null)
  const lastDraft = useRef<MessageDraft | null>(null)
  const trimmed = body.trim()
  const length = Array.from(trimmed).length
  const readOnly = sold || soldOnSend
  const showInput = !readOnly || Boolean(body)

  useEffect(() => () => submission.current?.abort(), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submission.current || readOnly || length < 1 || length > maxLength) return
    const controller = new AbortController()
    submission.current = controller
    setSending(true)
    setError('')
    try {
      const draft = lastDraft.current?.body === trimmed
        ? lastDraft.current
        : { body: trimmed, client_message_id: crypto.randomUUID() }
      lastDraft.current = draft
      const result = await sendMessage(target, draft, firebaseUid, controller.signal)
      if (controller.signal.aborted) return
      lastDraft.current = null
      setBody('')
      onSent(result)
    } catch (cause) {
      if (controller.signal.aborted) return
      if (cause instanceof ChatRequestError && cause.code === 'ITEM_SOLD') setSoldOnSend(true)
      setError(cause instanceof ChatRequestError ? cause.message : '送信結果を確認できませんでした。もう一度お試しください。')
    } finally {
      if (!controller.signal.aborted) {
        submission.current = null
        setSending(false)
      }
    }
  }

  return (
    <form className="chat-panel chat-compose" onSubmit={(event) => void submit(event)}>
      {showInput && (
        <>
          <label htmlFor="chat-body">メッセージ</label>
          <textarea id="chat-body" rows={3} value={body} disabled={sending} readOnly={readOnly}
            aria-describedby="chat-length" aria-invalid={length > maxLength}
            onChange={(event) => {
              setBody(event.currentTarget.value)
              setError('')
            }} />
        </>
      )}
      {error && <p className="chat-error" role="alert">{error}</p>}
      {showInput && (
        <div className="chat-compose-actions">
          <p id="chat-length" className={length > maxLength ? 'chat-error' : 'chat-muted'}>{length} / {maxLength}文字</p>
          {!readOnly && (
            <button className="store-button store-button--accent chat-send-button" type="submit"
              disabled={sending || length < 1 || length > maxLength}>
              {sending ? '送信中…' : error ? '再試行' : '送信する'}
              <Icon name="send" />
            </button>
          )}
        </div>
      )}
      {readOnly && <p className="chat-compose-notice">売り切れのため、この商品へのメッセージは送信できません。</p>}
    </form>
  )
}
