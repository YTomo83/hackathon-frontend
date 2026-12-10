import { generatePath, Link } from 'react-router'
import type { ItemSummary } from '../../api/catalog'
import { Icon } from '../../components/Storefront/Icon'
import { useFavorites } from '../../components/Storefront/favoritesContext'
import { useBackOriginState } from '../backNavigation'
import { paths } from '../paths'
import { ItemPhoto } from './ItemPhoto'
import { itemCondition, itemName, shippingLabel, yen } from './itemDisplay'

export function FavoriteButton({ item, compact = false }: { item: ItemSummary; compact?: boolean }) {
  const { ids, toggle } = useFavorites()
  const selected = ids.includes(item.id)

  return (
    <button
      className={compact ? 'catalog-card-favorite' : 'store-button detail-favorite'}
      aria-label={`${item.title}のお気に入り`}
      aria-pressed={selected}
      type="button"
      onClick={() => toggle(item.id)}
    >
      <Icon name="heart" />
      {!compact && (selected ? 'お気に入りに追加済み' : 'お気に入りに追加')}
    </button>
  )
}

export function ItemCards({ items, categoryId = null, showListingStatus = false }: {
  items: ItemSummary[]
  categoryId?: string | null
  showListingStatus?: boolean
}) {
  const backOrigin = useBackOriginState()

  return (
    <ul className="catalog-items">
      {items.map((item) => {
        const { brand, name } = itemName(item.title)
        return (
          <li className="catalog-card" key={item.id}>
            <Link className="catalog-card-link" to={generatePath(paths.item, { itemId: item.id })} state={{ ...backOrigin, categoryId }}>
              <div className="catalog-card-media">
                <ItemPhoto src={item.cover_image_url} className="catalog-photo" />
                {item.status === 'sold' && <span className="catalog-photo-badge">売り切れ</span>}
                {item.status === 'listed' && (showListingStatus || item.item_condition === 'new') && (
                  <span className="catalog-photo-badge">{showListingStatus ? '出品中' : 'NEW'}</span>
                )}
              </div>
              <div className="catalog-card-copy">
                <p className="catalog-card-brand">{brand ?? item.category.name}</p>
                <h3>{name}</h3>
                <p className="catalog-card-price"><strong>{yen.format(item.price)}</strong><span>{shippingLabel(item)}</span></p>
                <p className="catalog-card-note">{itemCondition[item.item_condition]}</p>
              </div>
            </Link>
            <FavoriteButton item={item} compact />
          </li>
        )
      })}
    </ul>
  )
}
