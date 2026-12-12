import type { ReactNode } from 'react'
import { Icon } from '../../components/Storefront/Icon'
import { fieldLabels, type SellDraft, type SellField, type SellSelectField } from './sellForm'
import { SellPhotos } from './SellPhotos'
import type { SellPhoto } from './useSellPhotos'

function ReviewSection({ title, rows }: { title: string; rows: [SellField, string][] }) {
  return (
    <section className="sell-section">
      <h2>{title}</h2>
      <dl className="sell-review-rows">
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{fieldLabels[name]}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function SellReview({ draft, photos, audioPreview, selectedLabel, priceLabel, submitting, submitError, onBack, onConfirm }: {
  draft: SellDraft
  photos: SellPhoto[]
  audioPreview: ReactNode
  selectedLabel: (field: SellSelectField) => string
  priceLabel: string
  submitting: boolean
  submitError: string
  onBack: () => void
  onConfirm: () => void
}) {
  return (
    <div className="sell-review">
      <section className="sell-section" aria-labelledby="sell-review-photos-heading">
        <h2 id="sell-review-photos-heading">商品写真</h2>
        <SellPhotos photos={photos} />
      </section>
      {audioPreview && (
        <section className="sell-section" aria-labelledby="sell-review-audio-heading">
          <h2 id="sell-review-audio-heading">演奏音源</h2>
          {audioPreview}
        </section>
      )}
      <ReviewSection title="商品の情報" rows={[
        ['title', draft.title.trim()], ['category_id', selectedLabel('category_id')],
        ['item_condition', selectedLabel('item_condition')], ['description', draft.description.trim()],
      ]} />
      <ReviewSection title="配送について" rows={[
        ['shipping_fee_payer', selectedLabel('shipping_fee_payer')], ['shipping_method', selectedLabel('shipping_method')],
        ['ship_from_prefecture_code', selectedLabel('ship_from_prefecture_code')],
        ['shipping_days_max', selectedLabel('shipping_days_max')],
      ]} />
      <ReviewSection title="販売価格" rows={[[ 'price', priceLabel ]]} />
      {submitError && <p className="sell-error sell-submit-error" role="alert">{submitError}</p>}
      <div className="sell-actions">
        <button type="button" className="store-button" disabled={submitting} onClick={onBack}>
          <Icon name="back" />入力に戻る
        </button>
        <button type="button" className="store-button store-button--accent" disabled={submitting} onClick={onConfirm}>
          {submitting ? '出品中…' : '出品する'}
        </button>
      </div>
    </div>
  )
}
