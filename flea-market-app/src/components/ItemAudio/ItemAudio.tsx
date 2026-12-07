import { useState } from 'react'
import { audioTypes, maxAudioMiB } from './useAudioAttachment'
import './itemAudio.css'

export function AudioFilePicker({ id, error, disabled, onSelect }: {
  id: string
  error: string
  disabled?: boolean
  onSelect: (file: File) => void
}) {
  return (
    <div className="item-audio-picker">
      <label htmlFor={id}>音声ファイルを選択</label>
      <p className="item-audio-hint" id={`${id}-hint`}>
        MP3・M4A（AAC）、{maxAudioMiB} MiBまで。音源は商品詳細で公開されます。
      </p>
      <input id={id} type="file" accept={['.mp3', '.m4a', ...audioTypes].join(',')}
        disabled={disabled} aria-invalid={!!error}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) onSelect(file)
        }} />
      {error && <p className="item-audio-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  )
}

export function AudioPlayer({ src, label }: { src: string; label: string }) {
  const [failedSource, setFailedSource] = useState<string | null>(null)
  return (
    <div className="item-audio-player">
      <audio key={src} controls preload="none" src={src} aria-label={label} onError={() => setFailedSource(src)} />
      {failedSource === src && <p className="item-audio-error" role="status">音源を再生できませんでした。</p>}
    </div>
  )
}
