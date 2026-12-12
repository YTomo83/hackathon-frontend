import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link } from 'react-router'
import type { Category } from '../../api/catalog'
import { Icon } from '../../components/Storefront/Icon'
import { searchItemsPath } from '../paths'

export function CategoryFilters({ categoryId, categories, query }: {
  categoryId: string | null; categories: Category[]; query: string
}) {
  const [expanded, setExpanded] = useState(false)
  const extraCategories = useRef<HTMLDivElement>(null)
  const moveFocusOnExpand = useRef(false)
  const previewCount = 4
  const currentCategoryId = Number(categoryId)
  const currentIndex = categories.findIndex((category) => category.id === currentCategoryId)
  // 一覧を閉じても、絞り込み中のカテゴリは見えるようにする。
  const previewCategories = !expanded && currentIndex >= previewCount
    ? [...categories.slice(0, previewCount - 1), categories[currentIndex]]
    : categories.slice(0, previewCount)

  useEffect(() => {
    if (expanded && moveFocusOnExpand.current) {
      extraCategories.current?.querySelector('a')?.focus()
    }
  }, [expanded])

  function toggleCategories(event: MouseEvent<HTMLButtonElement>) {
    moveFocusOnExpand.current = event.detail === 0
    setExpanded(!expanded)
  }

  function categoryLink(category: Category) {
    return (
      <Link key={category.id} className="store-button" to={searchItemsPath(query, category.id)}
        aria-current={category.id === currentCategoryId ? 'page' : undefined}>
        {category.name}
      </Link>
    )
  }

  return (
    <nav className="catalog-filter-links" aria-label="商品カテゴリ">
      <Link className="store-button" to={searchItemsPath(query)} aria-current={categoryId === null ? 'page' : undefined}>すべて</Link>
      {previewCategories.map(categoryLink)}
      {categories.length > previewCount && (
        <>
          <div ref={extraCategories} className="catalog-filter-extra" id="more-catalog-categories" hidden={!expanded}>
            {categories.slice(previewCount).map(categoryLink)}
          </div>
          <button className="store-button catalog-filter-toggle" type="button" aria-expanded={expanded}
            aria-controls="more-catalog-categories" onClick={toggleCategories}>
            {expanded ? '閉じる' : 'もっと見る'} <Icon name="chevron" />
          </button>
        </>
      )}
    </nav>
  )
}
