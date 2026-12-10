import { ItemPhoto } from '../catalog/ItemPhoto'

export type SellPhoto = { file: File; url: string }

export function SellPhotos({ photos, edit }: {
  photos: SellPhoto[]
  edit?: { move: (index: number, direction: -1 | 1) => void; remove: (index: number) => void }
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
