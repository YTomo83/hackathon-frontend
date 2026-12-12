import { Icon } from '../../components/Storefront/Icon'
import { ItemPhoto } from '../catalog/ItemPhoto'
import { maxSellPhotoMiB, maxSellPhotos, sellPhotoTypes, type SellPhoto } from './useSellPhotos'

type PhotoEdits = { move: (index: number, direction: -1 | 1) => void; remove: (index: number) => void }

export function SellPhotos({ photos, edit }: {
  photos: SellPhoto[]
  edit?: PhotoEdits
}) {
  if (!photos.length) return <p className="sell-hint">写真なし</p>

  return (
    <ol className="sell-photos" aria-label="選択した写真">
      {photos.map(({ file, url }, index) => (
        <li key={url}>
          <ItemPhoto className="sell-photo" src={url} alt={file.name} eager />
          <p>{index === 0 ? '代表写真' : `${index + 1}枚目`}</p>
          {edit && (
            <div className="sell-photo-actions">
              <button className="store-button" type="button" disabled={index === 0} aria-label={`${index + 1}枚目を前へ移動`}
                onClick={() => edit.move(index, -1)}>前へ</button>
              <button className="store-button" type="button" disabled={index === photos.length - 1} aria-label={`${index + 1}枚目を後ろへ移動`}
                onClick={() => edit.move(index, 1)}>後ろへ</button>
              <button className="store-button" type="button" aria-label={`${index + 1}枚目を削除`}
                onClick={() => edit.remove(index)}>削除</button>
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

export function SellPhotoPicker({ photos, error, onSelect, edit }: {
  photos: SellPhoto[]
  error: string
  onSelect: (files: File[]) => void
  edit: PhotoEdits
}) {
  return (
    <section className="sell-section" aria-labelledby="sell-photos-heading">
      <h2 id="sell-photos-heading">商品写真</h2>
      <p className="sell-hint" id="sell-photos-hint">
        任意。JPEG・PNG・WebPを最大{maxSellPhotos}枚、1枚{maxSellPhotoMiB} MiBまで。
      </p>
      <div className="sell-photo-picker">
        <input id="sell-photos" type="file" accept={sellPhotoTypes.join(',')} multiple
          aria-invalid={!!error}
          aria-describedby={error ? 'sell-photos-hint sell-photos-error' : 'sell-photos-hint'}
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? [])
            event.currentTarget.value = ''
            onSelect(files)
          }} />
        <label className="store-button" htmlFor="sell-photos"><Icon name="plus" /> 写真を追加</label>
      </div>
      {error && <p className="sell-error" id="sell-photos-error" role="alert">{error}</p>}
      <SellPhotos photos={photos} edit={edit} />
    </section>
  )
}
