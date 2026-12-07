import { useEffect, useRef, useState } from 'react'

export const maxAudioMiB = 10
export const audioTypes = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a']

export function useAudioAttachment() {
  const [attachment, setAttachment] = useState<{ file: File; url: string } | null>(null)
  const [error, setError] = useState('')
  const previewUrl = useRef<string | null>(null)

  useEffect(() => () => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
  }, [])

  function select(file: File) {
    if (!/\.(mp3|m4a)$/i.test(file.name) && !audioTypes.includes(file.type)) {
      setError('MP3またはM4A（AAC）の音声ファイルを選んでください。')
      return
    }
    if (!file.size || file.size > maxAudioMiB * 1024 * 1024) {
      setError(`空でない${maxAudioMiB} MiB以下の音声ファイルを選んでください。`)
      return
    }

    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
    const url = URL.createObjectURL(file)
    previewUrl.current = url
    setAttachment({ file, url })
    setError('')
  }

  function clear() {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
    previewUrl.current = null
    setAttachment(null)
    setError('')
  }

  return { attachment, error, select, clear, setError }
}
