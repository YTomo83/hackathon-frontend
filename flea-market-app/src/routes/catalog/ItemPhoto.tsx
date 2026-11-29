import { useState } from 'react'
import './itemPhoto.css'

export function ItemPhoto({ src, className = '', alt = '', eager = false, onUnavailable }: {
  src?: string | null
  className?: string
  alt?: string
  eager?: boolean
  onUnavailable?: () => void
}) {
  const [failedSrc, setFailedSrc] = useState<string>()

  if (!src || failedSrc === src) {
    return <span className={`item-photo-placeholder ${className}`}><span>写真なし</span></span>
  }

  return <img key={src} className={className} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'}
    onError={() => {
      setFailedSrc(src)
      onUnavailable?.()
    }} />
}
