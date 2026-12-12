import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { generatePath, Link, useNavigate } from 'react-router'
import { getCategories } from '../../api/catalog'
import { ItemPublishError, publishItem } from '../../api/itemPublishing'
import { AudioFilePicker, AudioPlayer } from '../../components/ItemAudio/ItemAudio'
import { useAudioAttachment } from '../../components/ItemAudio/useAudioAttachment'
import { Icon } from '../../components/Storefront/Icon'
import { fireAuth } from '../../firebase'
import { ItemPhoto } from '../catalog/ItemPhoto'
import { itemName, yen } from '../catalog/itemDisplay'
import { useCatalogRequest } from '../catalog/useCatalogRequest'
import { paths } from '../paths'
import {
  emptyDraft, fieldLabels, getPublishInputErrors, maxDescriptionLength, maxPrice, maxTitleLength, readPrice, selectOptions,
  toCreateItemRequest, validateDraft,
  type SelectOptions, type SellDraft, type SellErrors, type SellField,
} from './sellForm'
import { SellPhotoPicker } from './SellPhotos'
import { SellReview } from './SellReview'
import { useListingDescription } from './useListingDescription'
import { useSellPhotos } from './useSellPhotos'
import './sell.css'

function SellFieldLayout({ name, error, hint, children }: {
  name: SellField
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className={`sell-field sell-field--${name}`}>
      <label htmlFor={`sell-${name}`}>
        {fieldLabels[name]} <span className="sell-required" aria-hidden="true">必須</span>
      </label>
      {children}
      {hint && (!error || name === 'category_id') && (
        <p className="sell-hint" id={`sell-${name}-hint`} role={name === 'category_id' ? 'status' : undefined}>{hint}</p>
      )}
      {error && <p className="sell-error" id={`sell-${name}-error`} tabIndex={-1}>{error}</p>}
    </div>
  )
}

