import { useState } from 'react'
import type { ItemDetail } from '../../api/catalog'
import { ItemPhoto } from './ItemPhoto'

export function ItemGallery({ item }: { item: ItemDetail }) {
  const [selection, setSelection] = useState(0)
  const [failedUrls, setFailedUrls] = useState<string[]>([])
  const urls = item.image_urls?.length ? item.image_urls : item.cover_image_url ? [item.cover_image_url] : []
  const index = selection < urls.length ? selection : 0
  const url = urls[index]

  return (
    <figure className="detail-photo">
      <div className="detail-photo-frame">
        <ItemPhoto src={url} className="catalog-photo" alt={`${item.title}の写真 ${index + 1}`} eager
          onUnavailable={() => setFailedUrls((previous) => [...previous, url])} />
        {item.status === 'sold' && <span className="catalog-photo-badge">売り切れ</span>}
        {item.status === 'listed' && item.item_condition === 'new' && <span className="catalog-photo-badge">NEW</span>}
      </div>
      {urls.length > 1 && (
        <ul className="detail-thumbnails" aria-label="商品写真の一覧">
          {urls.map((photo, position) => (
            <li key={photo}>
              <button type="button" aria-label={`写真${position + 1}枚目を表示`} aria-pressed={position === index}
                onClick={() => setSelection(position)}>
                <ItemPhoto src={photo} className="detail-thumbnail" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <figcaption>
        <span>{item.title}</span>
        {url && !failedUrls.includes(url)
          && <a href={url} target="_blank" rel="noreferrer">写真を拡大 ↗</a>}
      </figcaption>
    </figure>
  )
}
