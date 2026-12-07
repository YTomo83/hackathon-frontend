import { useEffect, useRef, useState } from 'react'
import { ItemPublishError } from '../../api/catalog'
import { updateItemAudio } from '../../api/itemAudio'
import { AudioFilePicker, AudioPlayer } from '../../components/ItemAudio/ItemAudio'
import { useAudioAttachment } from '../../components/ItemAudio/useAudioAttachment'

function ItemAudioEditor({ itemId, firebaseUid, hasAudio, onChange }: {
  itemId: string
  firebaseUid: string
  hasAudio: boolean
  onChange: (url: string | null) => void
}) {
  const audio = useAudioAttachment()
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const submission = useRef<AbortController | null>(null)

  useEffect(() => () => submission.current?.abort(), [])

  async function save(file: File | null) {
    if (submission.current) return
    const controller = new AbortController()
    submission.current = controller
    setSaving(true)
    setStatus('')
    audio.setError('')
    try {
      const url = await updateItemAudio(itemId, firebaseUid, file, controller.signal)
      if (controller.signal.aborted) return
      onChange(url)
      audio.clear()
      setStatus(file ? '音源を公開しました。' : '音源を削除しました。')
    } catch (error) {
      if (!controller.signal.aborted) {
        audio.setError(error instanceof ItemPublishError
          ? error.message : '更新結果を確認できませんでした。商品詳細を再読み込みしてください。')
      }
    } finally {
      submission.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  return (
    <div className="item-audio-editor" aria-busy={saving}>
      <AudioFilePicker id="detail-audio" error={audio.error} disabled={saving} onSelect={(file) => {
        setStatus('')
        audio.select(file)
      }} />
      {audio.attachment && (
        <div className="item-audio-selection">
          <p>{audio.attachment.file.name}</p>
          <AudioPlayer src={audio.attachment.url} label="選択した演奏音源の試聴" />
          <div className="item-audio-actions">
            <button type="button" className="store-button store-button--accent" disabled={saving}
              onClick={() => { if (audio.attachment) void save(audio.attachment.file) }}>
              {hasAudio ? '音源を差し替える' : '音源を公開する'}
            </button>
            <button type="button" className="store-button" disabled={saving} onClick={audio.clear}>取り消す</button>
          </div>
        </div>
      )}
      {hasAudio && !audio.attachment && (
        <div className="item-audio-actions">
          <button type="button" className="store-button" disabled={saving}
            onClick={() => { if (window.confirm('公開中の演奏音源を削除しますか？')) void save(null) }}>
            音源を削除する
          </button>
        </div>
      )}
      {(saving || status) && <p className="item-audio-status" role="status">{saving ? '音源を更新中…' : status}</p>}
    </div>
  )
}

export function ItemAudioSection({ itemId, initialAudioUrl, sellerFirebaseUid }: {
  itemId: string
  initialAudioUrl: string | null
  sellerFirebaseUid: string | null
}) {
  const [url, setUrl] = useState(initialAudioUrl)
  if (!url && !sellerFirebaseUid) return null

  return (
    <section aria-labelledby="item-audio-heading">
      <h2 id="item-audio-heading">{url ? '演奏を聴く' : '演奏音源'}</h2>
      {url && <AudioPlayer src={url} label="商品の演奏音源" />}
      {sellerFirebaseUid && (
        <ItemAudioEditor key={sellerFirebaseUid} itemId={itemId} firebaseUid={sellerFirebaseUid}
          hasAudio={!!url} onChange={setUrl} />
      )}
    </section>
  )
}