export function SellPage() {
  const [draft, setDraft] = useState<SellDraft>(emptyDraft)
  const audio = useAudioAttachment()
  const [errors, setErrors] = useState<SellErrors>({})
  const [reviewing, setReviewing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const generation = useListingDescription((description) => {
    setDraft((previous) => ({ ...previous, description }))
    setErrors((previous) => ({ ...previous, description: undefined }))
  })
  const descriptionGeneration = generation.state
  const photoSelection = useSellPhotos(generation.cancel)
  const { photos } = photoSelection
  const heading = useRef<HTMLHeadingElement>(null)
  const submission = useRef<AbortController | null>(null)
  const navigate = useNavigate()
  const { state: categoryRequest, retry } = useCatalogRequest(getCategories)

  useEffect(() => () => submission.current?.abort(), [])

  const categories = categoryRequest.status === 'ready' ? categoryRequest.data : []
  const generationTitle = draft.title.trim()
  const generationPhoto = photos[0]?.file
  const canGenerateDescription = !!generationPhoto && !!generationTitle && Array.from(generationTitle).length <= maxTitleLength
  const canRetryCategories = categories.length === 0 && categoryRequest.status !== 'loading'
  const options = {
    ...selectOptions,
    category_id: categories.map(({ id, name }) => [String(id), name] as const),
  } satisfies Record<string, SelectOptions>

  function selectedLabel(name: keyof typeof options) {
    return options[name].find(([value]) => value === draft[name])?.[1] ?? ''
  }

  function updateDraftField(name: SellField, value: string) {
    setDraft((previous) => ({ ...previous, [name]: value }))
    if (errors[name]) setErrors((previous) => ({ ...previous, [name]: undefined }))
  }

  function changeTitle(event: ChangeEvent<HTMLInputElement>) {
    const { value } = event.currentTarget
    if (value.trim() !== generationTitle) generation.cancel()
    updateDraftField('title', value)
  }

  function changeDescription(event: ChangeEvent<HTMLTextAreaElement>) {
    generation.markEdited()
    updateDraftField('description', event.currentTarget.value)
  }

  function fieldProps(name: SellField, hint?: string) {
    const descriptions = []
    if (errors[name]) descriptions.push(`sell-${name}-error`)
    if (hint && (!errors[name] || name === 'category_id')) descriptions.push(`sell-${name}-hint`)

    return {
      id: `sell-${name}`,
      name,
      required: true,
      value: draft[name],
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': descriptions.join(' ') || undefined,
      onChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
        updateDraftField(name, event.currentTarget.value)
      },
    }
  }

  function selectField(name: keyof typeof options, hint?: string) {
    return (
      <SellFieldLayout name={name} error={errors[name]} hint={hint}>
        <div className="sell-select">
          <select {...fieldProps(name, hint)} value={selectedLabel(name) ? draft[name] : ''}
            disabled={options[name].length === 0}>
            <option value="" disabled>選択してください</option>
            {options[name].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <Icon name="chevron" />
        </div>
        {name === 'category_id' && canRetryCategories && (
          <button className="sell-retry" type="button" onClick={retry}>カテゴリを再取得する</button>
        )}
      </SellFieldLayout>
    )
  }

  function changeStep(next: boolean) {
    if (next) generation.cancelPending()
    setSubmitError('')
    setReviewing(next)
    window.requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    })
  }

  function focusFirstError(nextErrors: SellErrors) {
    const name = (Object.keys(fieldLabels) as SellField[]).find((field) => nextErrors[field])
    if (!name) return

    window.requestAnimationFrame(() => {
      const control = document.getElementById(`sell-${name}`)
      if (control?.matches(':disabled')) {
        document.getElementById(`sell-${name}-error`)?.focus()
      } else {
        control?.focus()
      }
    })
  }

  function reviewDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateDraft(draft, categories)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors)
      return
    }
    changeStep(true)
  }

  function generateDescription() {
    if (canGenerateDescription && generationPhoto) {
      void generation.generate(generationTitle, generationPhoto, draft.description !== '')
    }
  }

  async function confirmListing() {
    const price = readPrice(draft.price)
    if (submission.current || price === undefined) return

    const account = fireAuth.currentUser
    if (!account) {
      setSubmitError('ログインを確認できませんでした。もう一度ログインしてください。')
      return
    }

    const controller = new AbortController()
    submission.current = controller
    setSubmitting(true)
    setSubmitError('')

    try {
      const token = await account.getIdToken().catch(() => {
        throw new ItemPublishError('ログインを確認できませんでした。もう一度お試しください。')
      })
      if (controller.signal.aborted) return

      const item = await publishItem(
        toCreateItemRequest(draft, price), token, controller.signal,
        photos.map(({ file }) => file), audio.attachment?.file,
      )
      if (!controller.signal.aborted) {
        void navigate(generatePath(paths.item, { itemId: item.id }), { replace: true })
      }
    } catch (error) {
      if (controller.signal.aborted) return

      if (!(error instanceof ItemPublishError)) {
        setSubmitError('出品結果を確認できませんでした。商品一覧でご確認ください。')
        return
      }

      const inputErrors = getPublishInputErrors(error)
      if (!inputErrors) {
        setSubmitError(error.code === 'UNAUTHENTICATED'
          ? 'ログインを確認できませんでした。もう一度ログインしてください。'
          : error.message)
        return
      }

      const { fields, audioMessage, imageMessage } = inputErrors
      if (fields.category_id) retry()
      setErrors(fields)
      photoSelection.setError(imageMessage ?? '')
      audio.setError(audioMessage ?? '')
      setReviewing(false)
      if (audioMessage || imageMessage) {
        window.requestAnimationFrame(() => document.getElementById(audioMessage ? 'sell-audio' : 'sell-photos')?.focus())
      } else {
        focusFirstError(fields)
      }
    } finally {
      submission.current = null
      if (!controller.signal.aborted) setSubmitting(false)
    }
  }

  const titleHint = `ブランド名や型番を含めて、${maxTitleLength}文字以内で入力してください。`
  const descriptionHint = draft.shipping_method === 'other'
    ? '「その他」を選んだ場合は、具体的な配送方法を説明に記載してください。'
    : `動作状況や付属品、傷や汚れを${maxDescriptionLength.toLocaleString('ja-JP')}文字以内で記載してください。`
  const categoryHint = categoryRequest.status === 'loading' ? 'カテゴリを読み込んでいます。'
    : categoryRequest.status === 'failed' ? 'カテゴリを取得できませんでした。'
      : categories.length === 0 ? '選択できるカテゴリがありません。' : undefined
  const priceHint = `1〜${maxPrice.toLocaleString('ja-JP')}円の整数で入力してください。`

  const price = readPrice(draft.price)
  const priceLabel = price === undefined ? '' : yen.format(price)
  const condition = selectedLabel('item_condition')
  const categoryName = selectedLabel('category_id')
  const fee = selectedLabel('shipping_fee_payer')
  const { brand, name } = itemName(draft.title)
  const audioPreview = audio.attachment && (
    <div className="item-audio-selection">
      <p>{audio.attachment.file.name}</p>
      <AudioPlayer src={audio.attachment.url} label="添付した演奏音源の試聴" />
      <div className="item-audio-actions">
        <button type="button" className="store-button" disabled={submitting} onClick={audio.clear}>
          音源の添付を取り消す
        </button>
      </div>
    </div>
  )

  return (
    <main className="sell-page">
      <nav className="sell-breadcrumb" aria-label="パンくずリスト">
        <Link to={paths.home}>ホーム</Link><span aria-hidden="true">/</span>
        <span aria-current="page">商品を出品</span>
      </nav>
      <h1 ref={heading} tabIndex={-1}>{reviewing ? '出品内容の確認' : '商品を出品する'}</h1>
      <ol className="sell-steps" aria-label="出品の進捗">
        <li aria-current={!reviewing ? 'step' : undefined}><span aria-hidden="true">1</span>商品情報を入力</li>
        <li aria-current={reviewing ? 'step' : undefined}><span aria-hidden="true">2</span>内容を確認</li>
      </ol>

      <div className="sell-layout">
        {reviewing ? (
          <SellReview draft={draft} photos={photos} audioPreview={audioPreview} selectedLabel={selectedLabel}
            priceLabel={priceLabel} submitting={submitting} submitError={submitError}
            onBack={() => changeStep(false)} onConfirm={confirmListing} />
        ) : (
          <form className="sell-form" onSubmit={reviewDraft} noValidate>
            <SellPhotoPicker photos={photos} error={photoSelection.error} onSelect={photoSelection.select} edit={photoSelection} />
            <section className="sell-section" aria-labelledby="sell-audio-heading">
              <h2 id="sell-audio-heading">演奏音源（任意）</h2>
              <AudioFilePicker id="sell-audio" error={audio.error} onSelect={audio.select} />
              {audioPreview}
            </section>
            <section className="sell-section" aria-labelledby="sell-item-heading">
              <h2 id="sell-item-heading">商品の情報</h2>
              <SellFieldLayout name="title" hint={titleHint} error={errors.title}>
                <input {...fieldProps('title', titleHint)} type="text" placeholder="例）KORG minilogue xd"
                  onChange={changeTitle} />
              </SellFieldLayout>
              <div className="sell-field-grid">
                {selectField('category_id', categoryHint)}
                {selectField('item_condition')}
              </div>
              <SellFieldLayout name="description" hint={descriptionHint} error={errors.description}>
                <textarea {...fieldProps('description', descriptionHint)} rows={5}
                  placeholder="例）動作確認済み。純正ACアダプターが付属します。" onChange={changeDescription} />
                <div className="sell-description-controls">
                  <button className="store-button" type="button"
                    disabled={!canGenerateDescription || descriptionGeneration.status === 'loading'}
                    onClick={generateDescription}>AIで説明文を作る</button>
                  {(!generationTitle || !generationPhoto) && (
                    <p className="sell-hint">商品名と写真を追加すると説明文を生成できます。</p>
                  )}
                  {descriptionGeneration.status === 'loading' && <p className="sell-hint" role="status">説明文を生成中…</p>}
                  {descriptionGeneration.status === 'applied' && (
                    <p className="sell-hint" role="status">説明文を入力しました。内容を確認して編集できます。</p>
                  )}
                  {descriptionGeneration.status === 'error' && (
                    <p className="sell-error" role="alert">{descriptionGeneration.message}</p>
                  )}
                  {descriptionGeneration.status === 'suggested' && (
                    <div className="sell-description-suggestion">
                      <p className="sell-hint" role="status">AIの説明文案</p>
                      <p className="sell-description-text">{descriptionGeneration.description}</p>
                      <button className="store-button" type="button" onClick={() => {
                        generation.apply(descriptionGeneration.description)
                        document.getElementById('sell-description')?.focus()
                      }}>この案を使う</button>
                    </div>
                  )}
                </div>
              </SellFieldLayout>
            </section>

            <section className="sell-section" aria-labelledby="sell-shipping-heading">
              <h2 id="sell-shipping-heading">配送について</h2>
              <div className="sell-field-grid">
                {selectField('shipping_fee_payer')}
                {selectField('shipping_method', draft.shipping_method === 'other'
                  ? '具体的な配送方法を商品の説明に記載してください。' : undefined)}
                {selectField('ship_from_prefecture_code')}
                {selectField('shipping_days_max')}
              </div>
            </section>

            <section className="sell-section" aria-labelledby="sell-price-heading">
              <h2 id="sell-price-heading">販売価格</h2>
              <SellFieldLayout name="price" hint={priceHint} error={errors.price}>
                <div className="sell-price-control">
                  <span aria-hidden="true">¥</span>
                  <input {...fieldProps('price', priceHint)} type="text" inputMode="numeric" placeholder="0" />
                </div>
              </SellFieldLayout>
            </section>
            <div className="sell-actions">
              <button className="store-button store-button--accent" type="submit" disabled={categories.length === 0}>
                入力内容を確認する <Icon name="arrow" />
              </button>
            </div>
          </form>
        )}

        <aside className="sell-preview" aria-labelledby="sell-preview-heading">
          <h2 id="sell-preview-heading">掲載イメージ</h2>
          <div className="sell-preview-card">
            <ItemPhoto className="sell-photo" src={photos[0]?.url} eager />
            {categoryName && <p className="sell-preview-category">{categoryName}</p>}
            {brand && <p className="sell-preview-brand">{brand}</p>}
            <p className="sell-preview-name">{name || '商品名'}</p>
            {condition && <p className="sell-preview-condition">{condition}</p>}
            <div className="sell-preview-bottom">
              <p className="sell-preview-price">{priceLabel || '¥ —'}</p>
              {fee && <p className="sell-preview-fee">{fee}</p>}
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
