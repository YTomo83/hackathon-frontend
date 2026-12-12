import { useEffect, useRef, useState } from 'react'

export type SellPhoto = { file: File; url: string }

export const maxSellPhotos = 3
export const maxSellPhotoMiB = 5
export const sellPhotoTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxSellPhotoBytes = maxSellPhotoMiB * 1024 * 1024

export function useSellPhotos(onCoverChange: () => void) {
  const [photos, setPhotos] = useState<SellPhoto[]>([])
  const [error, setError] = useState('')
  const previewUrls = useRef(new Set<string>())

  useEffect(() => {
    const urls = previewUrls.current
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
      urls.clear()
    }
  }, [])

  function select(files: File[]) {
    if (files.length === 0) return
    if (photos.length + files.length > maxSellPhotos) {
      setError('商品写真は最大3枚までです。')
      return
    }
    if (files.some((file) => file.type ? !sellPhotoTypes.includes(file.type) : !/\.(jpe?g|png|webp)$/i.test(file.name))) {
      setError('JPEG・PNG・WebPの写真を選んでください。')
      return
    }
    if (files.some((file) => file.size > maxSellPhotoBytes || file.size === 0)) {
      setError(`写真は1枚あたり${maxSellPhotoMiB} MiBまでです。空のファイルは登録できません。`)
      return
    }

    const selected = files.map((file) => {
      const url = URL.createObjectURL(file)
      previewUrls.current.add(url)
      return { file, url }
    })
    setPhotos((previous) => [...previous, ...selected])
    setError('')
  }

  function move(index: number, direction: -1 | 1) {
    const next = [...photos]
    const [photo] = next.splice(index, 1)
    next.splice(index + direction, 0, photo)
    if (next[0] !== photos[0]) onCoverChange()
    setPhotos(next)
  }

  function remove(index: number) {
    if (index === 0) onCoverChange()
    const { url } = photos[index]
    URL.revokeObjectURL(url)
    previewUrls.current.delete(url)
    setPhotos(photos.filter((_, position) => position !== index))
    setError('')
  }

  return { photos, error, setError, select, move, remove }
}
